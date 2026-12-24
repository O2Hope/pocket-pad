# Third-party components

Pocket Pad follows [Pocket Shelf](https://github.com/O2Hope/pocket-shelf). Its adapted design styles, site layout and release workflow retain the [MIT notice](docs/licenses/PocketShelf.txt). Original project code has no additional license grant in this repository.

- Nunito and Nunito Sans are hosted locally under the SIL Open Font License. See [Nunito](docs/licenses/Nunito.txt) and [Nunito Sans](docs/licenses/NunitoSans.txt).
- [UI SDK](docs/licenses/UI-SDK.txt) is distributed under Apache 2.0. React, Tauri, gilrs, RustCrypto, SQLite, Lucide, Tailwind and other dependencies retain their own terms. See [npm](package-lock.json) and [Cargo](src-tauri/Cargo.lock) for versions.
- The optional receiver uses [Monocypher](companion/vendor/monocypher.c), with license text in the source. The external [Luma3DS v13.5](https://github.com/LumaTeam/Luma3DS/tree/v13.5) checkout retains its GPL and additional terms. No firmware binary is distributed with desktop releases.
- Protocol references include [Luma InputRedirection](https://github.com/LumaTeam/Luma3DS/blob/v13.5/sysmodules/rosalina/source/input_redirection.c) and [InputRedirectionClient-Qt](https://github.com/TuxSH/InputRedirectionClient-Qt).