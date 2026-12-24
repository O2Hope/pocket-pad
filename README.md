# Pocket Pad

A Tauri 2 controller bridge for Luma3DS. Pair a Bluetooth controller in your computer or phone settings. Pocket Pad sends control states over your local network. No account or cloud service is involved.

![Windows controller mapping screen](docs/windows.png)

## Try the Windows build

Use the x64 installer or standalone executable in the local release directory. Both are unsigned. The standalone app needs Microsoft Edge WebView2. No companion module is necessary.

1. Pair an Xbox Series X|S controller with Windows. Disconnect other controllers for this first test. Press a face button and check that it lights up.
2. Put the computer and the 3DS on the same trusted local network. Ethernet on the computer is fine. Guest Wi-Fi can isolate devices.
3. In a 3DS-mode game press L + Down + Select. Choose **Miscellaneous options → Start InputRedirection** in Rosalina. Note the console's IPv4 address and press **B on the 3DS itself** until the game is visible again. Repeat after a cold boot.
4. Choose **Match labels** for Xbox A → 3DS A or **Match positions** for Xbox B → 3DS A. Change this later under Buttons.
5. Choose **Connect 3DS → Standard**, enter the address, confirm Rosalina is closed and start sending. Confirm a press and release in a game. Standard Luma has no acknowledgement. “Sending” only means the client is sending packets.
6. Use **Stop** before leaving. Stop InputRedirection on the console when finished. If a button sticks after network loss, stop redirection in Rosalina. Standard mode has no sender authentication. Keep UDP 4950 on a trusted private network.

## Returning to Rosalina

Using a redirected B to close the top-level menu can freeze the console. This matches [Luma3DS issue 1852](https://github.com/LumaTeam/Luma3DS/issues/1852). The [menu code](https://github.com/LumaTeam/Luma3DS/blob/v13.5/sysmodules/rosalina/source/menu.c#L598-L601) waits for B to be released. Standard Luma does not report menu visibility.

- **Opening with console buttons or a custom shortcut** — Press Pause in Pocket Pad first. While paused, the client sends only released controls.
- **Opening with the controller** — Pocket Pad recognizes the mapped L + Down + Select shortcut. It sends that shortcut alone while held, then pauses input. This also applies if a game uses the same combination.
- Close Rosalina with the console's physical B button, then choose Resume in Pocket Pad. If a controller button mapped to 3DS B was held during startup or resume, release it before pressing it again.

## Controls

- Select a button on the illustration or use the button list. All 16 digital inputs can be reassigned. Home and Power are intentionally excluded. Analog triggers become digital controls.
- With both sticks resting, use **Sticks → Calibrate at rest**. Adjust either dead zone, change sensitivity or swap Circle Pad and C-stick. Test extended controls with software that supports them.
- Select a source button and tap the lower-screen grid in **Touch**. The first held contact wins. There is no screen streaming.
- The header settings button creates or duplicates local game profiles. Choose them manually with standard Luma. The experimental receiver can supply a title ID for linking a game to a profile. The app saves settings in SQLite in its app data directory.
- **Pocket Mode** displays black and ignores normal taps. Hold the exit control for two seconds or use Escape. It leaves the device unlocked. The mobile adapters request a dim display and restore it on exit. Secure locked-phone input has not been demonstrated. Never rely on Pocket Mode as a security lock.

## Build and test

Use Node 24, recent stable Rust and the [Tauri prerequisites](https://v2.tauri.app/start/prerequisites/) for the host OS. Linux also needs libudev development headers. Start in the repository root.

```sh
npm ci
npm run icons
npm run build
npm test
npm run test:ui
npm run tauri -- dev
```

The UI test uses Edge by default. Set BROWSER_CHANNEL=chrome for installed Chrome. Browser preview can exercise the editor but cannot send UDP. Run npm run windows for the NSIS installer and npm run test:windows for a Windows WebView2 smoke test of the release executable. This opens a temporary test process with an isolated in-memory database and sends only to a socket on the same machine. Use npm run tauri -- build --bundles app on a Mac or --bundles deb on Linux.

Android needs JDK 17, the Android SDK and NDK. Set JAVA_HOME, ANDROID_HOME and NDK_HOME. Run npm run tauri -- android init and npm run tauri -- android build --debug --apk --target aarch64. iOS needs macOS, Xcode and signing for a physical device. Run npm run tauri -- ios init then npm run tauri -- ios dev. The Android and iOS adapters use native events, with Kotlin and Swift calling the Rust engine directly. Generated mobile projects are local build artifacts. The CI workflow contains build checks and does not publish releases.

## Verification status

Windows x64 compiled and passed a local native stream test. Tests cover the Rust sender, portable C receiver protocol, UI at three screen sizes and app-level UDP start/stop. They do not replace the [physical test matrix](docs/verification.md). macOS, Linux, Android, iOS and the [experimental console module](companion/README.md) have not been built on this Windows host.

The app follows [Pocket Shelf](https://github.com/O2Hope/pocket-shelf). Standard packet behavior is based on the [Luma receiver](https://github.com/LumaTeam/Luma3DS/blob/v13.5/sysmodules/rosalina/source/input_redirection.c) and [reference client](https://github.com/TuxSH/InputRedirectionClient-Qt). The experimental module targets the exact Luma3DS v13.5 source revision. Native DS and GBA modes are outside the first release.

## Notices

See [Pocket Shelf](docs/licenses/PocketShelf.txt) for the MIT license covering adapted design styles, [UI SDK](docs/licenses/UI-SDK.txt), and the [Nunito](docs/licenses/Nunito.txt) and [Nunito Sans](docs/licenses/NunitoSans.txt) licenses. External dependencies retain their own licenses. This independent project is unaffiliated with Nintendo or Microsoft.
