import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({
    permissions: ["clipboard-read", "clipboard-write"],
  });
  await p.goto("http://127.0.0.1:3000");
  await p.waitForFunction(() => localStorage.town1);
  await p.getByText("Story JSON", { exact: true }).click();
  await p.locator(".idea").fill("Ava and Max race from a forest to the beach");
  await p.getByText("Copy prompt").click();
  await p.getByText(/Prompt copied/).waitFor();
  assert.match(
    await p.evaluate(() => navigator.clipboard.readText()),
    /Ava and Max/,
  );
  await p.getByText("Use Ollama", { exact: false }).click();
  await p.getByText("Generate", { exact: true }).click();
  await p.getByText(/Review the draft/).waitFor({ timeout: 180000 });
  const shots = JSON.parse(await p.locator("article textarea").inputValue());
  assert.ok(shots.length >= 1 && shots.length <= 16);
  console.log(shots.map((s) => s.text));
  await p.locator("article .primary").click();
  await p.waitForFunction(
    (name) => JSON.parse(localStorage.town1)[0].name === name,
    shots[0].name,
  );
} finally {
  await browser.close();
}
