import { paired, available, type Task } from "./ensemble";
import { props } from "./performance";
import { actions, type Shot, type Reply } from "./town";
export default function Parallel({
  scene,
  line,
  update,
}: {
  scene: Shot;
  line: Shot | Reply;
  update: (p: { parallel: Task[] }) => void;
}) {
  const actors = available(scene, line);
  if (!actors.length) return null;
  return (
    <div className="castFields">
      <label>Meanwhile</label>
      {actors.map((actor) => {
        const rest = (line.parallel ?? []).filter((t) => t.actor !== actor);
        if (rest.some((t) => t.target === actor)) return null;
        const partners = actors.filter(
          (n) =>
            n !== actor && !rest.some((t) => t.actor === n || t.target === n),
        );
        const task = line.parallel?.find((t) => t.actor === actor);
        const items = props.filter(
          (p) => p !== line.prop && !rest.some((t) => t.prop === p),
        );
        const save = (patch: Partial<Task>) =>
          update({
            parallel: [...rest, { actor, action: "Idle", ...task, ...patch }],
          });
        return (
          <div key={actor} className="mb-2">
            <small>{actor}</small>
            <div className="grid grid-cols-2 gap-1">
              <select
                aria-label={actor + " action"}
                value={task?.action ?? ""}
                onChange={(e) =>
                  e.target.value
                    ? save({ action: e.target.value })
                    : update({ parallel: rest })
                }
              >
                <option value="">Auto</option>
                {actions.map((a) => (
                  <option
                    key={a}
                    disabled={
                      (paired(task?.interaction) ||
                        task?.interaction === "Pick up") &&
                      a !== "Idle"
                    }
                  >
                    {a}
                  </option>
                ))}
              </select>
              <select
                aria-label={actor + " interaction"}
                value={task?.interaction ?? "None"}
                onChange={(e) =>
                  save({
                    interaction: e.target.value,
                    target: paired(e.target.value) ? partners[0] : undefined,
                    prop: ["None", "High five"].includes(e.target.value)
                      ? undefined
                      : items[0],
                    ...(paired(e.target.value) || e.target.value === "Pick up"
                      ? { action: "Idle" }
                      : {}),
                  })
                }
              >
                {[
                  "None",
                  "Hold",
                  "Pick up",
                  ...(partners.length ? ["Give", "Toss", "High five"] : []),
                ].map((m) => (
                  <option key={m}>{m}</option>
                ))}
              </select>
              {["Walk", "Run"].includes(task?.action) && (
                <label>
                  Travel
                  <input
                    type="number"
                    aria-label={actor + " travel"}
                    min={-4}
                    max={4}
                    step={0.2}
                    value={task.distance ?? (task.action === "Run" ? 3 : 1.8)}
                    onChange={(e) =>
                      save({
                        distance: Math.min(
                          4,
                          Math.max(-4, Number(e.target.value)),
                        ),
                      })
                    }
                  />
                </label>
              )}
              {task?.target && (
                <select
                  aria-label={actor + " partner"}
                  value={task.target}
                  onChange={(e) => save({ target: e.target.value })}
                >
                  {partners.map((n) => (
                    <option key={n}>{n}</option>
                  ))}
                </select>
              )}
              {task?.prop && (
                <select
                  aria-label={actor + " prop"}
                  value={task.prop}
                  onChange={(e) => save({ prop: e.target.value })}
                >
                  {items.map((p) => (
                    <option key={p}>{p}</option>
                  ))}
                </select>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
