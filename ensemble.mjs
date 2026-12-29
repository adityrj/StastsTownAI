import assert from "node:assert/strict";
import { ensemble, validateParallel } from "./app/ensemble.ts";
import { schedule } from "./app/dialogue.ts";
import { continuity } from "./app/continuity.ts";
import { readFileSync } from "node:fs";
const story = continuity(JSON.parse(readFileSync("app/story.json")));
for (const scene of story)
  for (const line of [scene, ...(scene.replies ?? [])])
    validateParallel(scene, line);
const scene = story[5];
const slots = schedule([[scene, ...scene.replies]], [72, 72, 72])[0].slots;
assert.equal(ensemble(scene, slots, 36).tasks.get("Finn").progress, 0.5);
const at = slots[2].start + 5;
assert.ok(at < slots[1].end);
const result = ensemble(scene, slots, at);
assert.equal(result.shot.prop, "Apple");
assert.equal(result.tasks.get("Noor").prop, "Book");
assert.equal(result.tasks.get("Zara").interaction, "Pick up");
assert.deepEqual(result.shot.carried, [["Ball", "Noor"]]);
assert.throws(() =>
  validateParallel(scene, {
    ...scene,
    parallel: [{ actor: "Noor", action: "Wave" }],
  }),
);
assert.throws(() =>
  validateParallel(scene, {
    ...scene.replies[1],
    parallel: [
      { actor: "Noor", action: "Wave", interaction: "Hold", prop: "Apple" },
    ],
  }),
);
const first = {
  ...scene,
  interaction: "Pick up",
  prop: "Gift",
  target: undefined,
};
const second = {
  speaker: "Noor",
  text: "Thanks!",
  interaction: "Hold",
  prop: "Book",
  timing: "Overlap",
};
const overlap = schedule([[first, second]], [96, 72])[0].slots;
const live = ensemble(first, overlap, 80);
assert.equal(live.tasks.get("Zara").prop, "Gift");
assert.equal(live.tasks.get("Finn").prop, "Apple");
assert.equal(live.shot.prop, "Book");
assert.equal(
  schedule([[scene, { ...second, timing: "Pause" }]], [72, 72])[0].slots[1]
    .start,
  69,
);
console.log(
  "Concurrent actions, object ownership, partner conflicts and automatic timing passed",
);
const solo = { ...second, speaker: "Finn", prop: "Gift" };
const pairSlots = schedule([[scene, solo]], [96, 72])[0].slots;
const simultaneous = ensemble(scene, pairSlots, 80);
assert.equal(simultaneous.shot.interaction, "High five");
assert.equal(simultaneous.tasks.get("Finn").prop, "Gift");
