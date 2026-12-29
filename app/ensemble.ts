import type { Shot, Reply } from "./town";
import type { Slot } from "./dialogue";
export type Task = {
  actor: string;
  distance?: number;
  target?: string;
  action: string;
  interaction?: string;
  prop?: string;
};
export const paired = (v?: string) => ["Toss", "High five", "Give"].includes(v);
export function available(scene: Shot, line: Shot | Reply) {
  const names = [scene.speaker, ...(scene.guests ?? [])];
  const partner = line.target ?? names.find((n) => n !== line.speaker);
  return names.filter(
    (n) => n !== line.speaker && (!paired(line.interaction) || n !== partner),
  );
}
export function validateParallel(scene: Shot, line: Shot | Reply) {
  if (line.parallel === undefined) return;
  if (!Array.isArray(line.parallel) || line.parallel.length > 5)
    throw Error("Use at most five parallel actions.");
  const free = new Set(available(scene, line)),
    objects = new Set([line.prop]);
  for (const task of line.parallel) {
    if (
      !free.delete(task.actor) ||
      !["Idle", "Jump", "Wave", "Walk", "Run"].includes(task.action) ||
      !["Hold", "Pick up", "None", "Give", "Toss", "High five"].includes(
        task.interaction ?? "None",
      )
    )
      throw Error("Choose a free guest and a supported parallel action.");
    if (
      paired(task.interaction) &&
      (!free.delete(task.target) || task.action !== "Idle")
    )
      throw Error("Each pair needs two free actors and Idle.");
    if (
      task.distance !== undefined &&
      (!Number.isFinite(task.distance) || Math.abs(task.distance) > 4)
    )
      throw Error("Travel distance must be between -4 and 4.");
    if (task.target && !paired(task.interaction))
      throw Error("Only paired interactions take a target.");
    if (task.interaction === "Pick up" && task.action !== "Idle")
      throw Error("Use Idle for a pickup.");
    if (
      task.prop &&
      !["Hold", "Pick up", "Give", "Toss"].includes(task.interaction)
    )
      throw Error("Use Hold, Pick up, Give or Toss with a parallel prop.");
    if (["Hold", "Pick up", "Give", "Toss"].includes(task.interaction)) {
      if (
        !/^(Book|Apple|Gift|Ball)(#[2-6])?$/.test(task.prop) ||
        objects.has(task.prop)
      )
        throw Error("Each simultaneous interaction needs a different object.");
      objects.add(task.prop);
    }
  }
}
export type Performance = Task & { progress: number };
export function ensemble(scene: Shot, slots: Slot[], frame: number) {
  if (!scene.speaker)
    return {
      shot: scene,
      action: slots[0],
      tasks: new Map<string, Performance>(),
    };
  const tasks = new Map<string, Performance>();
  const owners = new Map(scene.initial);
  let main = scene,
    action = slots[0];
  for (const slot of slots) {
    if (slot.start > frame) break;
    const line = slot.line;
    const names = [scene.speaker, ...(scene.guests ?? [])];
    const guests = names.filter((n) => n !== line.speaker);
    const target = line.target ?? guests[0];
    const progress = Math.min(
      1,
      (frame - slot.start) / (slot.end - slot.start),
    );
    const pair = paired(line.interaction);
    // A third speaker can handle another object without ending a handoff.
    const besidePair =
      !pair &&
      paired(main.interaction) &&
      frame < action.end &&
      line.speaker !== main.speaker &&
      line.speaker !== main.target &&
      line.prop &&
      line.prop !== main.prop &&
      ["Hold", "Pick up"].includes(line.interaction);
    if (besidePair) {
      owners.set(line.prop, line.speaker);
      if (progress < 1)
        tasks.set(line.speaker, {
          actor: line.speaker,
          action: "Idle",
          interaction: line.interaction,
          prop: line.prop,
          progress,
        });
    } else if (line.interaction && line.interaction !== "None") {
      if (
        frame < action.end &&
        main.prop &&
        ["Hold", "Pick up"].includes(main.interaction) &&
        main.speaker !== line.speaker
      ) {
        tasks.set(main.speaker, {
          actor: main.speaker,
          action: main.action,
          interaction: main.interaction,
          prop: main.prop,
          progress: (frame - action.start) / (action.end - action.start),
        });
      }
      action = slot;
      main = {
        ...scene,
        speaker: line.speaker,
        guests,
        target,
        interaction: line.interaction,
        prop: line.prop,
        mirror:
          names.length === 2 &&
          scene.lanes.indexOf(line.speaker) > scene.lanes.indexOf(target),
      };
      tasks.delete(line.speaker);
      if (pair) tasks.delete(target);
      if (line.prop && line.interaction !== "High five")
        owners.set(line.prop, pair ? target : line.speaker);
    }
    for (const task of line.parallel ?? []) {
      if (
        task.prop &&
        ["Hold", "Pick up", "Give", "Toss"].includes(task.interaction)
      )
        owners.set(task.prop, task.target ?? task.actor);
      if (progress < 1) {
        for (const [actor, old] of tasks)
          if (
            [task.actor, task.target]
              .filter(Boolean)
              .some((n) => n === actor || n === old.target)
          )
            tasks.delete(actor);
        tasks.set(task.actor, { ...task, progress });
      }
    }
  }
  if (frame >= action.end && tasks.size) {
    main = {
      ...scene,
      interaction: "None",
      prop: undefined,
      target: undefined,
    };
  }
  const activeProp =
    main.interaction !== "High five" && main.interaction !== "None"
      ? main.prop
      : undefined;
  for (const [name, task] of tasks) {
    if (
      task.target &&
      frame < action.end &&
      main.interaction !== "None" &&
      [task.actor, task.target].some(
        (n) =>
          n === main.speaker || (paired(main.interaction) && n === main.target),
      )
    ) {
      tasks.delete(name);
      continue;
    }
    if (task.prop && owners.get(task.prop) !== (task.target ?? name)) {
      tasks.delete(name);
      continue;
    }
    if (
      task.prop === activeProp &&
      activeProp &&
      owners.get(activeProp) === (task.target ?? name)
    )
      main = { ...main, interaction: "None", prop: undefined };
    if (
      ((name === main.speaker && main.interaction !== "None") ||
        (paired(main.interaction) && name === main.target)) &&
      frame < action.end
    )
      tasks.delete(name);
  }
  const carried = Array.from(owners).filter(
    ([p, n]) =>
      p !== main.prop && ![...tasks.values()].some((t) => t.prop === p),
  );
  return { shot: { ...main, carried }, tasks, action };
}
