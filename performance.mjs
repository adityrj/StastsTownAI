import assert from "node:assert/strict";
import {
  choreography,
  checkPerformance,
  mouthFrames,
} from "./app/performance.ts";
const scene = {
  speaker: "Kai",
  guests: ["Ivy"],
  target: "Ivy",
  prop: "Book",
  action: "Idle",
  start: 0,
  end: 0,
};
for (const interaction of ["High five", "Give", "Pick up", "Hold", "Toss"]) {
  const shot = { ...scene, interaction };
  checkPerformance(shot);
  const at = (u) => choreography(shot, u, 0);
  const mid = at(0.5);
  if (["High five", "Give"].includes(interaction))
    assert.ok(mid.source.distanceTo(mid.recipient) < 1e-6);
  if (interaction === "Give") {
    assert.ok(at(0).object.distanceTo(at(0).source) < 0.25);
    assert.ok(at(1).object.distanceTo(at(1).recipient) < 0.25);
  }
  if (interaction === "Pick up")
    assert.ok(at(0).object.y < 0.32 && at(0.7).object.y > 1);
  if (interaction === "Toss") {
    assert.ok(mid.object.y > 3);
    assert.ok(at(0.32).object.x < -0.5 && at(0.68).object.x > 0.5);
  }
  for (let i = 1; i <= 500; i++)
    assert.ok(at(i / 500).object.distanceTo(at((i - 1) / 500).object) < 0.05);
}
assert.throws(() =>
  checkPerformance({ ...scene, interaction: "Give", target: "Sam" }),
);
assert.throws(() =>
  checkPerformance({ ...scene, interaction: "Hold", prop: "Unknown" }),
);
const response = await fetch("http://127.0.0.1:8001/narrate", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    lines: ["Hello there.", "", "Catch!"],
    voices: ["am_puck", "af_bella", "af_bella"],
  }),
});
assert.ok(response.ok);
const [a, b, c] = JSON.parse(response.headers.get("X-Frames"));
const { open, width } = mouthFrames(await response.arrayBuffer(), a + b + c);
assert.equal(open[0], 0);
assert.equal(open[a + b + c - 1], 0);
assert.ok(open.slice(a, a + b).every((v) => v === 0));
assert.ok(
  Math.max(...open.slice(0, a)) > 0.35 && Math.max(...open.slice(a + b)) > 0.35,
);
assert.ok(new Set(width).size > 10);
console.log(
  "Interaction contact, object paths, invalid scenes and Kokoro speech/silence passed",
);
