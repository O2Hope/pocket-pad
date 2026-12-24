# Pocket Pad

[![Desktop builds](https://github.com/O2Hope/pocket-pad/actions/workflows/release.yml/badge.svg)](https://github.com/O2Hope/pocket-pad/actions/workflows/release.yml)
[![GitHub Pages](https://github.com/O2Hope/pocket-pad/actions/workflows/pages.yml/badge.svg)](https://github.com/O2Hope/pocket-pad/actions/workflows/pages.yml)
[![Latest release](https://img.shields.io/github/v/release/O2Hope/pocket-pad)](https://github.com/O2Hope/pocket-pad/releases/latest)

**Play on your Nintendo 3DS with a Bluetooth controller.** Pair the controller with your computer and send button presses over your home network. The game runs on the console. Standard mode needs only Luma3DS on the 3DS.

**[Try the interactive controller](https://o2hope.github.io/pocket-pad/)** · [Setup guide](https://o2hope.github.io/pocket-pad/guide.html) · [Local guide](docs/guide.md) · [Releases](https://github.com/O2Hope/pocket-pad/releases) · [Report a problem](https://github.com/O2Hope/pocket-pad/issues/new/choose)

![Pocket Pad on Windows showing the interactive gamepad and button editor](docs/windows.png)

## Download

| Platform | Package | Compatibility |
| --- | --- | --- |
| Windows | [x64 installer](https://github.com/O2Hope/pocket-pad/releases/latest/download/Pocket-Pad-Windows-x64.exe) | WebView2 and an XInput controller |
| macOS | [Apple silicon disk image](https://github.com/O2Hope/pocket-pad/releases/latest/download/Pocket-Pad-macOS-arm64-beta.dmg) | Beta. |
| Linux | [x64 AppImage](https://github.com/O2Hope/pocket-pad/releases/latest/download/Pocket-Pad-Linux-x64-beta.AppImage) | Beta. Allow the file to run as a program. |

Packages lack publisher certificates. Compare your file with [SHA256SUMS](https://github.com/O2Hope/pocket-pad/releases/latest/download/SHA256SUMS) on the release page. The checksums cover the exact files tested in the release workflow.

## Start playing

1. Pair the controller in Bluetooth settings and press a button. Check that it lights up in Pocket Pad.
2. Connect both devices to the same trusted network. On your 3DS press **L + Down + Select**, then choose **Miscellaneous options → Start InputRedirection**. Note the IP address.
3. **Press B on the 3DS itself until the menu closes.** In Pocket Pad choose **Connect 3DS → Standard**, enter the address and start sending.
4. Test a press and release in a game. Select **Stop** and disable InputRedirection when you finish.

> [!WARNING]
> A redirected B can [freeze Rosalina](https://github.com/LumaTeam/Luma3DS/issues/1852). Choose **Pause** before opening the menu on the console. Pocket Pad pauses automatically for the default shortcut sent by the controller. Close the menu with the console’s B button, then choose **Resume**.

## Make the controls yours

- **Button layout.** Match the letters on the Xbox controller or the physical positions on the 3DS. Remap buttons in the diagram.
- **Game profiles.** Create or duplicate local profiles and switch between them manually.
- **Touch screen.** Tap, hold or drag with your mouse, pen or finger on a 320 × 240 grid while looking at the 3DS. The grid sends input only.
- **Touch shortcuts.** Bind a button to a point on the lower screen. Hold it to maintain contact.
- **Stick calibration.** Tune dead zones, swap sticks and adjust sensitivity.
- **Connection details.** Inspect detected input and sent packets. Standard Luma does not acknowledge delivery.

## Compatibility

The Windows development build has been used on a physical console. The [verification matrix](docs/verification.md) tracks the broader test plan. The initial target is an Xbox Series X|S controller and games running in 3DS mode. Native DS and GBA modes are separate. Standard mode uses UDP 4950 on a private network. Do not forward that port.

The [mobile adapters](src-tauri/pad-plugin) and [optional 3DS companion](companion/README.md) are experimental. Desktop releases include neither firmware nor mobile binaries. Pocket Mode leaves the phone unlocked. Secure locked-phone operation remains unverified.

## Development

Install Node 24, Rust stable and the [Tauri prerequisites](https://v2.tauri.app/start/prerequisites/). Linux builds also need libudev development headers.

```sh
npm ci
npm run icons
npm run tauri -- dev
```

See [contributing](CONTRIBUTING.md), [build and release notes](docs/releases.md), [security reporting](SECURITY.md) and [third-party notices](THIRD_PARTY.md). The interface follows [Pocket Shelf](https://github.com/O2Hope/pocket-shelf). This independent project is unaffiliated with Nintendo or Microsoft.