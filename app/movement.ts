import type { Shot } from "./town";
import type { Slot } from "./dialogue";

type Point = { x: number; z: number };
export type Step = Point & {
  contactPhase?: number;
  heading: number;
  travel: number;
  walking: boolean;
  goal: Point;
};
type Route = {
  from: Point;
  to: Point;
  start: number;
  end: number;
  bypass?: number;
  finish?: number;
  contactAt?: number;
};
const smooth = (n: number) => {
  const t = Math.max(0, Math.min(1, n));
  return t * t * (3 - 2 * t);
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
function sample(r: Route, frame: number) {
  const t = (frame - r.start) / Math.max(1, r.end - r.start);
  if (r.bypass === undefined)
    return {
      x: lerp(r.from.x, r.to.x, smooth(t)),
      z: lerp(r.from.z, r.to.z, smooth(t)),
    };
  // Clear the row before moving sideways, then enter the reserved lane.
  return {
    x: lerp(r.from.x, r.to.x, smooth((t - 0.25) * 2)),
    z:
      t < 0.5
        ? lerp(r.from.z, r.bypass, smooth(t * 4))
        : lerp(r.bypass, r.to.z, smooth((t - 0.75) * 4)),
  };
}
export const contact = (phase: number) =>
  Math.max(0, Math.min(1, (phase - 0.38) / 0.62));
export function movement(scene: Shot, slots: Slot[], frame: number) {
  const routes = new Map<string, Route>();
  const order = [...(scene.lanes ?? [scene.speaker, ...(scene.guests ?? [])])];
  const lane = (i: number) => (i - (order.length - 1) / 2) * 1.9;
  let lanesFree = 0;
  for (const [index, slot] of slots.entries()) {
    if (slot.start > frame) break;
    const line = slot.line;
    const actions = [
      {
        actor: line.speaker,
        interaction: line.interaction,
        target: line.target,
        action: index ? "Idle" : scene.action,
        distance: undefined,
      },
      ...(line.parallel ?? []),
    ];
    const pairs = actions.filter((a) =>
      ["Give", "Toss", "High five"].includes(a.interaction),
    );
    const goals = new Map<string, number>();
    const partners = new Map<string, string>();
    // A new cast arrangement waits for the previous crossing to clear.
    const begin = Math.max(lanesFree, slot.start);
    if (begin > frame) continue;
    const duration = Math.max(1, slot.end - begin);
    for (const a of pairs) {
      const b =
        a.target ??
        [scene.speaker, ...(scene.guests ?? [])].find((n) => n !== a.actor);
      partners.set(a.actor, b);
      partners.set(b, a.actor);
      const j = order.indexOf(b);
      if (Math.abs(order.indexOf(a.actor) - j) !== 1) {
        order.splice(j, 1);
        order.splice(order.indexOf(a.actor) + 1, 0, b);
      }
      const dest = index
        ? Math.min(
            3,
            Math.max(
              sample(routes.get(b), begin).z,
              sample(routes.get(a.actor), begin).z,
            ) + 0.65,
          )
        : 0;
      goals.set(a.actor, dest);
      goals.set(b, dest);
    }
    const sameCast = scene.origins?.size === order.length;
    const current = order.map((n, i) => {
      if (routes.has(n)) return sample(routes.get(n), begin);
      const prior = scene.origins?.get(n);
      if (!prior) return null;
      return { x: sameCast ? prior.x : lane(i), z: prior.z };
    });
    const back = Math.min(0, ...current.map((p) => p?.z ?? 0));
    // Paths in the same direction keep their original order and can share a passing lane.
    const passing: number[][] = [];
    for (const [i, name] of order.entries()) {
      const a = actions.find((v) => v.actor === name);
      const pickup = a?.interaction === "Pick up";
      const walk = ["Walk", "Run"].includes(a?.action);
      const approach = partners.has(name) || pickup;
      const x = lane(i);
      const old = current[i];
      const swap = old && Math.abs(old.x - x) > 0.01;
      if (index && !swap && !approach && !walk) continue;
      const distance =
        Math.min(2.2, duration * 0.032) *
        (a?.target || pickup || a?.actor === line.speaker ? 1 : 0.45);
      const partner = partners.get(name);
      const spread = partner
        ? Math.sign(i - order.indexOf(partner)) *
          (order.length === 2 ? 0.95 : 0.32)
        : 0;
      const from = old ?? { x: x + spread, z: approach ? -distance : 0 };
      let z =
        goals.get(name) ??
        (pickup
          ? old
            ? Math.min(3, from.z + 1.5)
            : 0
          : walk
            ? Math.max(
                -4,
                Math.min(
                  4,
                  from.z + (a.distance ?? (a.action === "Run" ? 3 : 1.8)),
                ),
              )
            : from.z);
      if (
        !index &&
        name === scene.speaker &&
        scene.start !== scene.end &&
        !approach
      )
        z = scene.end - scene.start;
      // Leave a contact window, spending more of a short line on the approach.
      const approachFrames = Math.min(
        duration * 0.62,
        Math.max(duration * 0.38, Math.hypot(x - from.x, z - from.z) * 8),
      );
      const end =
        begin + (swap ? duration * 0.55 : approach ? approachFrames : duration);
      let bypass: number | undefined;
      if (swap) {
        lanesFree = Math.max(lanesFree, end);
        let level = passing.findIndex((row) =>
          row.every((j) => current[j].x < old.x),
        );
        if (level < 0) {
          level = passing.length;
          passing.push([]);
        }
        passing[level].push(i);
        bypass = back - 1.35 * (level + 1);
      }
      routes.set(name, {
        from,
        to: { x, z },
        start: begin,
        end,
        bypass,
        finish: approach ? slot.end : undefined,
      });
    }
    for (const [actor, partner] of partners) {
      const route = routes.get(actor);
      route.contactAt = Math.max(route.end, routes.get(partner).end);
    }
  }
  const result = new Map<string, Step>();
  for (const [name, r] of routes) {
    const p = sample(r, frame),
      before = sample(r, frame - 0.5),
      after = sample(r, frame + 0.5);
    const dx = after.x - before.x,
      dz = after.z - before.z;
    const ready = r.contactAt ?? r.end;
    result.set(name, {
      ...p,
      contactPhase:
        r.finish === undefined
          ? undefined
          : Math.min(
              1,
              Math.max(0, (frame - ready) / Math.max(1, r.finish - ready)),
            ),
      goal: r.to,
      walking: Math.hypot(dx, dz) > 0.001,
      heading: Math.atan2(dx, dz),
      travel: Math.hypot(p.x - r.from.x, p.z - r.from.z),
    });
  }
  // Resolve residual conflicts when an interruption redirects a walker mid-step.
  const actors = [...result.values()];
  for (let pass = 0; pass < 8; pass++) {
    let changed = false;
    for (const [i, a] of actors.entries())
      for (let j = 0; j < i; j++) {
        const b = actors[j],
          dx = a.x - b.x,
          dz = a.z - b.z;
        const gap = Math.hypot(dx, dz);
        if (gap >= 1.2) continue;
        const correction = (1.2 - gap) / 2;
        const x = gap ? dx / gap : 1,
          z = gap ? dz / gap : 0;
        a.x += x * correction;
        b.x -= x * correction;
        a.z += z * correction;
        b.z -= z * correction;
        changed = true;
      }
    if (!changed) break;
  }
  return result;
}

// Sample on both sides of the playhead so scrubbing and offline exports
// use exactly the same framing as continuous playback.
export function groupFrame(scene: Shot, slots: Slot[], frame: number) {
  if (!scene.speaker || !(scene.guests?.length >= 2)) return;
  const end = Math.max(...slots.map((s) => s.end)) - 1;
  const fov = scene.guests.length === 2 ? 61 : 72;
  const slope = (Math.tan((fov * Math.PI) / 360) * 9) / 16;
  let x = 0,
    z = 0,
    total = 0;
  const samples = [];
  for (let offset = -8; offset <= 8; offset += 2) {
    const actors = [
      ...movement(
        scene,
        slots,
        Math.max(0, Math.min(end, frame + offset)),
      ).values(),
    ];
    const weight = 10 - Math.abs(offset);
    const xs = actors.map((a) => a.x),
      zs = actors.map((a) => a.z);
    x += (weight * (Math.min(...xs) + Math.max(...xs))) / 2;
    z += (weight * (Math.min(...zs) + Math.max(...zs))) / 2;
    total += weight;
    samples.push({ actors, offset });
  }
  x /= total;
  z /= total;
  // Ease out before an actor reaches the edge and ease back after they pass.
  let distance = 0;
  for (const { actors, offset } of samples)
    for (const a of actors) {
      const required =
        (Math.abs(a.x - x) + 1.15) / (slope * 0.92) + a.z - z + 0.8;
      distance = Math.max(distance, required - 0.08 * Math.abs(offset));
    }
  return { x, z, distance, fov };
}
