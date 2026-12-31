import assert from "node:assert/strict";
import { movement, contact } from "./app/movement.ts";
import { continuity } from "./app/continuity.ts";
import { validateParallel } from "./app/ensemble.ts";
const names = ["A", "B", "C", "D", "E", "F"];
const [scene] = continuity([
  {
    speaker: "A",
    location: "Park",
    guests: names.slice(1),
    action: "Idle",
    start: 0,
    end: 0,
    interaction: "Give",
    target: "B",
    prop: "Book",
    parallel: [
      { actor: "C", action: "Idle", interaction: "Pick up", prop: "Ball" },
      { actor: "D", action: "Walk", distance: -2 },
      { actor: "E", action: "Run", distance: 3 },
    ],
  },
]);
const initial = { line: scene, start: 0, end: 100 };
const at = (frame, slots = [initial]) => movement(scene, slots, frame);
const start = at(0),
  touch = at(38),
  end = at(100);
assert.ok(
  start.get("B").x - start.get("A").x > touch.get("B").x - touch.get("A").x,
);
assert.equal(contact(0.38), 0);
assert.equal(touch.get("A").z, touch.get("B").z);
assert.equal(touch.get("C").z, start.get("C").goal.z);
assert.equal(end.get("D").z, -2);
assert.equal(end.get("E").z, 3);
assert.equal(end.get("F").z, 0);
assert.throws(() =>
  validateParallel(scene, {
    speaker: "A",
    parallel: [{ actor: "B", action: "Walk", distance: 6 }],
  }),
);
let minimum = Infinity;
for (const speaker of names)
  for (const target of names) {
    if (speaker === target) continue;
    const slots = [
      initial,
      {
        line: { speaker, target, interaction: "High five" },
        start: 80,
        end: 160,
      },
      {
        line: { speaker: "F", target: "A", interaction: "Give", prop: "Gift" },
        start: 97,
        end: 177,
      },
    ];
    for (let frame = 0; frame <= 177; frame++) {
      const points = [...at(frame, slots).values()];
      for (const [i, a] of points.entries())
        for (const b of points.slice(i + 1)) {
          const gap = Math.hypot(a.x - b.x, a.z - b.z);
          minimum = Math.min(minimum, gap);
        }
    }
    assert.deepEqual(at(113, slots), at(113, slots));
  }
console.log("Minimum actor separation", minimum);
assert.ok(minimum >= 1.1);

const follow = {
  speaker: "E",
  guests: ["A", "B", "C", "D", "F"],
  location: "Park",
  start: 0,
  end: 0,
  action: "Idle",
};
const versions = continuity([scene, follow, { ...follow, reset: true }], (s) =>
  movement(s, [{ line: s, start: 0, end: 100 }], 100),
);
const next = versions[1];
const resumed = movement(next, [{ line: next, start: 0, end: 100 }], 0);
for (const name of names) {
  assert.equal(resumed.get(name).z + next.start, end.get(name).z);
  assert.equal(resumed.get(name).x, end.get(name).x);
}
assert.equal(versions[2].origins.size, 0);
const handoff = { ...next, interaction: "Give", target: "D", prop: "Gift" };
for (let frame = 0; frame < 24; frame++) {
  const cast = movement(handoff, [{ line: handoff, start: 0, end: 24 }], frame);
  const giver = cast.get("E"),
    receiver = cast.get("D");
  assert.equal(giver.contactPhase, receiver.contactPhase);
  if (giver.contactPhase > 0) assert.equal(giver.z, receiver.z);
}
console.log(
  "Cross-scene positions, reset and coordinated short-turn arrivals passed",
);
