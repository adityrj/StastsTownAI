import type { Shot } from "./town";
export const transitions = ["Dissolve", "Fade", "Cut"];
export type Cue = [string, number, number];
// Resolve state before rendering so jumping directly to any frame is deterministic.
export function continuity(
  shots: Shot[],
  finish?: (
    scene: Shot,
    index: number,
  ) => Map<string, { x: number; z: number }>,
) {
  const owners = new Map<string, string>(),
    positions = new Map<string, { place: string; z: number; x: number }>();
  return shots.map((q, index) => {
    if (!q.speaker) return q;
    const names = [q.speaker, ...(q.guests ?? [])],
      previous = positions.get(q.speaker);
    if (q.reset) {
      positions.clear();
      owners.clear();
    }
    const start =
      !q.reset && previous?.place === q.location ? previous.z : q.start;
    const end = Math.max(-25, Math.min(25, start + (q.end - q.start)));
    const partner = q.target ?? names[1];
    const lane = (name: string) =>
      positions.get(name)?.place === q.location
        ? positions.get(name)?.x
        : undefined;
    const mirror =
      names.length === 2 && (lane(q.speaker) ?? 0) > (lane(partner) ?? 0);
    const pair = ["Give", "Toss", "High five"].includes(q.interaction);
    const order = pair
      ? [
          q.speaker,
          partner,
          ...names.filter((n) => n !== partner && n !== q.speaker),
        ]
      : names;
    const lanes = [...order].sort((a, b) => (lane(a) ?? 0) - (lane(b) ?? 0));
    const origins = new Map<string, { x: number; z: number }>();
    for (const n of names) {
      const last = positions.get(n);
      if (last && last.place === q.location)
        origins.set(n, { x: last.x, z: last.z - start });
    }
    order.forEach((n, i) =>
      positions.set(n, {
        place: q.location,
        z: end,
        x: pair ? (mirror ? 1 - i : i) : lanes.indexOf(n),
      }),
    );
    for (const item of q.carry ?? []) owners.set(item, q.speaker);
    if (q.release) owners.delete(q.release);
    const initial = Array.from(owners).filter(([, name]) =>
      names.includes(name),
    );
    const track = (turn: Shot | NonNullable<Shot["replies"]>[number]) => {
      for (const task of turn.parallel ?? [])
        if (
          task.prop &&
          ["Hold", "Pick up", "Give", "Toss"].includes(task.interaction)
        )
          owners.set(task.prop, task.target ?? task.actor);
    };
    track(q);
    const active = ["Give", "Toss", "Pick up", "Hold"].includes(q.interaction)
      ? q.prop
      : undefined;
    if (active) {
      const recipient = ["Give", "Toss"].includes(q.interaction)
        ? partner
        : q.speaker;

      owners.set(active, recipient);
    }
    const carried = Array.from(owners).filter(
      ([prop, name]) => prop !== active && names.includes(name),
    );
    for (const r of q.replies ?? []) {
      track(r);
      if (!r.interaction || r.interaction === "None") continue;
      const guests = names.filter((n) => n !== r.speaker);
      const target = r.target ?? guests[0];
      const prop = r.interaction === "High five" ? undefined : r.prop;
      if (prop)
        owners.set(
          prop,
          ["Give", "Toss"].includes(r.interaction) ? target : r.speaker,
        );
    }
    const scene = {
      ...q,
      initial,
      start,
      end,
      mirror,
      lanes,
      carried,
      origins,
    };
    if (finish)
      for (const [name, point] of finish(scene, index)) {
        positions.set(name, {
          place: q.location,
          x: point.x,
          z: start + point.z,
        });
      }
    return scene;
  });
}
export function phonemes(
  cues: Cue[][],
  counts: number[],
  mouth: { open: Float32Array; width: Float32Array },
) {
  let offset = 0;
  cues.forEach((line, i) => {
    let last = "";
    for (const [phone, start, end] of line) {
      const p = phone === "ː" ? last : phone;
      if (!/[ˈˌː]/.test(phone)) last = phone;
      if (!p || !/[\p{L}]/u.test(p) || end <= start) continue;
      const first = Math.floor(start * 24),
        stop = Math.min(counts[i], Math.max(first + 1, Math.round(end * 24)));
      for (let j = first; j < stop; j++) {
        const k = offset + j,
          energy = mouth.open[k];
        const [open, width] = /[bmp]/.test(p)
          ? [0, 0]
          : /[ʊuowɔɒ]/.test(p)
            ? [0.65, -0.88]
            : /[iɪjeɛ]/.test(p)
              ? [0.38, 1]
              : /[æaɑʌɐ]/.test(p)
                ? [1, 0.45]
                : /[fvθðszʃʒ]/.test(p)
                  ? [0.15, 0.65]
                  : [0.4, 0.1];
        mouth.open[k] = open * (0.45 + 0.55 * energy);
        mouth.width[k] = width;
      }
    }
    offset += counts[i];
  });
  return mouth;
}
