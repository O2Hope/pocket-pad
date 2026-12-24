// Provision an independent pairing key for a single console. Never replace an existing file.
import { randomBytes } from "node:crypto";
import { writeFileSync } from "node:fs";
const path = process.argv[2];
if (!path || !path.endsWith("pocketpad.bin"))
  throw Error("Specify a new pocketpad.bin path");
const key = randomBytes(32);
writeFileSync(path, Buffer.concat([key, Buffer.alloc(8)]), {
  flag: "wx",
  mode: 0o600,
});
console.log(
  "Private pairing key. Enter in Pocket Pad and keep it off shared logs.",
);
console.log(key.toString("hex"));
