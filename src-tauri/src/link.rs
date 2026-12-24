use super::*;
use chacha20poly1305::{AeadInPlace, KeyInit, XChaCha20Poly1305};

// The receiver persists its boot epoch. Clients use an independent random prefix each session.
pub struct Link {
    cipher: XChaCha20Poly1305,
    prefix: [u8; 15],
    seq: u64,
    ack: u64,
    ticket: [u8; 16],
    last: Instant,
    hello: Option<Instant>,
    pub title: String,
    pub connected: bool,
}
impl Link {
    pub fn new(secret: &str) -> Result<Self, String> {
        let mut key = [0; 32];
        let mut prefix = [0; 15];
        let msg = "Use the 64 hexadecimal characters from your Pocket Pad pairing file.";
        if secret.len() != 64 || !secret.bytes().all(|b| b.is_ascii_hexdigit()) {
            return Err(msg.into());
        }
        for (dest, s) in key.iter_mut().zip(secret.as_bytes().as_chunks::<2>().0) {
            *dest = u8::from_str_radix(std::str::from_utf8(s).unwrap(), 16).map_err(|_| msg)?;
        }
        getrandom::fill(&mut prefix).map_err(|e| e.to_string())?;
        Ok(Self {
            cipher: XChaCha20Poly1305::new((&key).into()),
            prefix,
            seq: 0,
            ack: 0,
            ticket: [0; 16],
            last: Instant::now(),
            hello: None,
            title: String::new(),
            connected: false,
        })
    }
    fn packet(&mut self, data: [u8; 20]) -> [u8; 80] {
        let mut b = [0u8; 80];
        self.seq += 1;
        b[0] = if self.ticket == [0; 16] { 1 } else { 3 };
        b[1..16].copy_from_slice(&self.prefix);
        b[16..24].copy_from_slice(&self.seq.to_le_bytes());
        b[24..40].copy_from_slice(&self.ticket);
        b[40..60].copy_from_slice(&data);
        let (nonce, payload) = b.split_at_mut(24);
        let tag = self
            .cipher
            .encrypt_in_place_detached((&*nonce).into(), &[], &mut payload[..40])
            .unwrap();
        payload[40..].copy_from_slice(&tag);
        b
    }
    fn receive(&mut self, mut b: [u8; 80]) -> bool {
        if !matches!(b[0], 2 | 4) {
            return false;
        }
        let (nonce, rest) = b.split_at_mut(24);
        let (body, tag) = rest.split_at_mut(40);
        if self
            .cipher
            .decrypt_in_place_detached((&*nonce).into(), &[], body, (&*tag).into())
            .is_err()
        {
            return false;
        }
        let ack = u64::from_le_bytes(body[16..24].try_into().unwrap());
        if body[0] != nonce[0] - 1
            || body[1..16] != self.prefix
            || ack <= self.ack
            || ack > self.seq
        {
            return false;
        }
        if nonce[0] == 2 {
            if self.ticket != [0; 16] || ack != self.seq {
                return false;
            }
            self.ticket[..8].copy_from_slice(&nonce[8..16]);
            self.ticket[8..].copy_from_slice(&body[24..32]);
        } else {
            if self.ticket == [0; 16]
                || self.ticket[..8] != nonce[8..16]
                || self.ticket[8..] != body[24..32]
            {
                return false;
            }
            self.connected = true;
        }
        self.ack = ack;
        self.last = Instant::now();
        let title = u64::from_le_bytes(body[32..40].try_into().unwrap());
        self.title = if title == 0 {
            String::new()
        } else {
            format!("{title:016X}")
        };
        true
    }
    pub fn transmit(
        &mut self,
        s: &UdpSocket,
        addr: &mut Ipv4Addr,
        data: [u8; 20],
    ) -> std::io::Result<bool> {
        if self.last.elapsed() > Duration::from_secs(1) {
            self.connected = false;
            self.title.clear();
            self.ticket = [0; 16];
            self.ack = self.seq;
            self.last = Instant::now()
        }
        for _ in 0..16 {
            let mut buf = [0; 81];
            match s.recv_from(&mut buf) {
                Ok((80, std::net::SocketAddr::V4(src)))
                    if src.port() == 4951
                        && src.ip().is_private()
                        && (addr.is_broadcast() || *addr == *src.ip()) =>
                {
                    if self.receive(buf[..80].try_into().unwrap()) {
                        *addr = *src.ip()
                    }
                }
                Ok(_) => continue,
                Err(e) if e.kind() == std::io::ErrorKind::WouldBlock => break,
                Err(e) => return Err(e),
            }
        }
        if self.ticket == [0; 16] {
            if self
                .hello
                .is_some_and(|t| t.elapsed() < Duration::from_millis(400))
            {
                return Ok(false);
            }
            self.hello = Some(Instant::now());
        }
        s.send_to(&self.packet(data), (*addr, 4951)).map(|_| true)
    }
}
#[cfg(all(test, feature = "receiver-test"))]
mod tests {
    use super::*;
    extern "C" {
        fn simulate(input: *const u8, ms: u64, out: *mut u8, state: *mut u8) -> i32;
    }
    #[test]
    fn companion_round_trip() {
        let mut link = Link::new(&"01".repeat(32)).unwrap();
        let mut status = [0; 80];
        let mut state = [0; 20];
        let mut step = |b: [u8; 80], ms| {
            let result =
                unsafe { simulate(b.as_ptr(), ms, status.as_mut_ptr(), state.as_mut_ptr()) };
            (result, status, state)
        };
        let hello = link.packet([0; 20]);
        let (r, reply, _) = step(hello, 0);
        assert_eq!(r, 1);
        assert!(link.receive(reply));
        let press = link.packet([1; 20]);
        let (r, reply, pad) = step(press, 10);
        assert_eq!(r, 2);
        assert_eq!(&pad[..16], &[1; 16]);
        assert_eq!(&pad[16..], &[0; 4]);
        assert!(link.receive(reply));
        assert!(link.connected);
        assert_eq!(link.title, "0004000000123456");
        assert_eq!(step(press, 20).0, 0);
        let mut corrupt = link.packet([0; 20]);
        corrupt[44] ^= 1;
        assert_eq!(step(corrupt, 42).0, 0);
        assert_eq!(step(link.packet([0; 20]), 261).0, -1);
    }
}
