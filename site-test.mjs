import { chromium } from "playwright-core";
import { createServer } from "node:http";
import { readFileSync, existsSync } from "node:fs";
import { join, extname } from "node:path";
import { tmpdir } from "node:os";
import assert from "node:assert/strict";
const server = createServer((req, res) => {
  const path =
    new URL(req.url, "http://localhost").pathname.split("/").pop() ||
    "index.html";
  const file = join("site", path);
  if (!existsSync(file) || !path.includes(".") || path.includes("..")) {
    res.writeHead(404);
    res.end();
    return;
  }
  res.setHeader(
    "Content-Type",
    {
      ".html": "text/html; charset=utf-8",
      ".js": "text/javascript",
      ".css": "text/css",
      ".woff2": "font/woff2",
      ".svg": "image/svg+xml",
      ".png": "image/png",
    }[extname(path)] || "text/plain",
  );
  res.end(readFileSync(file));
});
await new Promise((done) => server.listen(0, "127.0.0.1", done));
const url =
  process.env.PAGES_URL ||
  "http://127.0.0.1:" + server.address().port + "/pocket-pad/";
const browser = await chromium.launch({
  channel: process.env.BROWSER_CHANNEL || "msedge",
});
try {
  for (const width of [1280, 940, 390, 320]) {
    const page = await browser.newPage({ viewport: { width, height: 850 } });
    page.setDefaultTimeout(6000);
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("response", (r) => {
      if (r.status() >= 400) errors.push(r.url());
    });
    await page.goto(url);
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({
      path: join(tmpdir(), "site-pad-" + width + ".png"),
    });
    const fits = async () =>
      assert(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        String(width),
      );
    await fits();
    assert.equal(await page.locator(".pad [role=button]").count(), 16);
    await page.getByRole("button", { name: "Positions" }).click();
    assert.equal(await page.locator("#to").innerText(), "B");
    await page
      .getByRole("button", { name: "Map Y", exact: true })
      .press("Enter");
    assert.equal(await page.locator("#to").innerText(), "X");
    await page.getByRole("button", { name: "Labels" }).click();
    assert.equal(await page.locator("#to").innerText(), "Y");
    assert.equal(await page.locator("#downloads a").count(), 3);
    await page.getByText("User guide", { exact: true }).click();
    await page.locator("#rosalina").waitFor();
    await fits();
    assert(
      await page.evaluate(() =>
        [...document.querySelectorAll('a[href^="#"]')].every((a) =>
          document.getElementById(a.hash.slice(1)),
        ),
      ),
    );
    assert.deepEqual(errors, []);
    console.log(width, "passed");
    await page.close();
  }
} finally {
  await browser.close();
  server.close();
}
