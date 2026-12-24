use serde::{Deserialize, Serialize};

#[derive(Default, Clone, Copy, Debug, Serialize, PartialEq)]
pub struct Pad {
    pub bits: u16,
    pub axes: [f32; 4],
}

// Button order follows the standard gamepad layout. Axis Y points up.
#[derive(Clone, Deserialize)]
pub struct Profile {
    pub map: [u8; 16],
    pub touch: [[u16; 2]; 16],
    pub dead: [f32; 2],
    pub gain: [f32; 2],
    pub center: [f32; 4],
    pub swap: bool,
}
impl Default for Profile {
    fn default() -> Self {
        Self {
            map: [0, 1, 10, 11, 9, 8, 12, 13, 2, 3, 15, 15, 6, 7, 5, 4],
            touch: [[160, 120]; 16],
            dead: [0.12; 2],
            gain: [1.; 2],
            center: [0.; 4],
            swap: false,
        }
    }
}
pub const RELEASE: [u32; 5] = [0xfff, 0x2000000, 0x7ff7ff, 0x80800081, 0];
pub fn touch_word([x, y]: [u16; 2]) -> u32 {
    0x1000000 | ((u32::from(y.min(239)) * 4095 / 240) << 12) | (u32::from(x.min(319)) * 4095 / 320)
}
impl Profile {
    fn stick(&self, p: Pad, i: usize) -> (f32, f32) {
        let j = 2 * i;
        let x = p.axes[j] - self.center[j];
        let y = p.axes[j + 1] - self.center[j + 1];
        let r = x.hypot(y);
        let d = self.dead[i].clamp(0., 0.95);
        if r <= d {
            return (0., 0.);
        }
        let scale = (((r - d) / (1. - d)) * self.gain[i].clamp(0.1, 3.)).min(1.) / r;
        (x * scale, y * scale)
    }
    pub fn encode(&self, p: Pad, contact: &mut Option<usize>) -> [u32; 5] {
        let mut w = RELEASE;
        if contact.is_some_and(|i| p.bits & (1 << i) == 0 || self.map[i] != 14) {
            *contact = None;
        }
        for (i, &binding) in self.map.iter().enumerate() {
            if p.bits & (1 << i) == 0 {
                continue;
            }
            match binding {
                k @ 0..=11 => w[0] &= !(1 << k),
                12 => w[3] |= 0x400,
                13 => w[3] |= 0x200,
                14 => {
                    contact.get_or_insert(i);
                }
                _ => {}
            }
        }
        if let Some(i) = *contact {
            w[1] = touch_word(self.touch[i]);
        }
        let (x, y) = self.stick(p, self.swap as usize);
        if (x, y) != (0., 0.) {
            w[2] = (((2048. + 1488. * y) as u32) << 12) | ((2048. + 1488. * x) as u32)
        }
        let (x, y) = self.stick(p, (!self.swap) as usize);
        let rot =
            |v: f32| (128. + v * std::f32::consts::FRAC_1_SQRT_2 * 127.).clamp(0., 255.) as u32;
        w[3] = (w[3] & 0xffff) | (rot(x + y) << 16) | (rot(y - x) << 24);
        w
    }
}
pub fn bytes(w: [u32; 5]) -> [u8; 20] {
    let mut b = [0; 20];
    for (dst, v) in b.as_chunks_mut::<4>().0.iter_mut().zip(w) {
        dst.copy_from_slice(&v.to_le_bytes())
    }
    b
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn neutral() {
        assert_eq!(
            Profile::default().encode(Pad::default(), &mut None),
            RELEASE
        );
        assert_eq!(
            bytes(RELEASE),
            [255, 15, 0, 0, 0, 0, 0, 2, 255, 247, 127, 0, 129, 0, 128, 128, 0, 0, 0, 0]
        );
    }
    #[test]
    fn chord() {
        let p = Pad {
            bits: 1 + 64 + 128 + 4096,
            ..Pad::default()
        };
        let w = Profile::default().encode(p, &mut None);
        assert_eq!(w, [0xfbe, RELEASE[1], RELEASE[2], 0x80800681, 0]);
    }
    #[test]
    fn touch_priority() {
        let mut f = Profile::default();
        f.map[0] = 14;
        f.map[1] = 14;
        f.touch[0] = [0, 0];
        let mut c = None;
        for (bits, w) in [
            (2, 0x17ff7ff),
            (3, 0x17ff7ff),
            (1, 0x1000000),
            (0, RELEASE[1]),
        ] {
            assert_eq!(
                f.encode(
                    Pad {
                        bits,
                        ..Pad::default()
                    },
                    &mut c
                )[1],
                w
            )
        }
    }
    #[test]
    fn axes() {
        let f = Profile::default();
        let w = f.encode(
            Pad {
                bits: 0,
                axes: [1., 0., 0., 0.05],
            },
            &mut None,
        );
        assert_eq!(w[2], 0x800dd0);
        assert_eq!(w[3], RELEASE[3]);
    }
    #[test]
    fn no_system_actions() {
        let f = Profile::default();
        for bits in 0..=u16::MAX {
            assert_eq!(
                f.encode(
                    Pad {
                        bits,
                        ..Pad::default()
                    },
                    &mut None
                )[4],
                0
            )
        }
    }
}
