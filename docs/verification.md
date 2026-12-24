# Hardware verification

Record model, OS, app build, controller firmware, title, Luma version, receiver type and outcome. No hardware cell is verified yet.

| Client | Original standard | New standard | Original companion | New companion |
| --- | --- | --- | --- | --- |
| Windows | Pending | Pending | Pending | Pending |
| macOS | Pending | Pending | Pending | Pending |
| Linux | Pending | Pending | Pending | Pending |
| Android | Pending | Pending | Pending | Pending |
| iPhone | Pending | Pending | Pending | Pending |

Use the same Xbox Series X|S controller across runs. Test a 3DS game, homebrew, an emulator and a compatible Virtual Console title. Use a safe menu before testing during play. Special memory modes and local wireless can interrupt redirection.

1. Verify the on-screen controller. Check each button, both layout choices, simultaneous presses, short taps, directions, diagonals, triggers, stick extremes and neutral return.
2. Save and reopen a profile. Test all corners of the touch grid and held contacts. Confirm recovery from Bluetooth loss, backgrounding, app close and Wi-Fi outages. On desktop, cover minimize and sleep.
3. Run for 30 minutes. Check battery, responsiveness and frame stability. Target client event-to-send p95 under 8 ms. Measure high-speed video press-to-screen delta against built-in controls separately. Neither number is measured yet.
4. On phones, test Pocket Mode, brightness restoration, calls, notifications and Bluetooth reconnect. Separately lock with the power button for 10 minutes. Check new inputs, releases, both sticks and simultaneous buttons, plus screen state and required authentication. Only advertise locked operation after this passes.
5. With the companion, confirm pairing, another client being unable to take over, title changes, manual fallback and safe recovery. Target release within 500 ms on sudden loss and reconnection within five seconds after both peers are reachable.
6. Restore standard Luma and confirm it still works before considering a firmware release. Report each failed or untested combination explicitly.
