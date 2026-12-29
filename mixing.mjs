import assert from "node:assert/strict";
import { schedule, mix } from "./app/dialogue.ts";
const data = new ArrayBuffer(44 + 200000);
const pcm = new Int16Array(data, 44);
pcm.fill(1000, 0, 50000);
pcm.fill(3000, 50000);
for (const timing of ["Overlap", "Pause", "Interrupt"]) {
  const plans = schedule(
    [
      [
        { speaker: "A", text: "Hi" },
        { speaker: "B", text: "Hello", timing, delay: 0.5 },
      ],
    ],
    [50, 50],
  );
  const b = plans[0].slots[1];
  const out = new Int16Array(await (await mix(data, plans)).arrayBuffer(), 44);
  assert.equal(out.length, plans[0].frames * 1000);
  assert.equal(out[b.start * 1000 + 5000], timing === "Overlap" ? 4000 : 3000);
  if (timing === "Pause") assert.equal(out[50000], 0);
  if (timing === "Interrupt") assert.ok(out[b.start * 1000 + 2500] < 4000);
}
console.log("Pause, cut-in fade and concurrent speech verified");
