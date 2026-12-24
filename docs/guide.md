# Pocket Pad setup and recovery

[Illustrated guide](https://o2hope.github.io/pocket-pad/guide.html) · [Latest downloads](https://github.com/O2Hope/pocket-pad/releases/latest) · [Get help](https://github.com/O2Hope/pocket-pad/issues/new/choose)

## Before you start

Use a 3DS or 2DS with Luma3DS already installed and a computer with a compatible controller. Pocket Pad does not install custom firmware. Your computer handles Bluetooth. Both devices must be on the same trusted network. A wired network connection for the computer is fine.

On Windows run the x64 installer with WebView2 available. On macOS open the Apple silicon DMG and drag Pocket Pad into Applications. On Linux mark the x64 AppImage executable. Compare a downloaded package to SHA256SUMS using Get-FileHash on Windows, shasum -a 256 on macOS or sha256sum on Linux.

## First connection

1. Pair the controller in your operating system. Try one Xbox Series X|S controller for the first test. Press buttons to check the diagram.
2. For a prompt asking for A, use **Labels** to press Xbox A or **Positions** to press Xbox B.
3. Press **L + Down + Select** on the 3DS. Open **Miscellaneous options → Start InputRedirection**. Note the IPv4 address on the lower screen.
4. Exit the menu completely using **the physical B button on the 3DS**. Using redirected B can freeze the console.
5. In **Connect 3DS**, select **Standard**. Enter the address, confirm the menu is closed and start sending. Test a press and release in a safe menu.

![Pocket Pad on Windows](../docs/windows.png)

Repeat step 3 after every cold boot. Use Pause before reopening Rosalina on the console or with a custom shortcut. The default shortcut sent by a controller automatically pauses input. Close with physical B, let go of controller buttons and choose Resume. End with Stop and disable InputRedirection on the console.

## Profiles and controls

Open the settings button next to the profile menu. Name and create or duplicate a profile. Edits save automatically on this device. Switch profiles manually in standard mode. Choose a controller button on the diagram and select its target. Home and Power are intentionally excluded.

Choose **Touch screen** above the controller. Tap, hold or drag anywhere on the grid with a mouse, pen or finger. Watch the actual 3DS lower screen for feedback. The app does not stream video. Check for **3DS touch** before playing. In **Preview only**, touches stay local. Live contact takes priority over button shortcuts until you lift. Switch back with **Controller**.

For a touch shortcut, select the button, open Touch and choose a point on the 320 × 240 grid. The first held contact wins. Sticks → Calibrate at rest sets the center. Adjust the dead zone gradually for drift. Extra shoulder controls and the C-stick require compatible software.

## Troubleshooting

| Symptom | First checks |
| --- | --- |
| Controller diagram stays still | Check OS pairing and disconnect other gamepads. Windows uses XInput. |
| Sending but no game input | Verify the current IP, InputRedirection and network isolation. Check local network permissions. Standard Luma does not send confirmations. |
| Stuck button after Wi-Fi loss | Stop sending. Use the console to stop InputRedirection, then restore the network before reconnecting. |
| Paused during a game | Release L + Down + Select. If Rosalina opened, exit with physical B. Resume in the app. |
| Problems in native DS or GBA mode | Return to a game that runs in 3DS mode. |

Only use UDP 4950 on a trusted LAN. Avoid port forwarding. For bugs use the issue chooser and redact IP addresses and personal paths. Use [private reports](../SECURITY.md) for vulnerabilities.