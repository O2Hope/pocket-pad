import { preview } from "vite";
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { tmpdir } from "node:os";
import { join } from "node:path";
const server = await preview({ preview: { port: 4281, host: "127.0.0.1" } });
const browser = await chromium.launch({
  channel: process.env.BROWSER_CHANNEL || "msedge",
  headless: true,
});
try {
  for (const [width, height] of [
    [1150, 780],
    [390, 844],
    [360, 650],
  ]) {
    const page = await browser.newPage({
      viewport: { width, height },
      reducedMotion: "reduce",
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(server.resolvedUrls.local[0]);
    await page.evaluate(() => document.fonts.ready);
    const button = (name) => page.getByRole("button", { name, exact: true });
    page.setDefaultTimeout(3000);
    await button("Map A").waitFor();
    await page.screenshot({ path: join(tmpdir(), "pocket-" + width + ".png") });
    assert(
      await page.evaluate(() =>
        Array.from(document.querySelectorAll("header,main,footer")).every(
          (el) => el.scrollWidth <= el.clientWidth + 1,
        ),
      ),
    );
    await button("Touch screen").click();
    const surface = page.getByLabel("3DS touch screen");
    await surface.scrollIntoViewIfNeeded();
    const r = await surface.boundingBox();
    await page.mouse.move(r.x + r.width / 2, r.y + r.height / 2);
    await page.mouse.down();
    await surface.locator("i").waitFor();
    await page.mouse.move(r.x + r.width + 5, r.y - 5);
    await page.getByText(/X 319 +Y 0/).waitFor();
    await page.mouse.up();
    await surface.locator("i").waitFor({ state: "detached" });
    await button("Controller").click();
    await button("Map Y").click();
    await page.getByLabel("Maps to").selectOption({ label: "Touch" });
    await button("Bind touch point").click({ position: { x: 50, y: 50 } });
    await page.getByText(/Bound at/).waitFor();
    await button("Sticks").click();
    await page.getByText("Swap sticks").click();
    await button("Buttons").click();
    await button("Change button layout").click();
    await page.getByText("Match positions").click();
    await page.reload();
    await page.getByLabel("Maps to").waitFor();
    assert.equal(await page.getByLabel("Maps to").inputValue(), "1");
    await page.getByTitle("Manage profiles").click();
    await page.getByLabel("New profile name").fill("Mario Kart");
    await button("Duplicate").click();
    await page.getByText("Mario Kart").first().waitFor();
    await page.getByLabel("Active profile").click();
    await page.getByText("Default", { exact: true }).last().click();
    await page.getByLabel("Active profile").getByText("Default").waitFor();
    await page.getByTitle("Pocket Mode").click();
    await button("Enter Pocket Mode").click();
    await page.keyboard.press("Escape");
    await button("Connect 3DS").click();
    await page.getByLabel("3DS IP address").fill("192.168.1.42");
    assert(await button("Start sending").isDisabled());
    await page.getByLabel("Rosalina is closed").check();
    await page.getByTitle("Close", { exact: true }).click();
    await button("Connect 3DS").click();
    assert(await button("Start sending").isDisabled());
    await page.getByLabel("3DS IP address").fill("192.168.1.42");
    await page.getByLabel("Rosalina is closed").check();
    await button("Start sending").click();
    await page.getByRole("alert").waitFor();
    assert.deepEqual(errors, []);
    console.log(width, "passed");
    await page.close();
  }
} finally {
  await browser.close();
  await server.close();
}
