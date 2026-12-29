import { chromium } from "playwright";
import assert from "node:assert/strict";
import { readFileSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
const folder = mkdtempSync(join(tmpdir(), "stasts-"));
console.log(folder);
const sample = JSON.parse(readFileSync("app/legacy.json"));
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage();
  await p.goto("http://127.0.0.1:3000");
  await p.waitForFunction(() => localStorage.town1);
  await p.getByTitle("Insert scene").click();
  assert.equal(await p.locator(".shot").count(), 7);
  await p.getByText("Remove scene").click();
  assert.equal(await p.locator(".shot").count(), 6);
  for (const n of [1, 9]) {
    const shots = Array.from({ length: n }, (_, i) => ({
      ...sample[i % 6],
      camera: i === 0 ? "Crane" : i === 1 ? "Pull back" : sample[i % 6].camera,
      ...(i === 0
        ? {
            text: "Leo raced down the sunny street, past all the shops, until a friendly little dog finally caught up with him.",
          }
        : n === 9
          ? { duration: 3.5 }
          : {}),
    }));
    await p.locator("header .outlineBtn").click();
    await p.locator("article textarea").fill(JSON.stringify(shots));
    await p.locator("article .primary").click();
    await p.waitForSelector(".start:enabled", { timeout: 120000 });
    assert.equal(await p.locator(".shot").count(), n);
    const length = Number(await p.locator(".track input").getAttribute("max"));
    console.log(n, length);
    assert.ok(n === 1 ? length > 6.2 : length > 30);
    await p.locator(".shot").last().click();
    await p.locator(".start").click();
    await p.waitForTimeout(400);
    await p.locator(".start").click();
    const download = p.waitForEvent("download", { timeout: 400000 });
    await p.locator("header .primary").click();
    await (await download).saveAs(join(folder, n + ".mp4"));
    writeFileSync(join(folder, n + ".json"), JSON.stringify(shots));
  }
} finally {
  await browser.close();
}
