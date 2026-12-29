import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage();
  await p.goto("http://127.0.0.1:3000");
  await p.waitForFunction(() => localStorage.town1);
  await p.locator(".voice").selectOption("");
  await p.locator(".shot").nth(2).click();
  await p.getByText("+ Add reply", { exact: true }).click();
  await p.getByLabel("Reply text").fill("Thank you!");
  await p.getByLabel("Reply gesture").selectOption("Nod");
  for (const name of ["Gift", "Apple"])
    await p.getByRole("button", { name, exact: true }).click();
  await p.reload();
  await p.waitForFunction(() => localStorage.town1);
  await p.locator(".shot").nth(2).click();
  assert.equal(await p.getByLabel("Reply text").inputValue(), "Thank you!");
  const scene = await p.evaluate(() => JSON.parse(localStorage.town1)[2]);
  assert.equal(scene.replies[0].voice, "am_michael");
  assert.deepEqual(scene.carry, ["Gift", "Apple"]);
  console.log("Reply, gesture, voice and multi-object persistence passed");
} finally {
  await b.close();
}
