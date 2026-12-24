# Release maintenance

[Desktop workflow](../.github/workflows/release.yml) · [Build history](https://github.com/O2Hope/pocket-pad/actions/workflows/release.yml) · [Published releases](https://github.com/O2Hope/pocket-pad/releases)

Every push to main starts a desktop build, including documentation changes. Each run uses version 0.1.N where N is the desktop workflow run number. This changes the package configuration on runners only. Source builds retain the local development version. PRs and manual runs validate builds without publishing.

## Release checks

1. Restore Node and Rust dependencies. Generate icons. Run the Rust sender and portable C protocol tests on each desktop runner. Run the responsive UI suite on Windows.
2. Build Windows x64 NSIS, macOS Apple silicon DMG and Linux x64 AppImage. Check startup on each runner. The macOS signature is ad hoc. Packages do not carry verified publisher identities.
3. After all jobs pass, the release job gathers the three fixed filenames and computes SHA256SUMS. It publishes a draft against the push commit, then makes it public. Only a run for the current main head requests latest status.
4. Confirm the tag, commit, assets, hashes, and [download links](https://o2hope.github.io/pocket-pad/). Complete [physical verification](verification.md) separately. Automatic checks cannot certify Bluetooth or console compatibility.

A failed platform build prevents publication. Inspect the failing job and rerun failed jobs for transient errors. For code changes push a fix to main. Published tags are left intact. For a bad release, mark a known-good release latest, document the regression and revert the change in a new commit. If a run was interrupted while drafting, check the draft assets before retrying.

## Mobile and console

[Mobile checks](../.github/workflows/check.yml) run on PRs or manual dispatch. These are separate from desktop distribution. Android needs JDK 17 and SDK/NDK tooling. Set JAVA_HOME, ANDROID_HOME and NDK_HOME. After npm ci and npm run icons, use npm run tauri -- android init and npm run tauri -- android build --debug --apk --target aarch64.

For iOS, use macOS, Xcode and signing for physical testing. Run npm run tauri -- ios init then npm run tauri -- ios dev. Mobile builds and the [3DS module](../companion/README.md) require independent verification before publishing.

## Website

[GitHub Pages](../.github/workflows/pages.yml) deploys only site/ from main when the site or Pages workflow changes. Release links resolve through GitHub's latest release URL, so a new package needs no site rebuild. Run node render-pad.mjs when the React illustration changes. Run node site-test.mjs locally, or set PAGES_URL to the published URL ending in a slash. Verify the actual downloads as well.