import assert from "node:assert/strict";
import { chromium } from "playwright";
const b = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage();
  await p.goto("http://127.0.0.1:3000");
  await p.waitForFunction(() => localStorage.town1);
  await p.getByLabel("Character voice").selectOption("am_puck");
  await p.locator(".shot").nth(2).click();
  assert.equal(await p.getByLabel("Character voice").inputValue(), "am_puck");
  await p.getByLabel("Speaker").fill("Tali");
  await p.getByLabel("Speaker").press("Enter");
  await p.getByLabel("Guests").fill("Raj, Mira");
  await p.getByLabel("Guests").press("Enter");
  await p.getByLabel("Location").selectOption("Park");
  await p.waitForFunction(
    () => JSON.parse(localStorage.town1)[2].location === "Park",
  );
  const shots = await p.evaluate(() => JSON.parse(localStorage.town1));
  assert.equal(shots[2].speaker, "Tali");
  assert.deepEqual(shots[2].guests, ["Raj", "Mira"]);
  assert.equal(new Set(shots.map((s) => s.voice)).size, 4);
  await p.reload();
  await p.locator(".shot").nth(2).click();
  assert.equal(await p.getByLabel("Speaker").inputValue(), "Tali");
  await p.locator("header .outlineBtn").click();
  await p.getByText("Load example").click();
  await p.locator("article .primary").click();
  await p.waitForFunction(
    () => JSON.parse(localStorage.town1)[2].speaker === "Zara",
  );
  console.log(
    "Voice continuity, speaker, guests, location, reload and example passed",
  );
} finally {
  await b.close();
}
