import assert from "node:assert/strict";
import { chromium } from "playwright";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage();
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.goto("http://127.0.0.1:3000");
  await p.waitForFunction(() => localStorage.town1);
  await p.locator(".voice").selectOption("");
  const select = (name, value) =>
    p.getByLabel(name, { exact: true }).selectOption(value);
  await p.locator(".shot").last().click();
  await select("Interaction", "Give");
  await select("Partner", "Noor");
  const frames = new Set();
  for (const item of ["Apple", "Book", "Ball", "Gift"]) {
    await select("Object", item);
    await p.waitForFunction(
      (v) => JSON.parse(localStorage.town1).at(-1).prop === v,
      item,
    );
    frames.add(await p.locator("canvas").evaluate((c) => c.toDataURL()));
  }
  assert.equal(frames.size, 4);
  await select("Interaction", "Hold");
  await p.locator(".shot").first().click();
  frames.clear();
  for (const emotion of [
    "Happy",
    "Sad",
    "Neutral",
    "Worried",
    "Angry",
    "Surprised",
  ]) {
    await select("Expression", emotion);
    await p.waitForFunction(
      (v) => JSON.parse(localStorage.town1)[0].expression === v,
      emotion,
    );
    frames.add(await p.locator("canvas").evaluate((c) => c.toDataURL()));
  }
  assert.equal(frames.size, 6);
  assert.deepEqual(errors, []);
  console.log(
    "Rendered all six expressions and four objects, changed partner and interaction",
  );
} finally {
  await browser.close();
}
