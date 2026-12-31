import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage();
  await p.goto(`http://127.0.0.1:${process.env.TOWN_UI_PORT ?? 3000}`);
  await p.waitForFunction(() => localStorage.town1);
  await p.locator(".shot").last().click();
  await p.getByLabel("Action", { exact: true }).selectOption("Wave");
  await p.locator("aside select").last().selectOption("Orbit");
  await p.locator(".outlineBtn").click();
  const edit = p.locator("article textarea");
  let story = JSON.parse(await edit.inputValue());
  assert.equal(story[5].camera, "Orbit");
  assert.equal(story[5].action, "Wave");
  story[0].name = "Test";
  await edit.fill("```json\n" + JSON.stringify(story) + "\n```");
  await p.locator("article .primary").click();
  await p.waitForFunction(() => localStorage.town1.includes("Test"));
  await p.reload();
  await p
    .locator(".shot")
    .filter({ hasText: "Test" })
    .waitFor({ timeout: 8000 });
  await p.locator('[title="Reset scene"]').click();
  await p.waitForFunction(() => !localStorage.town1.includes("Test"));
  console.log("Editing, JSON apply, persistence and reset passed");
} finally {
  await b.close();
}
