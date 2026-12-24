# Contributing to Pocket Pad

Use the [issue chooser](https://github.com/O2Hope/pocket-pad/issues/new/choose) for bugs and feature proposals. Send suspected vulnerabilities through [private reporting](SECURITY.md). Keep actual profiles, keys, network details and console backups local.

## Work locally

Install Node 24, stable Rust and the [Tauri host dependencies](https://v2.tauri.app/start/prerequisites/). Linux needs libudev development headers. Use npm ci and npm run icons after a fresh checkout. Run npm run tauri -- dev for a native session. The browser editor cannot send UDP.

- src holds the React editor and SVG controller. Keep focus indicators, reduced motion and compact screens usable.
- src-tauri/src owns profile mapping, standard packets, the experimental link and capture. Keep input processing independent of WebView rendering.
- src-tauri/pad-plugin contains Android and iOS adapters. Test interruption, secure lock and Pocket Mode separately.
- companion contains experimental console source. Keep changes isolated and follow [its safety checks](companion/README.md).
- site contains static GitHub Pages files with local fonts. Run node render-pad.mjs after changing the controller illustration. Test both layouts, keyboard input and narrow widths.

## Before opening a pull request

Run npm run build, npm test, npm run test:ui and cargo fmt --manifest-path src-tauri/Cargo.toml --all --check. The UI test expects Edge or set BROWSER_CHANNEL=chrome. On Windows, npm run windows followed by npm run test:windows checks local UDP delivery. Use the [hardware matrix](docs/verification.md) to distinguish measured results from assumptions.

Describe the player-visible change, tests and gaps. For input changes check quick taps, held buttons, releases, remapping, disconnects and pause. For design changes include screenshots with no personal information. PR builds cannot publish releases. See [release maintenance](docs/releases.md).