use super::*;
pub fn start() {
    thread::spawn(|| loop {
        thread::sleep(Duration::from_millis(4));
        let mut e = engine();
        if e.session.is_some()
            && e.last
                .is_none_or(|t| t.elapsed() >= Duration::from_micros(16600))
        {
            e.send()
        }
    });
}
#[no_mangle]
pub extern "C" fn pocket_input(bits: i32, lx: f32, ly: f32, rx: f32, ry: f32) {
    if bits < 0 {
        engine().sample("", Pad::default())
    } else {
        engine().sample(
            "Bluetooth gamepad",
            Pad {
                bits: bits as u16,
                axes: [lx, ly, rx, ry],
            },
        )
    }
}
#[cfg(target_os = "android")]
#[no_mangle]
pub extern "system" fn Java_app_pocketpad_input_PadPlugin_frame(
    _: *mut std::ffi::c_void,
    _: *mut std::ffi::c_void,
    bits: i32,
    lx: f32,
    ly: f32,
    rx: f32,
    ry: f32,
) {
    pocket_input(bits, lx, ly, rx, ry)
}
