import { chromium } from "playwright";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { continuity } from "./app/continuity.ts";
import { validateParallel, ensemble } from "./app/ensemble.ts";
const sample = JSON.parse(
  readFileSync("story-prompt.txt", "utf8").split("\n")[1],
);
const [scene] = continuity(sample);
validateParallel(scene, scene);
const result = ensemble(scene, [{ start: 0, end: 60, line: scene }], 30);
assert.equal(result.tasks.get("Sam").target, "Ari");
assert.equal(result.tasks.get("Max").target, "Jo");
assert.throws(() =>
  validateParallel(scene, {
    ...scene,
    parallel: scene.parallel.map((t) => ({ ...t, target: "Jo" })),
  }),
);
const next = continuity([
  scene,
  { ...scene, interaction: "None", parallel: [], replies: [], prop: undefined },
])[1];
assert.equal(new Map(next.initial).get("Gift#2"), "Ari");
assert.equal(new Map(next.initial).get("Gift"), "Ivy");
const b = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage();
  p.on("dialog", (d) => {
    console.error(d.message());
    d.dismiss();
  });
  p.on("pageerror", console.error);
  await p.goto(`http://127.0.0.1:${process.env.TOWN_UI_PORT ?? 3000}`);
  await p.waitForFunction(() => localStorage.town1);
  await p.locator(".outlineBtn").click();
  sample[0].name += " 1/2";
  await p.locator("article textarea").fill(
    ("\x60\x60\x60json\n" + JSON.stringify(sample, null, 2) + "\n\x60\x60\x60")
      .split("\n")
      .map((l, i) => l + (i % 2 ? "/" : "\\"))
      .join("\n"),
  );
  await p.locator("article .primary").click();
  await p.waitForFunction(() => localStorage.town1.includes("1/2"));
  assert.equal(await p.getByLabel("Sam partner").first().inputValue(), "Ari");
  await p.waitForSelector(".start:enabled", { timeout: 120000 });
  const download = p.waitForEvent("download", { timeout: 160000 });
  await p.locator(".primary").click();
  await (await download).saveAs("/tmp/pairs.mp4");
  console.log(
    "Three pairs, duplicate gifts, ownership, slash repair and export passed",
  );
} finally {
  await b.close();
}
