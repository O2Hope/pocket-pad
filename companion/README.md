# Experimental Pocket Pad receiver

This is source for a modified Rosalina module. It has **no validated console build**. Use the Windows app with ordinary Luma3DS for actual play. Do not deploy the experimental module on a daily-use console.

The host test compiles the same portable C packet handler used by the module. It verifies interoperability with the Rust client. It does not test firmware loading, CPU or memory limits, network service availability or the title query during games.

## Isolated build

Use a fresh [Luma3DS v13.5 checkout](https://github.com/LumaTeam/Luma3DS/tree/v13.5) and its documented devkitARM, libctru, make and makerom prerequisites. The preparation script verifies the exact commit and a clean working tree. It modifies only the specified checkout. From the Pocket Pad root run

```sh
git clone --branch v13.5 --depth 1 https://github.com/LumaTeam/Luma3DS.git ../luma-pad-test
python companion/prepare.py ../luma-pad-test
make -C ../luma-pad-test/sysmodules
python companion/check-size.py ../luma-pad-test
```

The candidate is sysmodules/rosalina/rosalina.cxi. The size check is preliminary. Verify the full merged 512 KiB module budget, original and New models, external module compatibility, cold boot and removal on recoverable test systems. Invalid files can prevent startup. Keep the official boot.firm untouched. With power off, removing the test override from /luma/sysmodules/rosalina.cxi restores the built-in module if no other changes were made. Never overwrite a pre-existing override. Remove the test override before any Luma upgrade.

## Test provisioning and limitations

The candidate uses a separate listener on UDP 4951 **instead of** the standard listener. It starts only when provisioned. Standard mode requires the stock module. The experimental receiver uses an SD key file as physical opt-in. A developer can provision a new file with `node companion/provision.mjs /path/to/pocketpad.bin` in a private terminal, then place that single file at /luma/pocketpad.bin on the test SD. The client takes its 64-digit key under Connect 3DS → Companion, keeps it out of settings and needs it again for a new session.

Keep the file secret. It includes a mutable epoch. Never copy it between devices, restore an older copy, reset the counter or reuse a key. Replace it with a freshly generated file after a restore, write failure or compromise. Remove it and restart to disable automatic activation. No public distribution until provisioning and persistent state have been reviewed and tested.

Discovery currently sends a keyed IPv4 broadcast if the address is blank. Enter a private address if broadcasts are blocked. This differs from the proposed Bonjour and QR flow. No per-phone revocation UI or persistent credential vault is included. Mobile broadcast availability is unverified. The protocol is experimental and has not been independently audited.

The data path uses XChaCha20-Poly1305 through RustCrypto and [Monocypher 4.0.2](https://github.com/LoupVaillant/Monocypher/tree/0d85f98c9d9b0227e42cf795cb527dff372b40a4). Each 80-byte datagram includes a 24-byte nonce, 40-byte encrypted body and a 16-byte tag. Client messages carry a random session prefix and sequence. Receiver replies bind to the request and include the title ID. A lease expires after 250 ms without fresh input. Remote system buttons are cleared.

Modified Luma distributions must retain the upstream GPLv3 and additional terms, attribution, modified-version notices and corresponding source. The vendored Monocypher files include their original license notices.
