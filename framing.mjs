import assert from "node:assert/strict";
import { PerspectiveCamera, Vector3 } from "three";
import { movement, groupFrame } from "./app/movement.ts";
let frames = 0,
  edge = 0;
for (const count of [3, 4, 5, 6]) {
  const names = "ABCDEF".slice(0, count).split("");
  const scene = {
    speaker: "A",
    guests: names.slice(1),
    action: "Idle",
    start: 0,
    end: 0,
    parallel: [
      { actor: "B", action: "Run", distance: -4 },
      { actor: names.at(-1), action: "Run", distance: 4 },
    ],
  };
  const slots = [
    { line: scene, start: 0, end: 60 },
    {
      line: {
        speaker: "A",
        interaction: "Give",
        target: names.at(-1),
        prop: "Book",
      },
      start: 56,
      end: 132,
    },
  ];
  const first = groupFrame(scene, slots, 0);
  for (let frame = 0; frame < 132; frame++) {
    const { x, z, distance, fov } = groupFrame(scene, slots, frame);
    assert.equal(fov, first.fov);
    const camera = new PerspectiveCamera(fov, 9 / 16, 0.05, 110);
    for (const side of [-1.25, 0, 0.55]) {
      camera.position.set(x + side, 3.8, z + distance);
      camera.lookAt(x, 1.55, z);
      camera.updateMatrixWorld();
      for (const actor of movement(scene, slots, frame).values()) {
        for (const dx of [-0.72, 0.72])
          for (const y of [0, 3.25]) {
            const p = new Vector3(actor.x + dx, y, actor.z + 0.45).project(
              camera,
            );
            edge = Math.max(edge, Math.abs(p.x), Math.abs(p.y));
            assert.ok(
              Math.abs(p.x) < 1 && Math.abs(p.y) < 1 && Math.abs(p.z) < 1,
            );
          }
      }
    }
    frames++;
  }
  assert.deepEqual(groupFrame(scene, slots, 0), first);
}
console.log({ frames, edge });
