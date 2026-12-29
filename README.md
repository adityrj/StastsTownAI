# TownAI Studio

Local 9:16 animation editor for Chrome with WebGL 2. Initial installation needs network access. Preview, narration and rendering use local files and loopback services. No API keys. Use Node 22+ and Python 3.12.

## Restart on this Mac

Run these from the project root in separate terminals.

    .speech/bin/python -m uvicorn api:app --host 127.0.0.1 --port 8001
    NEXT_TELEMETRY_DISABLED=1 npm run dev

Open http://127.0.0.1:3000. For an optimized build use npm run build and npm start in place of npm run dev. The original Phase 1 server on 8000 is no longer needed.

Optional local story writer, in another terminal on this Mac:

    OLLAMA_NO_CLOUD=1 OLLAMA_MODELS="$PWD/.ollama-local/models" .ollama-local/ollama serve

## New installation

    npm ci
    python3.12 -m venv .speech
    .speech/bin/python -m pip install -r requirements.txt
    .speech/bin/python setup_models.py

On Windows create the environment with py -3.12 -m venv .speech and use .speech\Scripts\python.exe instead of .speech/bin/python. Run npm run dev without the environment assignment. The Python wheels provide FFmpeg and eSpeak. Models are stored in models/ and excluded from Git. To use an independent Ollama installation, run its local service on port 11434 and pull a model once, for example ollama pull qwen2.5:0.5b. Use a larger instruction model for stronger writing.

## Story workflow

1. Open Story JSON and enter an idea. Copy prompt includes that idea and a sample scene. The same format is in story-prompt.txt. TownAI does not send ideas to external services.
2. Paste the prompt into your preferred LLM. Replace all the JSON in TownAI with the response. Markdown JSON fences are accepted. Alternatively, choose Use Ollama, select a local model and Generate.
3. Review and apply. Save a copy of existing JSON before replacing it. Browser storage holds one current project. Reset restores the selected sample scene.
4. Select Heart, Bella or Michael. Play generates a 24 kHz narration track. Silent skips synthesis. Shorten captions if prompted. Blank text leaves one scene silent. Scrubbing pauses playback. Press play to resume at the selected time.
5. Export MP4 renders all 720 frames. Keep the tab open until the download finishes.

## Engine

- app/story.json contains exactly six five-second shots. Each text field is both caption and speech. Aim for 6–10 English words. Captions show at most three lines.
- start and end move Leo along the road. dog and to move the puppy. Positions range from -25 to 25. Mia stands near 8.
- focus follows Leo, Pup, Both or Mia. action selects Walk, Run, Wave, Idle or Jump. Camera presets are Tracking, Push in, Orbit and Wide. Zoom ranges from 0.7 to 1.5.
- app/town.ts evaluates poses and framing at absolute times. app/page.tsx uses audio time for playback and sends the preview WAV alongside a 24 fps JPEG sequence to api.py. FFmpeg encodes H.264 at 540×960 with optional mono AAC.
- speech.py caches up to 72 lines in memory, adds a 100 ms lead-in per scene, pads silence and uses pitch-preserving tempo adjustment for lines over 4.65 seconds. Lines longer than 6.2 seconds require revision.

## Checks

Run npm run build and npx tsc --noEmit. With both servers running, node editing.mjs tests import and persistence. node test.mjs replaces studio.png and Lost Puppy.mp4 with sample outputs. Run .speech/bin/python verify_audio.py after export to compare each scene against the preview waveform and test the additional voices.
# StastsTownAI
