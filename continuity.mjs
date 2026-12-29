import assert from "node:assert/strict";
import { continuity, phonemes } from "./app/continuity.ts";
import { readFileSync } from "node:fs";
const story = JSON.parse(readFileSync("app/story.json"));
const a = continuity(story);
assert.deepEqual(a[1].carried, [
  ["Ball", "Zara"],
  ["Book", "Finn"],
]);
assert.deepEqual(a[3].carried, [
  ["Ball", "Finn"],
  ["Book", "Finn"],
]);
assert.deepEqual(a[5].carried, [
  ["Ball", "Noor"],
  ["Book", "Noor"],
  ["Apple", "Finn"],
]);
assert.equal(a[2].mirror, true);
const shot = { speaker: "A", location: "Park", start: 0, end: 4 };
const b = continuity([
  { ...shot, interaction: "Hold", prop: "Book" },
  shot,
  { ...shot, release: "Book" },
  { ...shot, reset: true },
]);
assert.equal(b[1].start, 4);
assert.equal(b[2].end, 12);
assert.deepEqual(b[2].carried, []);
assert.equal(b[3].start, 0);
const r = await fetch("http://127.0.0.1:8001/narrate?timed=true", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ lines: ["Please buy more apples.", ""] }),
});
const buf = await r.arrayBuffer(),
  counts = JSON.parse(r.headers.get("X-Frames"));
const cues = JSON.parse(
  new TextDecoder().decode(
    buf.slice(4, 4 + new DataView(buf).getUint32(0, true)),
  ),
);
assert.ok(cues[0].some(([p]) => p === "m"));
assert.equal(cues[1].length, 0);
const { open, width } = phonemes(cues, counts, {
  open: new Float32Array(200),
  width: new Float32Array(200),
});
assert.ok(Math.min(...width) < 0 && Math.max(...width) > 0);
assert.equal(open[Math.floor(cues[0][0][1] * 24)], 0);
assert.ok(open.slice(counts[0]).every((n) => n === 0));
console.log(
  "Kokoro phoneme timing, closures, vowels, silence, ownership, position and reset passed",
);
