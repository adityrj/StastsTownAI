import type { Shot } from "./town";
export const places = ["Town", "Park", "Beach", "Snow", "Forest"];
export const voices = [
  "af_bella",
  "am_michael",
  "af_nicole",
  "am_puck",
  "af_sky",
  "am_eric",
  "af_sarah",
  "am_echo",
  "af_jessica",
  "am_liam",
  "af_kore",
  "am_onyx",
];
export const voiceName = (v: string) =>
  v.slice(3, 4).toUpperCase() + v.slice(4);
export function castStory(list: Shot[]) {
  const lines = list.flatMap((s) => [s, ...(s.replies ?? [])]);
  const cast = new Map<string, string>();
  for (const s of lines) {
    if (!s.speaker) continue;
    if (s.voice) {
      if (!voices.includes(s.voice))
        throw Error("Unknown voice for " + s.speaker);
      if (cast.has(s.speaker) && cast.get(s.speaker) !== s.voice)
        throw Error("Use the same voice for " + s.speaker + " in every scene.");
      if (!cast.has(s.speaker) && [...cast.values()].includes(s.voice))
        throw Error(
          voiceName(s.voice) +
            " is assigned to another character. Choose a free voice.",
        );
      cast.set(s.speaker, s.voice);
    }
  }
  for (const s of lines)
    if (s.speaker && !cast.has(s.speaker)) {
      const next = voices.find((v) => ![...cast.values()].includes(v));
      if (!next) throw Error("Use up to 12 different speakers.");
      cast.set(s.speaker, next);
    }
  return list.map((s) =>
    s.speaker
      ? {
          ...s,
          voice: cast.get(s.speaker),
          replies: s.replies?.map((r) => ({
            ...r,
            voice: cast.get(r.speaker),
          })),
        }
      : s,
  );
}
export function validCast(s: Shot) {
  const names = [s.speaker, ...(Array.isArray(s.guests) ? s.guests : [])];
  return (
    places.includes(s.location) &&
    (!("guests" in s) || Array.isArray(s.guests)) &&
    names.length <= 6 &&
    new Set(names).size === names.length &&
    names.every(
      (n) =>
        typeof n === "string" &&
        n.trim() === n &&
        n.length > 0 &&
        n.length <= 28 &&
        !n.includes(","),
    )
  );
}
