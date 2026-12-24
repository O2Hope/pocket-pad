# Security

Use [private vulnerability reporting](https://github.com/O2Hope/pocket-pad/security/advisories/new) for issues involving unauthorized input, exposure of local data, pairing or release integrity. Include the version, platform, impact and safe reproduction steps with synthetic examples. The latest published desktop release is the primary maintenance target. Please identify experimental builds by commit.

Keep pairing keys, SD contents, unredacted logs, QR codes, personal paths and addresses out of public reports. If a pairing key is exposed, stop the experimental receiver and replace the provisioned key. Never restore an old key file.

Standard Luma3DS accepts unauthenticated input on UDP 4950. Use a trusted private network, stop InputRedirection when finished and avoid router port forwarding. The experimental receiver uses a separate protocol on UDP 4951 and has no independent security audit.

Release checksums help detect corrupted downloads. They do not provide publisher signatures. Download only from [this repository’s releases](https://github.com/O2Hope/pocket-pad/releases).