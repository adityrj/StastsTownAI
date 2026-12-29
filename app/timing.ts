import type { Shot } from "./town";
export const fps = 24;
export const minimum = (s: Shot) =>
  Math.ceil(
    fps *
      (s.duration ??
        Math.max(
          2,
          Math.abs(s.end - s.start) / (s.action === "Run" ? 4 : 2),
          Math.abs((s.dog??0) - (s.to??0)) / 4,
        )),
  );
export function timeline(counts: number[]) {
  const starts: number[] = [];
  let frames = 0;
  for (const count of counts) {
    starts.push(frames);
    frames += count;
  }
  const total = frames / fps;
  function at(seconds: number) {
    const f = Math.min(frames, Math.max(0, seconds * fps));
    const i = starts.findLastIndex((start) => start <= f + 1e-7);
    return i + Math.max(0, (f - starts[i]) / counts[i]);
  }
  function seconds(position: number) {
    const i = Math.min(Math.floor(position), counts.length - 1);
    return (starts[i] + (position - i) * counts[i]) / fps;
  }
  return { counts, frames, total, at, seconds };
}
