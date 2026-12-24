"""Reject oversized candidate modules. A pass does not certify a safe boot."""
import sys
from pathlib import Path

root = Path(sys.argv[1]) / "sysmodules"
combined = (root / "sysmodules.bin").stat().st_size
if combined > 512 * 1024:
    raise SystemExit("Combined module sizes exceed 512 KiB. Do not install.")
module = (root / "rosalina" / "rosalina.cxi").read_bytes()
if module[0x100:0x104] != b"NCCH" or module[0x200:0x208] != b"rosalina":
    raise SystemExit("Invalid Rosalina CXI header")
print(f"Aggregate size {combined} of 524288 bytes. Still verify the full merged native module set on target firmware.")
