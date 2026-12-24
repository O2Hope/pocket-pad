mod input;
mod link;
use input::*;
use serde::Serialize;
use std::{
    net::{Ipv4Addr, UdpSocket},
    sync::{Mutex, OnceLock},
    thread,
    time::{Duration, Instant},
};
use tauri::{Manager, State};

#[derive(Default, Clone, Serialize)]
struct Status {
    name: String,
    pad: Pad,
    target: String,
    frames: u64,
    error: String,
    device_error: String,
    enhanced: bool,
    confirmed: bool,
    paused: bool,
    title: String,
}
struct Session {
    socket: UdpSocket,
    addr: Ipv4Addr,
    port: u16,
    link: Option<link::Link>,
}
impl Session {
    fn send(&mut self, w: [u32; 5]) -> std::io::Result<bool> {
        if let Some(l) = &mut self.link {
            return l.transmit(&self.socket, &mut self.addr, bytes(w));
        }
        self.socket
            .send_to(&bytes(w), (self.addr, self.port))
            .map(|_| true)
    }
    fn release(&mut self) {
        for _ in 0..3 {
            let _ = self.send(RELEASE);
        }
    }
}
#[derive(Default)]
struct Engine {
    status: Status,
    session: Option<Session>,
    profile: Profile,
    contact: Option<usize>,
    stylus: Option<([u16; 2], Instant)>,
    last: Option<Instant>,
    opening_menu: bool,
    wait_for_b_up: bool,
}
impl Engine {
    fn stop(&mut self) {
        if let Some(mut s) = self.session.take() {
            s.release()
        }
        self.status.target.clear();
        self.status.enhanced = false;
        self.status.title.clear();
        self.status.confirmed = false;
        self.status.paused = false;
        self.stylus = None;
        self.opening_menu = false;
        self.wait_for_b_up = false;
        self.status.error.clear();
        self.contact = None;
        self.last = None;
    }
    fn attach(&mut self, ip: Ipv4Addr, port: u16, link: Option<link::Link>) -> Result<(), String> {
        let socket = UdpSocket::bind("0.0.0.0:0").map_err(|e| e.to_string())?;
        socket.set_nonblocking(true).map_err(|e| e.to_string())?;
        self.stop();
        self.status.error.clear();
        self.status.frames = 0;
        self.status.enhanced = link.is_some();
        socket
            .set_broadcast(ip.is_broadcast())
            .map_err(|e| e.to_string())?;
        self.session = Some(Session {
            link,
            socket,
            addr: ip,
            port,
        });
        self.status.target = ip.to_string();
        self.wait_for_b_up = true;
        self.send();
        if self.status.error.is_empty() {
            Ok(())
        } else {
            let err = self.status.error.clone();
            self.stop();
            Err(err)
        }
    }
    fn pause(&mut self, paused: bool) {
        if self.session.is_none() || self.status.paused == paused {
            return;
        }
        self.status.paused = paused;
        self.stylus = None;
        self.opening_menu = false;
        self.contact = None;
        self.wait_for_b_up = true;
        if let Some(s) = &mut self.session {
            s.release();
        }
        self.send();
    }
    fn guarded_input(&mut self) -> [u32; 5] {
        // Rosalina's top-level B-release wait can freeze on redirected input
        // (Luma3DS #1852). Standard Luma never reports menu visibility.
        // Match the active-low 3DS buttons AFTER remapping, not Xbox labels.
        const B: u32 = 1 << 1;
        const MENU: u32 = (1 << 9) | (1 << 7) | (1 << 2); // L + Down + Select
        if self.status.paused && !self.opening_menu {
            return RELEASE;
        }
        let mut words = if self.status.name.is_empty() {
            RELEASE
        } else {
            self.profile.encode(self.status.pad, &mut self.contact)
        };
        if words[0] & MENU == 0 {
            // Let the console see the shortcut for its full duration, but
            // never pass B or other controls through during the transition.
            self.opening_menu = true;
            self.status.paused = true;
            self.stylus = None;
            self.contact = None;
            let mut shortcut = RELEASE;
            shortcut[0] &= !MENU;
            return shortcut;
        }
        if self.opening_menu {
            self.opening_menu = false;
            return RELEASE;
        }
        if self.wait_for_b_up {
            self.wait_for_b_up = words[0] & B == 0;
            words[0] |= B;
        }
        // Live stylus overrides mapped points without disturbing physical controls.
        if let Some((point, updated)) = self.stylus {
            if updated.elapsed() < Duration::from_millis(750) {
                words[1] = touch_word(point);
            } else {
                self.stylus = None;
            }
        }
        words
    }
    fn touch(&mut self, point: Option<[u16; 2]>) {
        if self.session.is_some() && !self.status.paused {
            self.stylus = point.map(|p| (p, Instant::now()));
            self.send();
        }
    }
    fn send(&mut self) {
        if self.session.is_none() {
            return;
        }
        let words = self.guarded_input();
        if let Some(s) = &mut self.session {
            match s.send(words) {
                Ok(false) => {}
                Ok(true) => {
                    self.status.frames += 1;
                    self.status.error.clear()
                }
                Err(e) => self.status.error = e.to_string(),
            }
            if let Some(l) = &s.link {
                self.status.confirmed = l.connected;
                self.status.title.clone_from(&l.title);
                if !s.addr.is_broadcast() {
                    self.status.target = s.addr.to_string()
                }
            }
            self.last = Some(Instant::now());
        }
    }
    fn sample(&mut self, name: &str, pad: Pad) {
        let changed = self.status.name != name || self.status.pad != pad;
        if self.status.name != name {
            self.contact = None;
            if let Some(s) = &mut self.session {
                s.release()
            }
            self.status.name = name.to_owned();
        }
        self.status.pad = pad;
        if self.session.is_none() {
            return;
        }
        if changed
            || self
                .last
                .is_none_or(|t| t.elapsed() >= Duration::from_micros(16600))
        {
            self.send()
        }
    }
}
static ENGINE: OnceLock<Mutex<Engine>> = OnceLock::new();
fn engine() -> std::sync::MutexGuard<'static, Engine> {
    ENGINE.get_or_init(Default::default).lock().unwrap()
}
#[tauri::command]
fn status() -> Status {
    engine().status.clone()
}
#[tauri::command]
fn stop() {
    engine().stop()
}
#[tauri::command]
fn touch(point: Option<[u16; 2]>) {
    engine().touch(point)
}
#[tauri::command]
fn pause(paused: bool) {
    engine().pause(paused)
}
#[tauri::command]
fn connect(address: String, profile: Profile) -> Result<(), String> {
    let ip: Ipv4Addr = address
        .trim()
        .parse()
        .map_err(|_| "Enter an IPv4 address from Rosalina.")?;
    if !ip.is_private() {
        return Err("Use a private local network address.".into());
    }
    let mut e = engine();
    e.profile = profile;
    e.attach(ip, 4950, None)
}
#[tauri::command]
fn pair(address: String, secret: String, profile: Profile) -> Result<(), String> {
    let ip = if address.trim().is_empty() {
        Ipv4Addr::BROADCAST
    } else {
        let ip: Ipv4Addr = address.trim().parse().map_err(|_| "Invalid address")?;
        if !ip.is_private() {
            return Err("Use a private address".into());
        }
        ip
    };
    let link = link::Link::new(secret.trim())?;
    let mut e = engine();
    e.profile = profile;
    e.attach(ip, 4951, Some(link))
}
#[tauri::command]
fn apply(profile: Profile) {
    let mut e = engine();
    if let Some(s) = &mut e.session {
        s.release()
    }
    e.profile = profile;
    e.contact = None;
    e.send()
}
#[tauri::command]
async fn dim(app: tauri::AppHandle, enabled: bool) -> Result<(), String> {
    #[cfg(mobile)]
    return tauri_plugin_pad::dim(&app, enabled).await;
    #[cfg(desktop)]
    {
        let _ = (app, enabled);
        Ok(())
    }
}
struct Db(Mutex<rusqlite::Connection>);
#[tauri::command]
fn load(db: State<Db>) -> Result<String, String> {
    db.0.lock()
        .unwrap()
        .query_row(
            "SELECT coalesce((SELECT data FROM settings WHERE id=1),'null')",
            [],
            |r| r.get(0),
        )
        .map_err(|e| e.to_string())
}
#[tauri::command]
fn save(db: State<Db>, data: String) -> Result<(), String> {
    db.0.lock()
        .unwrap()
        .execute(
            "INSERT OR REPLACE INTO settings(id,data) VALUES(1,?1)",
            [data],
        )
        .map(|_| ())
        .map_err(|e| e.to_string())
}
#[cfg(desktop)]
fn capture() {
    use gilrs::{Axis::*, Button::*, Gilrs};
    let mut g = match Gilrs::new() {
        Ok(g) => g,
        Err(e) => {
            engine().status.device_error = e.to_string();
            return;
        }
    };
    let keys = [
        South,
        East,
        West,
        North,
        LeftTrigger,
        RightTrigger,
        LeftTrigger2,
        RightTrigger2,
        Select,
        Start,
        LeftThumb,
        RightThumb,
        DPadUp,
        DPadDown,
        DPadLeft,
        DPadRight,
    ];
    loop {
        let event = g.next_event();
        if let Some((_, p)) = g.gamepads().next() {
            let mut bits = 0;
            for (i, k) in keys.iter().enumerate() {
                if p.is_pressed(*k) {
                    bits |= 1 << i;
                }
            }
            let axes = [LeftStickX, LeftStickY, RightStickX, RightStickY].map(|a| p.value(a));
            engine().sample(p.name(), Pad { bits, axes });
        } else {
            engine().sample("", Pad::default())
        }
        if event.is_none() {
            let idle = engine().status.name.is_empty();
            thread::sleep(Duration::from_millis(if idle { 16 } else { 2 }));
        }
    }
}
#[cfg(mobile)]
mod mobile;
#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let builder = tauri::Builder::default();
    #[cfg(mobile)]
    let builder = builder.plugin(tauri_plugin_pad::init());
    builder
        .setup(|app| {
            let dir = app.path().app_data_dir()?;
            std::fs::create_dir_all(&dir)?;
            let db = if std::env::var_os("POCKET_PAD_VOLATILE").is_some() {
                rusqlite::Connection::open_in_memory()?
            } else {
                rusqlite::Connection::open(dir.join("profiles.db"))?
            };
            db.execute_batch(
                "CREATE TABLE IF NOT EXISTS settings(id INTEGER PRIMARY KEY,data TEXT NOT NULL)",
            )?;
            app.manage(Db(Mutex::new(db)));
            #[cfg(desktop)]
            thread::spawn(capture);
            #[cfg(mobile)]
            mobile::start();
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            status, connect, pair, dim, stop, touch, pause, apply, load, save
        ])
        .build(tauri::generate_context!())
        .expect("Pocket Pad failed to start")
        .run(|_, event| {
            if matches!(
                event,
                tauri::RunEvent::Exit | tauri::RunEvent::ExitRequested { .. }
            ) {
                stop()
            }
        });
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn menu_guard_follows_remapped_buttons_and_waits_for_fresh_b() {
        let mut e = Engine::default();
        e.status.name = "Xbox".into();
        e.profile.map.swap(0, 1); // Xbox A is 3DS B with position matching
        e.profile.map.swap(4, 5); // RB now sends L
        let shortcut = (1 << 5) | (1 << 13) | (1 << 8);
        e.status.pad.bits = shortcut | 1;
        for _ in 0..3 {
            assert_eq!(e.guarded_input()[0], 0xfff & !0x284);
            assert!(e.status.paused);
        }
        e.status.pad.bits = 1;
        assert_eq!(e.guarded_input(), RELEASE);
        assert_eq!(e.guarded_input(), RELEASE);
        e.status.pad.bits = shortcut;
        assert_eq!(e.guarded_input(), RELEASE);
        e.stop();
        assert!(!e.status.paused);
    }
    #[test]
    fn pause_and_reconnect_never_forward_a_held_b() {
        let rx = UdpSocket::bind("127.0.0.1:0").unwrap();
        rx.set_read_timeout(Some(Duration::from_secs(1))).unwrap();
        let read = || {
            let mut b = [0; 20];
            assert_eq!(rx.recv(&mut b).unwrap(), 20);
            b
        };
        let mut e = Engine::default();
        let held = Pad {
            bits: 2,
            ..Pad::default()
        };
        e.sample("Xbox", held);
        e.attach(Ipv4Addr::LOCALHOST, rx.local_addr().unwrap().port(), None)
            .unwrap();
        assert_eq!(read(), bytes(RELEASE));
        e.sample("Xbox", Pad::default());
        assert_eq!(read(), bytes(RELEASE));
        e.sample("Xbox", held);
        assert_eq!(read()[0], 0xfd);
        e.pause(true);
        for _ in 0..4 {
            assert_eq!(read(), bytes(RELEASE));
        }
        e.sample(
            "Xbox",
            Pad {
                bits: 3,
                ..Pad::default()
            },
        );
        assert_eq!(read(), bytes(RELEASE));
        e.sample("Xbox", held);
        assert_eq!(read(), bytes(RELEASE));
        e.pause(false);
        for _ in 0..4 {
            assert_eq!(read(), bytes(RELEASE));
        }
        e.sample("Xbox", Pad::default());
        assert_eq!(read(), bytes(RELEASE));
        e.sample("Xbox", held);
        assert_eq!(read()[0], 0xfd);
    }
    #[test]
    fn live_touch() {
        let mut e = Engine::default();
        e.attach(Ipv4Addr::LOCALHOST, 4950, None).unwrap();
        e.touch(Some([160, 120]));
        assert_eq!(e.guarded_input()[1], 0x17ff7ff);
        e.sample(
            "pad",
            Pad {
                bits: 3,
                ..Default::default()
            },
        );
        e.profile.map[1] = 14;
        e.touch(Some([320, 240]));
        let w = e.guarded_input();
        assert_eq!(w[0], 0xffe);
        assert_eq!(w[1], touch_word([319, 239]));
        e.touch(None);
        assert_eq!(e.guarded_input()[1], 0x17ff7ff);
        e.sample("", Pad::default());
        e.stylus = Some(([0, 0], Instant::now() - Duration::from_secs(1)));
        assert_eq!(e.guarded_input(), RELEASE);
        e.touch(Some([0, 0]));
        e.pause(true);
        e.touch(Some([1, 1]));
        e.pause(false);
        assert_eq!(e.guarded_input(), RELEASE);
        e.touch(Some([0, 0]));
        e.stop();
        assert_eq!(e.guarded_input(), RELEASE);
    }
    #[test]
    fn loopback() {
        let rx = UdpSocket::bind("127.0.0.1:0").unwrap();
        rx.set_read_timeout(Some(Duration::from_secs(1))).unwrap();
        let mut e = Engine::default();
        e.sample("Xbox", Pad::default());
        e.attach(Ipv4Addr::LOCALHOST, rx.local_addr().unwrap().port(), None)
            .unwrap();
        let read = || {
            let mut buf = [0; 32];
            assert_eq!(rx.recv(&mut buf).unwrap(), 20);
            buf[..20].to_vec()
        };
        assert_eq!(read(), bytes(RELEASE));
        e.sample(
            "Xbox",
            Pad {
                bits: 1,
                ..Pad::default()
            },
        );
        assert_eq!(read()[0], 254);
        e.stop();
        for _ in 0..3 {
            assert_eq!(read(), bytes(RELEASE))
        }
    }
    #[test]
    fn reject_public() {
        assert!(connect("8.8.8.8".into(), Profile::default()).is_err());
    }
}
