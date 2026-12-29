import { useState } from "react";
import { prompt } from "./prompt";
export const api = "http://127.0.0.1:8001";
export default function StoryTools({ edit }: { edit: (s: string) => void }) {
  const [idea, write] = useState(""),
    [note, say] = useState(""),
    [models, list] = useState<string[]>([]),
    [model, pick] = useState(""),
    [waiting, wait] = useState(false);
  async function local() {
    wait(true);
    try {
      if (!model) {
        const res = await fetch(api + "/models");
        if (!res.ok) throw Error();
        const names = await res.json();
        if (!names.length) throw Error();
        list(names);
        pick(names[0]);
        say("Choose a model, then generate.");
      } else {
        say("Writing locally…");
        const res = await fetch(api + "/story", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            model,
            prompt:
              prompt +
              idea +
              "\nUse distinct events: introduction, surprise, decision, action, discovery, happy ending. Do not repeat any caption.",
          }),
        });
        const story = await res.json();
        if (!res.ok) {
          say(story.detail);
          return;
        }
        edit(JSON.stringify(story, null, 2));
        const lines = story.map((s: { text: string }) =>
          s.text.trim().toLowerCase(),
        );
        say(
          new Set(lines).size < lines.length
            ? "Review the draft — repeated captions detected. Edit or regenerate before applying."
            : "Review the draft below before applying.",
        );
      }
    } catch {
      say("No local model available. Paste JSON below or start Ollama.");
    } finally {
      wait(false);
    }
  }
  return (
    <>
      <input
        className="idea"
        placeholder="Story idea, e.g. two friends race to the shore"
        value={idea}
        maxLength={500}
        onChange={(e) => write(e.target.value)}
      />
      <div className="flex gap-3 my-3 items-center">
        <button
          className="outlineBtn"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(
                prompt + (idea || "[YOUR IDEA]"),
              );
              say("Prompt copied. Paste the reply below.");
            } catch {
              window.prompt("Copy prompt", prompt + idea);
            }
          }}
        >
          Copy prompt
        </button>
        {model && (
          <select
            style={{ width: 180 }}
            value={model}
            onChange={(e) => pick(e.target.value)}
          >
            {models.map((m) => (
              <option key={m}>{m}</option>
            ))}
          </select>
        )}
        <button className="outlineBtn" disabled={waiting} onClick={local}>
          {model ? "Generate" : "Use Ollama (optional)"}
        </button>
      </div>
      <p className="text-xs mb-3 text-violet-300">
        {note ||
          "Use the prompt with any LLM, then replace the JSON below with its response."}
      </p>
    </>
  );
}
