# StastsTownAi Studio

Local 9:16 animation editor for Chrome with WebGL 2. Initial installation needs network access. Preview, narration and rendering use local files and loopback services. No API keys. Use Node 22+ and Python 3.12.

![StastsTownAi studio](studio.png)

[Watch the narrated example](Lucky%20Catch.mp4) · [Story prompt](story-prompt.txt)

## Run after installation

Run these from the project root in separate terminals.

    .speech/bin/python -m uvicorn api:app --host 127.0.0.1 --port 8001
    NEXT_TELEMETRY_DISABLED=1 npm run dev

Open http://127.0.0.1:3000. If that port is busy, set TOWN_UI_PORT=3001 for FastAPI and run npm run dev -- --port 3001 for the dashboard. For an optimized build use npm run build and npm start in place of npm run dev.

Optional local story writer in another terminal if using the project-local Mac runtime (excluded from Git):

    OLLAMA_NO_CLOUD=1 OLLAMA_MODELS="$PWD/.ollama-local/models" .ollama-local/ollama serve

## New installation

    npm ci
    python3.12 -m venv .speech
    .speech/bin/python -m pip install -r requirements.txt
    .speech/bin/python setup_models.py

On Windows create the environment with py -3.12 -m venv .speech and use .speech\Scripts\python.exe instead of .speech/bin/python. Run npm run dev without the environment assignment. The Python wheels provide FFmpeg and eSpeak. Models are stored in models/ and excluded from Git. To use an independent Ollama installation, run its local service on port 11434 and pull a model once, for example ollama pull qwen2.5:0.5b. Use a larger instruction model for stronger writing.

## Story workflow

1. Open Story JSON and enter an idea. Copy prompt includes that idea and a sample scene. The same format is in story-prompt.txt. StastsTownAi does not send ideas to external services.
2. Paste the prompt into your preferred LLM. Replace all the JSON in StastsTownAi with the response. Markdown JSON fences are accepted. Alternatively, choose Use Ollama, select a local model and Generate.
3. Review and apply. Save a copy of existing JSON before replacing it. Browser storage holds one current project. Reset restores the selected sample scene.
4. Select Cast voices. The app automatically generates a 24 kHz speech track. Silent skips synthesis. Narration is measured automatically after edits. Blank text leaves one scene silent. Scrubbing pauses playback. Press play to resume at the selected time.
5. Export MP4 renders the current timeline at 24 fps. Keep the tab open until the download finishes.

## Cast and locations

Open **Story JSON → Load example → Apply story** to try Lucky Catch. Applying replaces the current project. Copy your existing JSON first if you want to keep it.

- Enter the speaker's name in Scene settings. Press Enter or click away to commit. This changes the current scene. Names are case sensitive. A recurring name produces the same blocky human, with appearance derived from the name.
- Choose a voice for the speaker. Changing a voice updates all lines spoken by that character. Up to 12 speakers receive distinct English Kokoro voices automatically. In JSON, omit voice for automatic casting or use one consistent, unique ID per speaker from [the prompt](story-prompt.txt).
- Guests are zero to five additional visible characters. Separate their names with commas in the editor or use a JSON array. They accompany the lead. Use Add reply below the opening caption for up to seven more turns per scene. Each turn selects a visible character, expression, text and gesture (Auto, Nod or Shake). Voices follow the character. Each reply can trigger a separate interaction during the same camera shot. Choose a different visible character as partner. Use Meanwhile to animate other characters. On the opener or any reply, use optional parallel for simultaneous actions by other visible actors. Assign each free actor once, excluding the current speaker and their Give, Toss or High five partner. Each entry needs actor and action (Idle, Wave, Jump, Walk or Run). Add interaction Hold or Pick up with a distinct prop per actor, or omit both fields. Pick up requires Idle. Actions run for the line and objects stay with their owners. For independent travel, set a parallel Walk or Run with optional distance from -4 to 4 (negative moves away from camera). Characters approach partners and grounded props automatically before contact. Allow time for this in the dialogue. Use Tracking for a moving group. For concurrent pairs use Idle with Give, Toss or High five and a target. Each person can participate once per turn. Up to six characters and three pairs. Use Ball, Ball#2 through Ball#6 for distinct copies, likewise Gift, Apple and Book. Keep IDs across scenes. Listeners turn, nod and react to the current speaker.
- Choose Town, Park, Forest, Snow or Beach. Sets are generated locally and reused between scenes. The editor does not create arbitrary scenery or custom objects from text.
- [Phase 3 JSON](app/legacy.json) still renders the previous town cast and uses the narrator selector. Customize cast switches a legacy scene to a named speaker.

## Dialogue timing

Select a reply and choose Pause, Overlap or Interrupt. The optional delay is in seconds (0–5). Pause waits after the last line. Auto allows about 0.58 seconds after questions or ellipses and otherwise uses 0.32 seconds for short replies (up to three words), 0.38 after exclamations or 0.45 by default. Overlap and Interrupt start early relative to the preceding padded clip, defaulting to 0.65 seconds before the estimated speech end. Overlap preserves other voices. Interrupt fades out earlier voices. A speaker cannot talk over their own previous line. Timing is rounded to 24 fps and very early entries are clamped.

Each voice uses its own phoneme and energy track. The newest line appears below the scene, with overlapping captions above. The sample demonstrates a cut-in, a pause, overlapping speech and a book transfer during a reply.

## Expressions, objects and partners

Choose a scene and scroll through Scene settings. The same fields work in imported JSON. The renderer reads explicit instructions, so mentioning a prop in dialogue alone does not add it.

- Set expression to Neutral, Happy, Sad, Worried, Surprised or Angry. The first narration creates a separate timing-enabled ONNX copy under models/ (about 326 MB). Kokoro token durations drive six mouth shapes at 24 fps, modulated by audio energy. These are predicted phoneme times, not a forced alignment of recorded speech. Silent exports skip speech motion.
- Choose Hold or Pick up for a single character. Give, Toss and High five require a guest. The target field picks the partner by name and defaults to the first guest. The other guest can watch.
- The prop field accepts Ball, Apple, Book or Gift. Use it with Hold, Pick up, Give or Toss. Ownership persists between scenes, even offscreen. Give and Toss transfer ownership to the partner. Select multiple objects under Start carrying or supply a carry array for the opening speaker. Each prop type has six instances. The original name identifies the first, with #2 to #6 identifying additional copies. The first two items use available hands, with extras stowed at the waist. Use release to remove a prop by name.
- Pick up and partner interactions set action to Idle and end to start in the editor. Use those same values in imported JSON. Choosing another action clears a conflicting interaction. Hold works during movement.
- Earlier scripts without these fields still work. The sample prompt and the Ollama schema include the new controls.

## Continuity and transitions

Named speakers resume at their last position in the same location. The new movement is end minus start, bounded to the path from -25 to 25. Guests travel with the group. Two-person shots preserve left and right order where possible. Blocking adapts when the cast changes. Set reset to true to forget positions and ownership before a scene.

Choose the incoming transition in Scene settings. Dissolve blends through the previous scene’s last 340 ms. Fade dips to black and Cut switches immediately. These preserve the speech schedule and total duration.

## Timing and animation

- Paste 1–60 scenes or use Add and Remove scene. The local Ollama generator supports 1–16 scenes per draft. Review its output as smaller models may describe actions or props the town does not have.
- The sample in app/story.json has six scenes. Each text field is both caption and speech, up to 180 characters. Long captions page through three lines at a time.
- The opening line gets a minimum based on movement and a two-second floor. The optional duration field overrides this opening minimum in seconds (1–60). Each reply starts with a one-second minimum source clip. The mixer schedules the clips together, so overlaps and interruptions can shorten the scene. Silent mode estimates reading time from word count.
- Timeline estimates are marked with ~ until Kokoro finishes. Each 24 fps frame is exactly 1,000 audio samples at 24 kHz. Preview follows the audio clock. Export uses the same WAV and frame schedule.
- For named characters, start and end move the opening speaker along the path. Use Meanwhile and select Walk or Run to give another character independent travel. Negative travel moves away from the camera. Each actor keeps their ending depth across cuts at the same location. Reset continuity clears saved positions. Partners wait for each other before contact. The planner reserves lanes for the cast and routes passing characters behind one another. Short dialogue can compress the approach, so give complicated crossings longer turns. Positions range from -25 to 25.
- The camera follows the cast. For groups of three to six, it samples eight frames ahead and behind the playhead to anticipate changes in spacing. The lens stays fixed throughout each shot. The action field selects Walk, Run, Wave, Idle or Jump. Camera presets are Tracking, Push in, Pull back, Orbit, Crane and Wide. Zoom ranges from 0.7 to 1.5.
- The browser collects compressed JPEG frames before upload. Long exports can use substantial memory and temporary disk space. The local encoder accepts up to 3 GB of frames and 240 MB of audio. Output is 540×960 H.264 with optional mono AAC.
- The editor uses local storage for one project. Reset restores the corresponding sample scene, cycling after scene six.

## Checks

Run npm run build and npx tsc --noEmit. With both servers running and Chrome installed:

    node editing.mjs
    node cast.mjs
    node dialogue.mjs
    node mixing.mjs
    node continuity.mjs
    node performance.mjs
    node movement.mjs
    node framing.mjs
    node pairs.mjs
    node interactions.mjs
    node test.mjs
    .speech/bin/python verify_audio.py
    node dynamic.mjs
    node generate.mjs

The sample test replaces studio.png and Lucky Catch.mp4. The audio test checks frame counts and waveform alignment. The dynamic test exports one and nine scenes to a temporary folder. Pass a video path and its matching JSON path to verify_audio.py to check those exports. The generation test requires a running Ollama model and copies the example prompt to the clipboard.
