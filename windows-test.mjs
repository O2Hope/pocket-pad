import { chromium } from "playwright-core";
import { spawn } from "node:child_process";
import { networkInterfaces, tmpdir } from "node:os";
import { createSocket } from "node:dgram";
import { createServer } from "node:net";
import { mkdtempSync } from "node:fs";
import { once } from "node:events";
import { join } from "node:path";
import { setTimeout as wait } from "node:timers/promises";
import assert from "node:assert/strict";

const host = Object.values(networkInterfaces())
  .flat()
  .find(
    (i) =>
      i.family === "IPv4" &&
      /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(i.address),
  )?.address;
assert(host, "Need a local private IPv4 address to test the native sender.");
const socket = createSocket("udp4");
socket.bind(4950, host);
await once(socket, "listening");
let received = 0,
  touch = 0;
socket.on("message", (msg, peer) => {
  if (peer.address === host && msg.length === 20) {
    received++;
    touch = msg.readUInt32LE(4);
  }
});
const listener = createServer();
listener.listen(0, "127.0.0.1");
await once(listener, "listening");
const port = listener.address().port;
listener.close();
const dataDir = mkdtempSync(join(tmpdir(), "pad-smoke-"));
const child = spawn("src-tauri/target/release/pocket-pad.exe", [], {
  windowsHide: true,
  env: {
    ...process.env,
    POCKET_PAD_VOLATILE: "1",
    WEBVIEW2_USER_DATA_FOLDER: join(dataDir, "WebView"),
    WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS:
      "--remote-debugging-port=" +
      port +
      " --remote-debugging-address=127.0.0.1",
  },
});
let browser;
try {
  for (let i = 0; i < 50 && !browser; i++) {
    await wait(200);
    try {
      browser = await chromium.connectOverCDP("http://127.0.0.1:" + port, {
        timeout: 1000,
      });
    } catch {}
  }
  assert(browser, "Test WebView did not open");
  const page =
    browser.contexts()[0].pages()[0] ||
    (await browser.contexts()[0].waitForEvent("page", { timeout: 5000 }));
  page.setDefaultTimeout(6000);
  page.on("pageerror", (e) => console.error(e.message));
  await page.getByText("Control mapping", { exact: true }).waitFor();
  await page.screenshot({ path: join(tmpdir(), "pocket-native.png") });
  if (await page.getByText("Match labels").isVisible())
    await page.getByText("Match labels").click();
  await page.getByText("Connect 3DS", { exact: true }).click();
  await page.getByLabel("3DS IP address").fill(host);
  assert(await page.getByText("Start sending").isDisabled());
  await page.getByLabel("Rosalina is closed").check();
  await page.getByText("Start sending").click();
  if (await page.getByText("Match labels").isVisible()) {
    await page.getByText("Match labels").click();
    await page.getByText("Start sending").click();
  }
  await page.getByText("Stop", { exact: true }).waitFor();
  await wait(600);
  assert(received > 5, "No native stream");
  await page.getByRole("button", { name: "Touch screen", exact: true }).click();
  const surface = page.getByLabel("3DS touch screen");
  await surface.scrollIntoViewIfNeeded();
  const r = await surface.boundingBox();
  await page.mouse.move(r.x + r.width / 2, r.y + r.height / 2);
  await page.mouse.down();
  await wait(1000);
  assert.equal(touch >>> 24, 1, "hold");
  await page.mouse.move(r.x - 5, r.y - 5);
  await wait(100);
  assert.equal(touch, 0x1000000, "drag to top left");
  await page.mouse.up();
  await wait(100);
  assert.equal(touch, 0x2000000, "release");
  await page.getByText("Pause", { exact: true }).click();
  await page.getByText("Input paused", { exact: true }).waitFor();
  await page.getByText("Resume", { exact: true }).click();
  await page.getByText("Pause", { exact: true }).waitFor();
  await page.getByText("Stop", { exact: true }).click();
  await page.getByText("Connect 3DS", { exact: true }).waitFor();
  await wait(100);
  const count = received;
  await wait(200);
  assert.equal(received, count);
  console.log(
    "Windows app sent",
    count,
    "full frames to local test socket and stopped.",
  );
} finally {
  socket.close();
  await browser?.close();
  if (child.exitCode === null) child.kill();
}
