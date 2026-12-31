"use client";
import { movement, groupFrame } from "./movement";
import { ensemble, validateParallel, available } from "./ensemble";
import Parallel from "./Parallel";
import { schedule, mix } from "./dialogue";
import { useMemo, useEffect, useRef, useState } from "react";
import {
  Box,
  Download,
  Clapperboard,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Maximize,
  Video,
  PersonStanding,
  AlignLeft,
  Film,
  CodeXml,
  RotateCcw,
  Monitor,
  Smartphone,
  Clock3,
  ChevronRight,
} from "lucide-react";
import {
  mouthFrames,
  checkPerformance,
  interactions,
  expressions,
  props,
  needsPartner,
  needsProp,
} from "./performance";
import { continuity, phonemes, transitions } from "./continuity";
import StoryTools, { api } from "./StoryTools";
import { fps, minimum, timeline } from "./timing";
import { castStory, validCast, places, voices, voiceName } from "./cast";
import legacy from "./legacy.json";
import sample from "./story.json";
import { town, actions, cameras, Shot } from "./town";
const pad = (n: number) => String(n).padStart(2, "0");
const stamp = (t: number) =>
  pad(Math.floor(t / 60)) + ":" + pad(Math.floor(t % 60));
export default function Studio() {
  const canvas = useRef<HTMLCanvasElement>(null),
    world = useRef<ReturnType<typeof town> | null>(null);
  const [shots, set] = useState<Shot[]>(sample),
    [pics, images] = useState<string[]>([]),
    [position, locate] = useState(0),
    [playing, play] = useState(false),
    [busy, status] = useState(""),
    [error, warn] = useState(""),
    [json, edit] = useState<string | null>(null);
  const index = Math.min(shots.length - 1, Math.floor(position)),
    q = shots[index];
  const [voice, choose] = useState("af_heart");
  const [loaded, ready] = useState(false);
  const player = useRef<HTMLAudioElement | null>(null);
  const [track, saveTrack] = useState<{
    key: string;
    raw: ArrayBuffer;
    counts: number[];
    mouth: ReturnType<typeof mouthFrames>;
  } | null>(null);
  const [retry, again] = useState(0);
  const [failed, fail] = useState("");
  const groups = shots.map((s) => [s, ...(s.replies ?? [])]);
  const lines = groups.flat();
  const mins = shots.flatMap((s) => [
    minimum(s),
    ...(s.replies ?? []).map(() => 24),
  ]);
  const key = JSON.stringify({
    lines: lines.map((s) => s.text),
    minimums: mins,
    voices: lines.map((s) => (s.speaker ? s.voice : voice)),
    voice,
  });
  const synced = voice && track?.key === key;
  const pending = !!voice && !synced;
  const sizes = synced
    ? track!.counts
    : lines.map((s, i) =>
        Math.max(
          mins[i],
          Math.ceil(fps * (s.text.trim().split(/\s+/).length * 0.4 + 0.45)),
        ),
      );
  const turns = schedule(groups, sizes);
  const sound = useMemo(
    () => (synced ? mix(track.raw, turns) : null),
    [synced, track, shots],
  );
  const plan = timeline(turns.map((t) => t.frames));
  const { total } = plan,
    time = plan.seconds(position);
  const seek = (t: number) => locate(plan.at(t));
  useEffect(() => {
    if (!loaded || !pending) return;
    const controller = new AbortController();
    fail("");
    warn("");
    const timer = setTimeout(async () => {
      try {
        const response = await fetch(api + "/narrate?timed=true", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: key,
          signal: controller.signal,
        });
        if (!response.ok)
          throw Error((await response.json()).detail || "Kokoro unavailable");
        const counts = JSON.parse(response.headers.get("X-Frames") || "[]");
        if (counts.length !== lines.length)
          throw Error("Restart the updated API on port 8001");
        const data = await response.arrayBuffer();
        const end = 4 + new DataView(data).getUint32(0, true);
        const cues = JSON.parse(new TextDecoder().decode(data.slice(4, end)));
        const raw = data.slice(end);
        const mouth = mouthFrames(
          raw,
          counts.reduce((a: number, b: number) => a + b, 0),
        );
        phonemes(cues, counts, mouth);
        if (!controller.signal.aborted) saveTrack({ key, raw, counts, mouth });
      } catch (e) {
        if (!controller.signal.aborted) {
          fail(key);
          warn(
            (e instanceof Error ? e.message : "Narration failed") +
              " · Retry or select Silent",
          );
        }
      }
    }, 450);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [key, loaded, pending, retry]);
  async function toggle() {
    if (playing) {
      play(false);
      return;
    }
    warn("");
    try {
      const offset = time >= total ? 0 : time;
      const blob = sound;
      if (blob) {
        const audio = new Audio(URL.createObjectURL(blob));
        player.current = audio;
        audio.currentTime = offset;
        await audio.play();
      }
      seek(offset);
      play(true);
    } catch (e) {
      if (player.current) {
        player.current.pause();
        URL.revokeObjectURL(player.current.src);
        player.current = null;
      }
      warn(
        e instanceof Error
          ? e.message + " · Check narration or select Silent."
          : "Playback failed",
      );
    } finally {
      status("");
    }
  }
  function recast(changes: Partial<Shot>, globalVoice = false) {
    play(false);
    try {
      const next = shots.map((shot, i) =>
        i === index || (globalVoice && shot.speaker === q.speaker)
          ? { ...shot, ...changes }
          : shot,
      );
      if (!validCast(next[index]))
        throw Error(
          "Enter one speaker and up to five other names, each 1–28 characters.",
        );
      const edited = next[index];
      if (globalVoice)
        for (let i = 0; i < next.length; i++)
          next[i] = {
            ...next[i],
            replies: next[i].replies?.map((r) =>
              r.speaker === q.speaker ? { ...r, voice: changes.voice } : r,
            ),
          };
      if (
        !globalVoice &&
        edited.replies?.some(
          (r) =>
            ![edited.speaker, ...(edited.guests ?? [])].includes(r.speaker),
        )
      )
        throw Error("Change the reply speaker before removing this character.");

      if (needsPartner(edited.interaction)) {
        if (!edited.guests?.length)
          Object.assign(edited, {
            interaction: "None",
            target: undefined,
            prop: undefined,
          });
        else if (!edited.guests.includes(edited.target))
          edited.target = edited.guests[0];
      }
      if (!globalVoice && edited.replies)
        edited.replies = edited.replies.map((r) => {
          if (!needsPartner(r.interaction)) return r;
          const others = [edited.speaker, ...(edited.guests ?? [])].filter(
            (v) => v !== r.speaker,
          );
          if (!others.length)
            return {
              ...r,
              interaction: "None",
              target: undefined,
              prop: undefined,
            };
          return {
            ...r,
            target: others.includes(r.target) ? r.target : others[0],
          };
        });
      checkPerformance(edited);
      if (!globalVoice) {
        const clean = (line) =>
          line.parallel?.filter(
            (t) =>
              available(edited, line).includes(t.actor) &&
              (!t.prop || t.prop !== line.prop) &&
              (!t.target || available(edited, line).includes(t.target)),
          );
        edited.parallel = clean(edited);
        edited.replies = edited.replies?.map((r) => ({
          ...r,
          parallel: clean(r),
        }));
      }
      set(castStory(next));
      warn("");
    } catch (e) {
      warn((e as Error).message);
    }
  }
  function change(p: Partial<Shot>) {
    play(false);
    if (q.speaker && ("prop" in p || "target" in p || "interaction" in p))
      return recast(p);
    set(shots.map((s, i) => (i === index ? { ...s, ...p } : s)));
  }
  const scenes = useMemo(
    () =>
      continuity(shots, (scene, i) =>
        movement(scene, turns[i].slots, turns[i].frames),
      ),
    [shots, track, synced],
  );
  const blend = useRef<HTMLCanvasElement | null>(null);
  function draw(t: number) {
    const pos = plan.at(t),
      i = Math.min(shots.length - 1, Math.floor(pos));
    const frame = Math.max(0, Math.floor((pos - i) * plan.counts[i] + 1e-6));
    const slots = turns[i].slots,
      started = slots.filter((v) => v.start <= frame);
    const active = started.filter((v) => frame < v.end),
      current = active.at(-1) ?? started.at(-1);
    const live = new Map();
    for (const v of active) {
      const j = v.source + frame - v.start;
      live.set(v.line.speaker, {
        line: v.line,
        phase: (frame - v.start) / (v.end - v.start),
        jaw: sound ? track.mouth.open[j] : 0,
        width: sound ? track.mouth.width[j] : 0,
      });
    }
    const { shot, action, tasks } = ensemble(scenes[i], slots, frame);
    const line = active.length ? current.line : { ...current.line, text: "" };
    world.current?.draw(
      shot,
      pos - i,
      t,
      0,
      0,
      plan.counts[i] / fps,
      true,
      line,
      Math.min(1, (frame - current.start) / (current.end - current.start)),
      (action.end - action.start) / fps,
      live,
      (frame - action.start) / fps,
      tasks,
      scenes[i].speaker ? movement(scenes[i], slots, frame) : undefined,
      groupFrame(scenes[i], slots, frame),
    );
    if (
      i &&
      scenes[i].transition === "Fade" &&
      (pos - i) * plan.counts[i] < 5
    ) {
      const c = canvas.current!.getContext("2d")!;
      c.save();
      c.globalAlpha =
        Math.cos(((pos - i) * plan.counts[i] * Math.PI) / 10) ** 2;
      c.fillStyle = "black";
      c.fillRect(0, 0, 540, 960);
      c.restore();
    }
    const next = scenes[i + 1],
      left = ((1 - (pos - i)) * plan.counts[i]) / fps;
    if (!next || left > 0.34 || next.transition === "Cut" || !world.current)
      return;
    const base = canvas.current!,
      ctx = base.getContext("2d")!;
    const mix = 1 - left / 0.34;
    if (next.transition === "Fade") {
      ctx.save();
      ctx.fillStyle = "black";
      ctx.globalAlpha = Math.sin((Math.PI * mix) / 2) ** 2;
      ctx.fillRect(0, 0, 540, 960);
      ctx.restore();
    } else {
      const scratch = (blend.current ??= document.createElement("canvas"));
      if (scratch.width !== 540) {
        scratch.width = 540;
        scratch.height = 960;
      }
      scratch.getContext("2d")!.drawImage(base, 0, 0);
      const incoming = ensemble(next, turns[i + 1].slots, 0);
      world.current.draw(
        incoming.shot,
        0,
        t + left,
        0,
        0,
        plan.counts[i + 1] / fps,
        false,
        undefined,
        0,
        undefined,
        undefined,
        0,
        incoming.tasks,
        next.speaker ? movement(next, turns[i + 1].slots, 0) : undefined,
        groupFrame(next, turns[i + 1].slots, 0),
      );
      ctx.save();
      ctx.globalAlpha = 1 - mix * mix * (3 - 2 * mix);
      ctx.drawImage(scratch, 0, 0);
      ctx.restore();
    }
  }
  useEffect(() => {
    try {
      world.current = town(canvas.current!);
    } catch {
      warn("WebGL 2 unavailable. Enable graphics acceleration.");
    }
    const preference = localStorage.getItem("town-voice");
    if (
      preference !== null &&
      ["", "af_heart", "af_bella", "am_michael"].includes(preference)
    )
      choose(preference);
    const saved = localStorage.getItem("town1");
    if (saved) set(JSON.parse(saved));
    ready(true);
    return () => world.current?.dispose();
  }, []);
  useEffect(() => {
    if (!loaded || !world.current) return;
    localStorage.setItem("town1", JSON.stringify(shots));
    images(
      shots.map((_, i) => {
        draw(plan.seconds(i + 0.4));
        return canvas.current!.toDataURL("image/jpeg", 0.65);
      }),
    );
    draw(time);
  }, [shots, loaded]);
  useEffect(() => {
    if (!busy) draw(time);
  }, [time, busy, sound, shots]);
  useEffect(() => {
    if (!playing) return;
    const start = performance.now() - time * 1000;
    let id = 0;
    function tick(now: number) {
      const t = Math.min(
        total,
        player.current
          ? player.current.ended
            ? total
            : player.current.currentTime
          : (now - start) / 1000,
      );
      seek(t);
      if (t >= total) play(false);
      else id = requestAnimationFrame(tick);
    }
    id = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(id);
      if (player.current) {
        player.current.pause();
        URL.revokeObjectURL(player.current.src);
        player.current = null;
      }
    };
  }, [playing]);
  function go(t: number) {
    play(false);
    seek(t);
  }
  async function render() {
    play(false);
    warn("");
    try {
      if (!world.current) throw Error();

      const frames: Blob[] = [];
      for (let i = 0; i < plan.frames; i++) {
        status("Rendering " + Math.floor((100 * i) / plan.frames) + "%");
        draw(i / 24);
        frames.push(
          await new Promise<Blob>((yes, no) =>
            canvas.current!.toBlob(
              (b) => (b ? yes(b) : no()),
              "image/jpeg",
              0.93,
            ),
          ),
        );
      }
      status("Encoding…");
      const data = new FormData();
      data.append("frames", new Blob(frames), "frames.mjpg");
      if (sound) data.append("audio", sound, "voice.wav");
      const res = await fetch(api + "/export", {
        method: "POST",
        body: data,
      });
      if (!res.ok) throw Error();
      const a = document.createElement("a");
      a.href = URL.createObjectURL(await res.blob());
      a.download =
        shots[0].name === sample[0].name
          ? "Lucky Catch.mp4"
          : "StastsTownAi.mp4";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    } catch (e) {
      warn(
        e instanceof Error && e.message
          ? e.message
          : "Export failed. Check FastAPI on port 8001.",
      );
    } finally {
      status("");
    }
  }
  function apply() {
    try {
      const list = JSON.parse(
        json!
          .replace(/[\\/]+[ \t]*(?=\r?$)/gm, "")
          .trim()
          .replace(/^```(?:json)?/i, "")
          .replace(/```$/, ""),
      );
      if (!Array.isArray(list) || !list.length || list.length > 60)
        throw Error("Use a JSON array with 1–60 scenes.");
      for (const [index, s] of list.entries()) {
        const fail = (message: string) => {
          throw Error("Scene " + (index + 1) + " — " + message);
        };
        if (
          !s ||
          typeof s !== "object" ||
          ![s.name, s.text].every((v) => typeof v === "string")
        )
          fail("Include name and text as strings.");
        if (s.text.length > 180) fail("Shorten the caption to 180 characters.");
        if (
          s.duration !== undefined &&
          (!Number.isFinite(s.duration) || s.duration < 1 || s.duration > 60)
        )
          fail("Duration must be 1–60 seconds.");
        if (s.transition !== undefined && !transitions.includes(s.transition))
          fail("Choose Cut, Fade or Dissolve.");
        if (s.release !== undefined && !props.includes(s.release))
          fail("Use a supported object ID for release.");
        if (s.reset !== undefined && typeof s.reset !== "boolean")
          fail("Use true or false for reset.");
        if (!actions.includes(s.action))
          fail("Choose an action from " + actions.join(", "));
        if (!cameras.includes(s.camera))
          fail("Choose a camera from " + cameras.join(", "));
        if (s.location !== undefined && !places.includes(s.location))
          fail("Choose a location from " + places.join(", "));
        if (
          "speaker" in s
            ? !validCast(s)
            : !["Leo", "Mia", "Both", "Pup"].includes(s.focus)
        )
          fail("Include a speaker, location and up to five distinct guests.");
        for (const key of s.speaker
          ? ["start", "end"]
          : ["start", "end", "dog", "to"])
          if (!Number.isFinite(s[key]) || Math.abs(s[key]) > 25)
            fail(key + " must be a number between −25 and 25.");
        if (!Number.isFinite(s.zoom) || s.zoom < 0.7 || s.zoom > 1.5)
          fail("Zoom must be 0.7–1.5.");
        checkPerformance(s);
        validateParallel(s, s);
        for (const r of s.replies ?? []) validateParallel(s, r);
        if (
          s.carry !== undefined &&
          (!Array.isArray(s.carry) ||
            s.carry.some((v) => !props.includes(v)) ||
            new Set(s.carry).size !== s.carry.length)
        )
          throw Error("Use distinct supported objects in carry.");
        if (
          s.replies !== undefined &&
          (!s.speaker ||
            !Array.isArray(s.replies) ||
            s.replies.length > 7 ||
            s.replies.some(
              (r) =>
                ![s.speaker, ...(s.guests ?? [])].includes(r.speaker) ||
                typeof r.text !== "string" ||
                r.text.length > 180 ||
                !expressions.includes(r.expression ?? "Neutral") ||
                !["Nod", "Shake", "Auto"].includes(r.gesture ?? "Auto"),
            ))
        )
          throw Error(
            "Use up to seven replies from characters in this scene, each under 181 characters.",
          );
      }
      for (const s of list)
        for (const r of s.replies ?? []) {
          if (
            !["Pause", "Overlap", "Interrupt"].includes(r.timing ?? "Pause") ||
            (r.delay !== undefined &&
              (!Number.isFinite(r.delay) || r.delay < 0 || r.delay > 5))
          )
            throw Error(
              "Use Pause, Overlap or Interrupt with delay 0–5 seconds.",
            );
          checkPerformance({
            ...s,
            interaction: r.interaction ?? "None",
            target: r.target,
            prop: r.prop,
            guests: [s.speaker, ...(s.guests ?? [])].filter(
              (n) => n !== r.speaker,
            ),
          });
        }
      set(castStory(list));
      locate(0);
      warn("");
      edit(null);
    } catch (e) {
      alert(
        (e instanceof Error && e.message) ||
          "Use 1–60 scenes (optional duration 1–60 seconds) with the sample fields, captions under 181 characters, positions ±25 and zoom 0.7–1.5.",
      );
    }
  }
  return (
    <main inert={!!busy}>
      <header>
        <b>
          <Box size={25} />
          StastsTownAi
        </b>
        <span className="divider" />{" "}
        <strong className="truncate max-w-32">
          {shots[0].name === sample[0].name ? "Lucky Catch" : shots[0].name}
        </strong>
        <small className="ml-3 flex items-center gap-2">
          <i /> Local project
        </small>
        <button
          className="ml-auto outlineBtn"
          onClick={() => {
            play(false);
            edit(JSON.stringify(shots, null, 2));
          }}
        >
          <CodeXml /> Story JSON
        </button>
        <select
          className="voice"
          aria-label="Narration voice"
          value={voice}
          onChange={(e) => {
            play(false);
            choose(e.target.value);
            localStorage.setItem("town-voice", e.target.value);
            warn("");
          }}
        >
          {shots.every((s) => s.speaker) ? (
            <option value={voice || "af_heart"}>Cast voices</option>
          ) : (
            <>
              <option value="af_heart">Narrator · Heart</option>
              <option value="af_bella">Narrator · Bella</option>
              <option value="am_michael">Narrator · Michael</option>
            </>
          )}
          <option value="">Silent</option>
        </select>
        <button className="primary" disabled={pending} onClick={render}>
          <Download />
          {busy ||
            (pending
              ? failed === key
                ? "Voice error"
                : "Timing…"
              : "Export MP4")}
        </button>
      </header>
      <div className="workspace">
        <aside>
          <h2>
            <Clapperboard />
            Scenes <em>{shots.length}</em>
            <button
              className="ml-auto purple"
              disabled={shots.length >= 60}
              title="Insert scene"
              onClick={() => {
                play(false);
                const next = [...shots];
                next.splice(index + 1, 0, {
                  ...q,
                  name: "New scene",
                  parallel: undefined,
                  replies: undefined,
                  carry: undefined,
                  reset: false,
                  release: undefined,
                  interaction: undefined,
                  prop: undefined,
                  target: undefined,
                  expression: undefined,
                  text: "",
                  action: "Idle",
                  start: q.end,
                  dog: q.to,
                  duration: undefined,
                });
                set(next);
                locate(index + 1);
              }}
            >
              + Add
            </button>
          </h2>
          {shots.map((s, i) => (
            <button
              key={i}
              className={"shot " + (index === i ? "active" : "")}
              onClick={() => go(plan.seconds(i))}
            >
              <small>{pad(i + 1)}</small>
              <div
                className="thumb"
                style={{ backgroundImage: "url(" + (pics[i] || "") + ")" }}
              />
              <div className="truncate">
                {s.name}
                <small className="block mt-1">
                  {s.speaker ? s.speaker + " · " : ""}
                  {(plan.counts[i] / fps).toFixed(1)}s
                </small>
              </div>
            </button>
          ))}
        </aside>
        <section>
          <div className="strip">
            <Monitor />
            Preview
            <span className="ml-auto flex items-center gap-1">
              <Smartphone />
              9:16
            </span>
          </div>
          <div className="stage">
            <canvas ref={canvas} />
            {error && (
              <button
                onClick={() => {
                  warn("");
                  if (pending) again((n) => n + 1);
                }}
              >
                {error} ×
              </button>
            )}
          </div>
          <div className="controls">
            <small>
              {stamp(time)} / {stamp(total)}
            </small>
            <button
              aria-label="Previous"
              onClick={() => go(plan.seconds(Math.max(0, index - 1)))}
            >
              <SkipBack />
            </button>
            <button
              className="start"
              aria-label="Play or pause"
              disabled={pending}
              onClick={toggle}
            >
              {playing ? <Pause /> : <Play />}
            </button>
            <button
              aria-label="Next"
              onClick={() =>
                go(plan.seconds(Math.min(shots.length - 1, index + 1)))
              }
            >
              <SkipForward />
            </button>
            <button
              aria-label="Fullscreen"
              onClick={() => canvas.current?.requestFullscreen()}
            >
              <Maximize />
            </button>
          </div>
        </section>
        <aside className="right">
          <h2>
            <Film />
            Scene settings
            <button
              className="ml-auto"
              title="Reset scene"
              onClick={() =>
                q.speaker
                  ? recast({
                      interaction: undefined,
                      prop: undefined,
                      target: undefined,
                      expression: undefined,
                      replies: undefined,
                      carry: undefined,
                      parallel: undefined,
                      ...sample[index % sample.length],
                      voice: undefined,
                      duration: undefined,
                    })
                  : change({
                      ...legacy[index % legacy.length],
                      location: undefined,
                      duration: undefined,
                    })
              }
            >
              <RotateCcw />
            </button>
          </h2>
          <small className="purple">SCENE {pad(index + 1)}</small>
          <input
            className="title"
            value={q.name}
            onChange={(e) => change({ name: e.target.value })}
          />
          <div
            className="castFields"
            key={JSON.stringify([index, q.speaker, q.guests])}
          >
            <label>Location</label>
            <select
              aria-label="Location"
              value={q.location ?? "Town"}
              onChange={(e) => change({ location: e.target.value })}
            >
              {places.map((place) => (
                <option key={place}>{place}</option>
              ))}
            </select>
            {q.speaker ? (
              <>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label>Speaker</label>
                    <input
                      aria-label="Speaker"
                      list="castNames"
                      maxLength={28}
                      defaultValue={q.speaker}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") e.currentTarget.blur();
                      }}
                      onBlur={(e) => {
                        const speaker = e.target.value.trim();
                        e.target.value = q.speaker;
                        if (speaker !== q.speaker)
                          recast({
                            speaker,
                            voice: undefined,
                            guests: q.guests?.filter((n) => n !== speaker),
                          });
                      }}
                    />
                    <datalist id="castNames">
                      {Array.from(
                        new Set(
                          shots.flatMap((s) =>
                            s.speaker ? [s.speaker, ...(s.guests ?? [])] : [],
                          ),
                        ),
                      ).map((n) => (
                        <option key={n} value={n} />
                      ))}
                    </datalist>
                  </div>
                  <div>
                    <label>Voice</label>
                    <select
                      aria-label="Character voice"
                      value={q.voice}
                      onChange={(e) => recast({ voice: e.target.value }, true)}
                    >
                      {voices.map((v) => (
                        <option
                          disabled={shots.some(
                            (s) => s.speaker !== q.speaker && s.voice === v,
                          )}
                          value={v}
                          key={v}
                        >
                          {voiceName(v)}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <label>Guests · up to five</label>
                <input
                  aria-label="Guests"
                  placeholder="Names separated by commas"
                  defaultValue={q.guests?.join(", ")}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") e.currentTarget.blur();
                  }}
                  onBlur={(e) => {
                    const guests = e.target.value
                      .split(",")
                      .map((n) => n.trim())
                      .filter(Boolean);
                    e.target.value = q.guests?.join(", ") ?? "";
                    recast({ guests });
                  }}
                />
              </>
            ) : (
              <button
                className="purple mt-4"
                onClick={() =>
                  recast({
                    speaker: "Alex",
                    guests: [],
                    location: q.location ?? "Town",
                    focus: undefined,
                    dog: undefined,
                    to: undefined,
                  })
                }
              >
                Customize cast
              </button>
            )}
          </div>
          {q.speaker && (
            <div className="castFields grid grid-cols-2 gap-x-2">
              <div>
                <label>Expression</label>
                <select
                  aria-label="Expression"
                  value={q.expression ?? "Happy"}
                  onChange={(e) => change({ expression: e.target.value })}
                >
                  {expressions.map((a) => (
                    <option key={a}>{a}</option>
                  ))}
                </select>
              </div>
              <div>
                <label>Interaction</label>
                <select
                  aria-label="Interaction"
                  value={q.interaction ?? "None"}
                  onChange={(e) => {
                    const mode = e.target.value;
                    recast({
                      interaction: mode,
                      prop: needsProp(mode)
                        ? props.includes(q.prop)
                          ? q.prop
                          : "Ball"
                        : undefined,
                      target: needsPartner(mode) ? q.guests[0] : undefined,
                      ...(mode !== "None" && mode !== "Hold"
                        ? { action: "Idle", end: q.start }
                        : {}),
                    });
                  }}
                >
                  {interactions.map((a) => (
                    <option
                      key={a}
                      disabled={needsPartner(a) && !q.guests?.length}
                    >
                      {a}
                    </option>
                  ))}
                </select>
              </div>
              {needsProp(q.interaction) && (
                <div>
                  <label>Object</label>
                  <select
                    aria-label="Object"
                    value={q.prop}
                    onChange={(e) => change({ prop: e.target.value })}
                  >
                    {props.map((a) => (
                      <option key={a}>{a}</option>
                    ))}
                  </select>
                </div>
              )}
              {needsPartner(q.interaction) && (
                <div>
                  <label>Partner</label>
                  <select
                    aria-label="Partner"
                    value={q.target ?? q.guests[0]}
                    onChange={(e) => change({ target: e.target.value })}
                  >
                    {q.guests.map((a) => (
                      <option key={a}>{a}</option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          )}
          {q.speaker && <Parallel scene={q} line={q} update={recast} />}
          <label>
            <AlignLeft />
            Caption & narration
          </label>
          <textarea
            maxLength={180}
            value={q.text}
            onChange={(e) => change({ text: e.target.value })}
          />
          {q.speaker && (
            <div className="castFields">
              {q.replies?.map((r, i) => {
                const update = (patch) =>
                  recast({
                    replies: q.replies.map((v, j) =>
                      i === j ? { ...v, ...patch } : v,
                    ),
                  });
                return (
                  <div key={i}>
                    <label>
                      Reply {i + 1} · {voiceName(r.voice)}
                      <button
                        className="ml-auto"
                        onClick={() =>
                          change({
                            replies: q.replies.filter((_, j) => i !== j),
                          })
                        }
                      >
                        Remove
                      </button>
                    </label>
                    <div className="grid grid-cols-2 gap-1">
                      <select
                        aria-label="Reply speaker"
                        value={r.speaker}
                        onChange={(e) =>
                          update({ speaker: e.target.value, voice: undefined })
                        }
                      >
                        {[q.speaker, ...(q.guests ?? [])].map((n) => (
                          <option key={n}>{n}</option>
                        ))}
                      </select>
                      <select
                        aria-label="Reply expression"
                        value={r.expression ?? "Neutral"}
                        onChange={(e) => update({ expression: e.target.value })}
                      >
                        {expressions.map((n) => (
                          <option key={n}>{n}</option>
                        ))}
                      </select>
                    </div>
                    <textarea
                      aria-label="Reply text"
                      maxLength={180}
                      value={r.text}
                      onChange={(e) => update({ text: e.target.value })}
                    />
                    <select
                      aria-label="Reply gesture"
                      value={r.gesture ?? "Auto"}
                      onChange={(e) => update({ gesture: e.target.value })}
                    >
                      {["Auto", "Nod", "Shake"].map((n) => (
                        <option key={n}>{n}</option>
                      ))}
                    </select>
                    <label>Timing · seconds</label>
                    <div className="grid grid-cols-2 gap-1">
                      <select
                        aria-label="Reply timing"
                        value={r.timing ?? "Pause"}
                        onChange={(e) => update({ timing: e.target.value })}
                      >
                        {["Pause", "Overlap", "Interrupt"].map((v) => (
                          <option key={v}>{v}</option>
                        ))}
                      </select>
                      <input
                        aria-label="Delay seconds"
                        type="number"
                        step=".05"
                        min="0"
                        max="5"
                        placeholder="Auto"
                        value={r.delay ?? ""}
                        onChange={(e) =>
                          update({
                            delay:
                              e.target.value === ""
                                ? undefined
                                : Math.max(0, Math.min(5, +e.target.value)),
                          })
                        }
                      />
                    </div>
                    <label>Reply interaction</label>
                    <select
                      aria-label="Reply interaction"
                      value={r.interaction ?? "None"}
                      onChange={(e) =>
                        update({
                          interaction: e.target.value,
                          prop: needsProp(e.target.value) ? "Ball" : undefined,
                          target: needsPartner(e.target.value)
                            ? [q.speaker, ...(q.guests ?? [])].find(
                                (v) => v !== r.speaker,
                              )
                            : undefined,
                        })
                      }
                    >
                      {interactions.map((v) => (
                        <option
                          key={v}
                          disabled={
                            v !== "None" &&
                            v !== "Hold" &&
                            (q.action !== "Idle" || q.start !== q.end)
                          }
                        >
                          {v}
                        </option>
                      ))}
                    </select>
                    {needsProp(r.interaction) && (
                      <select
                        aria-label="Reply object"
                        value={r.prop}
                        onChange={(e) => update({ prop: e.target.value })}
                      >
                        {props.map((v) => (
                          <option key={v}>{v}</option>
                        ))}
                      </select>
                    )}
                    {needsPartner(r.interaction) && (
                      <select
                        aria-label="Reply partner"
                        value={r.target}
                        onChange={(e) => update({ target: e.target.value })}
                      >
                        {[q.speaker, ...(q.guests ?? [])]
                          .filter((v) => v !== r.speaker)
                          .map((v) => (
                            <option key={v}>{v}</option>
                          ))}
                      </select>
                    )}
                    <Parallel scene={q} line={r} update={update} />
                  </div>
                );
              })}
              <button
                className="purple mt-3"
                disabled={!q.guests?.length || q.replies?.length >= 7}
                onClick={() =>
                  recast({
                    replies: [
                      ...(q.replies ?? []),
                      {
                        speaker:
                          q.replies?.at(-1)?.speaker === q.guests[0]
                            ? q.speaker
                            : q.guests[0],
                        text: "",
                        expression: "Neutral",
                      },
                    ],
                  })
                }
              >
                + Add reply
              </button>
              <label>Start carrying · {q.speaker}</label>
              <div className="flex gap-2 flex-wrap">
                {props.map((item) => (
                  <button
                    key={item}
                    aria-pressed={!!q.carry?.includes(item)}
                    className={q.carry?.includes(item) ? "purple" : "text-xs"}
                    onClick={() =>
                      change({
                        carry: q.carry?.includes(item)
                          ? q.carry.filter((v) => v !== item)
                          : [...(q.carry ?? []), item],
                      })
                    }
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>
          )}
          <label>
            Minimum seconds{" "}
            <input
              aria-label="Minimum seconds"
              className="ml-auto w-20"
              type="number"
              min={1}
              max={60}
              step={0.5}
              placeholder="Auto"
              value={q.duration ?? ""}
              onChange={(e) =>
                change({
                  duration: e.target.value
                    ? Math.min(60, Math.max(1, +e.target.value))
                    : undefined,
                })
              }
            />
          </label>
          <label>
            <PersonStanding />
            {q.speaker ?? "Leo"}’s action
          </label>
          <select
            aria-label="Action"
            value={q.action}
            onChange={(e) =>
              change({
                action: e.target.value,
                replies: q.replies?.map((r) =>
                  e.target.value !== "Idle" &&
                  r.interaction &&
                  r.interaction !== "Hold"
                    ? {
                        ...r,
                        interaction: "None",
                        prop: undefined,
                        target: undefined,
                      }
                    : r,
                ),
                ...(q.interaction &&
                q.interaction !== "Hold" &&
                e.target.value !== "Idle"
                  ? { interaction: "None", prop: undefined, target: undefined }
                  : {}),
              })
            }
          >
            {actions.map((a) => (
              <option key={a}>{a}</option>
            ))}
          </select>
          {index > 0 && (
            <>
              <label>Transition in</label>
              <select
                aria-label="Transition"
                value={q.transition ?? "Dissolve"}
                onChange={(e) => change({ transition: e.target.value })}
              >
                {transitions.map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
              {q.speaker && (
                <>
                  <label>
                    <input
                      type="checkbox"
                      checked={!!q.reset}
                      onChange={(e) => change({ reset: e.target.checked })}
                    />
                    Reset continuity
                  </label>
                  <label>Release object</label>
                  <select
                    aria-label="Release object"
                    value={q.release ?? ""}
                    onChange={(e) =>
                      change({ release: e.target.value || undefined })
                    }
                  >
                    <option value="">Keep objects</option>
                    {props.map((v) => (
                      <option key={v}>{v}</option>
                    ))}
                  </select>
                </>
              )}
            </>
          )}
          <label>
            <Video />
            Camera movement
          </label>
          <select
            value={q.camera}
            onChange={(e) => change({ camera: e.target.value })}
          >
            {cameras.map((a) => (
              <option key={a}>{a}</option>
            ))}
          </select>
          <label>
            Zoom <small className="ml-auto">{q.zoom.toFixed(2)}×</small>
          </label>
          <input
            type="range"
            min=".7"
            max="1.5"
            step=".05"
            value={q.zoom}
            onChange={(e) => change({ zoom: +e.target.value })}
          />
          <button
            className="mt-5 mb-4 text-red-300"
            disabled={shots.length === 1}
            onClick={() => {
              play(false);
              set(shots.filter((_, i) => i !== index));
              locate(Math.min(index, shots.length - 2));
            }}
          >
            Remove scene
          </button>
        </aside>
      </div>
      <footer>
        <h2>
          <Film />
          Timeline{" "}
          <small className="ml-auto flex gap-2">
            <Clock3 />
            {pending ? "~" : ""}
            {total.toFixed(2)}s · 24 fps
          </small>
        </h2>
        <div className="track">
          <div className="flex justify-between">
            {Array.from({ length: 7 }, (_, i) => (total * i) / 6).map((t) => (
              <small key={t}>{total < 7 ? t.toFixed(1) + "s" : stamp(t)}</small>
            ))}
          </div>
          <div className="flex gap-1 mt-2">
            {shots.map((s, i) => (
              <div
                className={"clip " + (index === i ? "active" : "")}
                key={i}
                style={{
                  flex: plan.counts[i] + " 1 0",
                  minWidth: 0,
                  backgroundImage:
                    "linear-gradient(0deg,#100b21cc,transparent),url(" +
                    (pics[i] || "") +
                    ")",
                }}
              >
                <strong>
                  {pad(i + 1)} &nbsp; {s.name}
                </strong>
              </div>
            ))}
          </div>
          <div
            className="cursor"
            style={{ left: (time / total) * 100 + "%" }}
          />
          <input
            aria-label="Timeline"
            type="range"
            min="0"
            max={total}
            step=".01"
            value={time}
            onChange={(e) => go(+e.target.value)}
          />
        </div>
      </footer>
      {json !== null && (
        <div className="modal">
          <article>
            <h2>
              Story JSON · Auto timing
              <button
                className="ml-auto purple"
                onClick={() => edit(JSON.stringify(sample, null, 2))}
              >
                Load example
              </button>
            </h2>
            <StoryTools edit={edit} />
            <textarea value={json} onChange={(e) => edit(e.target.value)} />
            <div className="flex justify-end gap-5 mt-4">
              <button onClick={() => edit(null)}>Cancel</button>
              <button className="primary" onClick={apply}>
                Apply story
                <ChevronRight />
              </button>
            </div>
          </article>
        </div>
      )}
    </main>
  );
}
