import * as T from "three";
import type { Shot } from "./town";
export const expressions = [
  "Neutral",
  "Happy",
  "Sad",
  "Surprised",
  "Angry",
  "Worried",
];
export const interactions = [
  "None",
  "Hold",
  "Pick up",
  "Give",
  "Toss",
  "High five",
];
export const props = Array.from({ length: 6 }, (_, i) =>
  ["Ball", "Gift", "Book", "Apple"].map((p) => (i ? p + "#" + (i + 1) : p)),
).flat();
export const needsPartner = (mode: string) =>
  ["Give", "Toss", "High five"].includes(mode);
export const needsProp = (mode: string) =>
  ["Give", "Toss", "Pick up", "Hold"].includes(mode);
export function checkPerformance(q: Shot) {
  const mode = q.interaction ?? "None";
  if (
    !expressions.includes(q.expression ?? "Neutral") ||
    !interactions.includes(mode)
  )
    throw Error("Choose an expression and interaction listed in the prompt.");
  if (
    needsPartner(mode) &&
    (!q.guests?.length || (q.target && !q.guests.includes(q.target)))
  )
    throw Error(mode + " needs a guest. Use a guest name as target.");
  if (needsProp(mode) && !props.includes(q.prop))
    throw Error(mode + " needs a Ball, Gift, Book or Apple.");
  if (
    mode !== "None" &&
    mode !== "Hold" &&
    (q.start !== q.end || q.action !== "Idle")
  )
    throw Error(mode + " needs Idle and matching start and end positions.");
}
// The API returns PCM16 mono at 24 kHz. Each video frame spans 1,000 samples.
// Use short-window energy for jaw opening and high-frequency energy for lip width.
export function mouthFrames(buffer: ArrayBuffer, frames: number) {
  const wav = new DataView(buffer);
  if (
    buffer.byteLength !== 44 + frames * 2000 ||
    wav.getUint32(24, true) !== 24000 ||
    wav.getUint16(34, true) !== 16
  )
    throw Error("Unexpected narration audio format");
  const pcm = new Int16Array(buffer, 44);
  const open = new Float32Array(frames),
    width = new Float32Array(frames);
  for (let i = 0; i < frames; i++) {
    let sum = 0,
      delta = 0;
    for (let j = i * 1000; j < (i + 1) * 1000; j++) {
      const v = pcm[j];
      sum += v * v;
      delta += (v - (pcm[j - 1] || 0)) ** 2;
    }
    const rms = Math.sqrt(sum / 1000);
    open[i] = Math.min(1, Math.sqrt(Math.max(0, rms - 105) / 3200));
    width[i] = open[i] * Math.min(1, Math.sqrt(delta / (sum + 1)) * 1.7);
  }
  return { open, width };
}
const smooth = T.MathUtils.smoothstep;
const V = T.Vector3;
export function choreography(q: Shot, u: number, z: number) {
  const mode = q.interaction ?? "None",
    toss = mode === "Toss",
    five = mode === "High five";
  const bend =
    mode === "Pick up" ? smooth(u, 0, 0.27) * (1 - smooth(u, 0.33, 0.64)) : 0;
  const lift = smooth(u, 0.1, 0.45) * (1 - smooth(u, 0.57, 0.91));
  const rest = new V(-0.38, 0.67, z + 0.32),
    meet = new V(0, five ? 1.82 : 1.16, z + 0.39);
  const left = new V(toss ? -0.78 : -0.45, 1.17, z + 0.68),
    right = new V(toss ? 0.78 : 0.45, 1.17, z + 0.68);
  let source = rest.clone(),
    recipient = new V(0.38, 0.67, z + 0.32),
    object = new V();
  if (five) {
    source.lerp(meet, lift);
    recipient.lerp(meet, lift);
  } else if (toss) {
    const release = new V(-0.64, 1.57, z + 0.48),
      catchPoint = new V(0.64, 1.48, z + 0.48);
    const launch = smooth(u, 0.12, 0.32),
      land = smooth(u, 0.68, 0.86);
    source
      .copy(left)
      .lerp(release, launch)
      .lerp(rest, smooth(u, 0.34, 0.6));
    recipient.lerp(catchPoint, smooth(u, 0.4, 0.66)).lerp(right, land);
    const flight = T.MathUtils.clamp((u - 0.32) / 0.36, 0, 1);
    object.copy(
      u < 0.32
        ? source
        : u > 0.68
          ? recipient
          : release.clone().lerp(catchPoint, flight),
    );
    object.y += 0.22 + 4 * flight * (1 - flight) * 1.36;
  } else if (mode === "Give") {
    source
      .copy(left)
      .lerp(meet, smooth(u, 0.14, 0.46))
      .lerp(rest, smooth(u, 0.56, 0.84));
    recipient
      .lerp(meet, smooth(u, 0.24, 0.46))
      .lerp(right, smooth(u, 0.56, 0.88));
    object.copy(u < 0.5 ? source : recipient);
    object.y += 0.23;
  } else {
    const base = new V(0.66, 1.12, z + 0.68),
      ground = new V(0.7, 0.23, z + 0.53);
    source.copy(base).lerp(ground, bend);
    object.copy(mode === "Pick up" && u < 0.3 ? ground : source);
    object.y += 0.06;
  }
  return { source, recipient, object, bend, lift };
}
