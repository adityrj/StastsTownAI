import type { Shot, Reply } from "./town";
export type Line = Shot | Reply;
export type Slot = {
  start: number;
  end: number;
  source: number;
  line: Line;
  cut: boolean;
};
export function schedule(groups: Line[][], sizes: number[]) {
  let cursor = 0,
    source = 0;
  return groups.map((lines) => {
    const slots: Slot[] = [];
    for (const line of lines) {
      const length = sizes[cursor++],
        prev = slots.at(-1);
      let start = 0;
      if (prev) {
        const mode = line.timing ?? "Pause";
        const pause =
          line.delay ??
          (mode === "Pause"
            ? /[?…]$/.test(prev.line.text)
              ? 0.58
              : line.text.trim().split(/\s+/).length <= 3
                ? 0.32
                : prev.line.text.endsWith("!")
                  ? 0.38
                  : 0.45
            : 0.65);
        const last = Math.max(...slots.map((s) => s.end));
        start =
          mode === "Pause"
            ? last + Math.max(-8, Math.round((pause - 0.45) * 24))
            : Math.max(prev.start + 6, prev.end - 11 - Math.round(pause * 24));
        for (const s of slots)
          if (
            s.end > start &&
            (mode === "Interrupt" || s.line.speaker === line.speaker)
          ) {
            s.end = Math.min(s.end, start + 3);
            s.cut = true;
          }
      }
      slots.push({ start, end: start + length, source, line, cut: false });
      source += length;
    }
    return { slots, frames: Math.max(...slots.map((s) => s.end)) };
  });
}
export function mix(wav: ArrayBuffer, plans: ReturnType<typeof schedule>) {
  const frames = plans.reduce((n, p) => n + p.frames, 0);
  const output = new ArrayBuffer(44 + frames * 2000),
    header = new DataView(output);
  new Uint8Array(output, 0, 44).set(new Uint8Array(wav, 0, 44));
  header.setUint32(4, output.byteLength - 8, true);
  header.setUint32(40, output.byteLength - 44, true);
  const pcm = new Int16Array(wav, 44),
    result = new Int16Array(output, 44);
  let offset = 0;
  for (const { frames, slots } of plans) {
    const sum = new Float32Array(frames * 1000);
    for (const s of slots) {
      const count = (s.end - s.start) * 1000;
      for (let i = 0; i < count; i++) {
        const gain = s.cut ? Math.min(1, (count - i) / 1200) : 1;
        sum[s.start * 1000 + i] += gain * pcm[s.source * 1000 + i];
      }
    }
    let peak = 32000;
    for (const v of sum) peak = Math.max(peak, Math.abs(v));
    for (let i = 0; i < sum.length; i++)
      result[offset++] = Math.round((sum[i] * 32000) / peak);
  }
  return new Blob([output], { type: "audio/wav" });
}
