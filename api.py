import json
import os
import shutil
import subprocess
import tempfile
import urllib.request
from pathlib import Path
from typing import Annotated, Literal

import imageio_ffmpeg
from fastapi import FastAPI, Request, Response, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from speech import narrate

app = FastAPI()
ui_port = int(os.getenv("TOWN_UI_PORT", "3000"))
origins = [f"http://{host}:{ui_port}" for host in ("127.0.0.1", "localhost")]
app.add_middleware(CORSMiddleware, allow_origins=origins, allow_methods=['POST'], allow_headers=['*'], expose_headers=['X-Frames'])


Voice = Literal["af_heart","af_bella","am_michael","af_nicole","am_puck","af_sky","am_eric","af_sarah","am_echo","af_jessica","am_liam","af_kore","am_onyx"]

class Script(BaseModel):
    lines: list[Annotated[str, Field(max_length=180)]] = Field(min_length=1, max_length=480)
    minimums: list[Annotated[int, Field(ge=24, le=1440)]] | None = None
    voice: Voice = "af_heart"
    voices: list[Voice] | None = None


@app.post("/narrate")
def audio(script: Script, timed: bool = False):
    minimums = script.minimums or [48]*len(script.lines)
    if len(minimums) != len(script.lines):
        raise HTTPException(422, "One minimum per scene required")
    voices = script.voices if script.voices is not None else [script.voice]*len(script.lines)
    if len(voices) != len(script.lines):
        raise HTTPException(422, "One voice per scene required")
    wav, counts, cues = narrate(script.lines, voices, minimums)
    if timed:
        meta = json.dumps(cues).encode()
        return Response(len(meta).to_bytes(4,"little")+meta+wav, media_type="application/octet-stream", headers={"X-Frames":json.dumps(counts)})
    return Response(wav, media_type="audio/wav", headers={"X-Frames":json.dumps(counts)})


class Idea(BaseModel):
    prompt: str = Field(max_length=6500)
    model: str = Field(pattern=r"^[A-Za-z0-9_.:/-]{1,100}$")


def ollama(path, data=None):
    try:
        with urllib.request.urlopen("http://127.0.0.1:11434/api/" + path,
                                    json.dumps(data).encode() if data else None,
                                    timeout=180) as res:
            return json.load(res)
    except (OSError, ValueError) as exc:
        raise HTTPException(503, "Start Ollama with an installed local model or paste JSON.") from exc


@app.get("/models")
def models():
    return [m["name"] for m in ollama("tags")["models"] if "cloud" not in m["name"].lower() and m.get("size",0)>1000000 and not m.get("remote_host")]


@app.post("/story")
def story(idea: Idea):
    if idea.model not in models():
        raise HTTPException(400, "Choose an installed model.")
    shot = {"type":"object", "properties":{
        "name":{"type":"string"}, "text":{"type":"string","maxLength":180},
        "action":{"enum":["Walk","Run","Jump","Idle","Wave"]},
        "camera":{"enum":["Wide","Orbit","Tracking","Push in","Crane","Pull back"]},
        "transition":{"enum":["Dissolve","Fade","Cut"]},
        "carry":{"type":"array","items":{"enum":["Book","Apple","Gift","Ball"]},"maxItems":2},
        "replies":{"type":"array","maxItems":3,"items":{"type":"object","required":["speaker","text","expression"],"properties":{"speaker":{"type":"string"},"text":{"type":"string","maxLength":180},"expression":{"enum":["Happy","Worried","Surprised","Neutral","Sad","Angry"]}}}},
        "expression":{"enum":["Neutral","Happy","Sad","Surprised","Angry","Worried"]},
        "interaction":{"enum":["None","Hold","Pick up","Give","Toss","High five"]},
        "prop":{"enum":["Ball","Book","Gift","Apple","None"]},
        "speaker":{"type":"string","minLength":1,"maxLength":28},
        "guests":{"type":"array","items":{"type":"string","minLength":1,"maxLength":28},"maxItems":5},
        "location":{"enum":["Town","Park","Beach","Snow","Forest"]},
        **{k:{"type":"integer","minimum":-12,"maximum":12} for k in ["start","end"]},
        "zoom":{"enum":[0.85,1,1.1]}
    }}
    reply = shot["properties"]["replies"]["items"]
    reply["properties"].update(timing={"enum":["Pause","Interrupt","Overlap"]}, delay={"enum":[0.4,0.6,0.9]},interaction=shot["properties"]["interaction"],prop=shot["properties"]["prop"])
    reply["required"] += ["timing","delay","interaction","prop"]
    shot["required"] = list(shot["properties"])
    shot["properties"]["prop"]["enum"] += [f"{p}#{i}" for i in range(2,7) for p in ("Ball","Book","Gift","Apple")]
    parallel = {"type":"array","maxItems":5,"items":{
        "type":"object","required":["actor","action","interaction","prop"],
        "properties":{"actor":{"type":"string"},"action":shot["properties"]["action"],
                      "distance":{"enum":[-3,-2,-1,1,2,3]},"target":{"type":"string"},"interaction":shot["properties"]["interaction"],"prop":shot["properties"]["prop"]}}}
    for turn in (shot,reply):
        turn["properties"]["parallel"] = parallel
    schema = {"type":"array","items":shot,"minItems":1,"maxItems":16}
    request = {"model":idea.model, "stream":False,
        "prompt":idea.prompt, "format":schema, "think":False,
        "options":{"num_ctx":6144, "num_predict":4000}}
    result = ollama("generate", request)
    if result.get("done_reason") == "length":
        schema["maxItems"] = 3
        request["prompt"] += "\nFit the complete story in three concise scenes."
        result = ollama("generate", request)
    try:
        scenes = json.loads(result["response"])
        for scene in scenes:
            scene["text"]=scene["text"][:180]
            scene["speaker"]=scene["speaker"].replace(","," ").strip()[:28] or "Alex"
            scene["guests"]=[g.replace(","," ").strip()[:28] for g in scene["guests"] if g.replace(","," ").strip()][:5]
            for reply in scene.get("replies",[]):
                reply["text"]=reply["text"][:180]
                reply["speaker"]=reply["speaker"].strip()
            for key in ("start","end"):
                scene[key]=min(25,max(-25,scene[key]))
            scene["carry"]=list(dict.fromkeys(scene.get("carry",[])))
            scene["guests"] = list(dict.fromkeys(g for g in scene["guests"] if g != scene["speaker"]))
            for turn in scene.get("replies", []):
                if turn["speaker"] not in [scene["speaker"], *scene["guests"]]:
                    if len(scene["guests"])<5 and 0<len(turn["speaker"])<=28 and "," not in turn["speaker"]:
                        scene["guests"].append(turn["speaker"])
                    else:
                        turn["speaker"]=scene["guests"][0] if scene["guests"] else scene["speaker"]
            mode = scene["interaction"]
            if mode in ("Give","Toss","High five") and not scene["guests"]:
                mode = scene["interaction"] = "None"
            if mode in ("Give","Toss","High five","Pick up"):
                scene.update(action="Idle",end=scene["start"])
            if mode in ("None","High five"):
                scene.pop("prop",None)
            elif scene["prop"] == "None":
                scene["prop"] = "Ball"
            for r in scene.get("replies",[]):
                mode = r.get("interaction","None")
                others=[n for n in [scene["speaker"],*scene["guests"]] if n!=r["speaker"]]
                if mode in ("Give","High five","Toss"):
                    if not others:
                        r["interaction"]="None"
                        continue
                    r["target"]=others[0]
                if mode not in ("Hold","None"):
                    scene.update(action="Idle",end=scene["start"])
                if mode not in ("None","High five") and r.get("prop","None")=="None":
                    r["prop"]="Ball"
            for turn in [scene,*scene.get("replies",[])]:
                if "parallel" not in turn:
                    continue
                free = [n for n in [scene["speaker"],*scene["guests"]] if n != turn["speaker"]]
                if turn.get("interaction") in ("Give","Toss","High five"):
                    free = free[1:]
                used = {turn.get("prop"),"None"}
                tasks = []
                for task in turn["parallel"]:
                    if task["actor"] not in free:
                        continue
                    free.remove(task["actor"])
                    if task["interaction"] in ("Give","Toss","High five") and free:
                        task["target"]=task.get("target") if task.get("target") in free else free[0]
                        free.remove(task["target"])
                        task["action"]="Idle"
                    else:
                        task.pop("target",None)
                        if task["interaction"] in ("Give","Toss","High five"):
                            continue
                    if task["interaction"]=="High five":
                        task.pop("prop",None)
                    elif task["interaction"] == "None" or task["prop"] in used:
                        task.pop("target",None)
                        task["interaction"] = "None"
                        task.pop("prop",None)
                    else:
                        used.add(task["prop"])
                        if task["interaction"] == "Pick up":
                            task["action"] = "Idle"
                    tasks.append(task)
                turn["parallel"] = tasks
        return scenes
    except (ValueError, KeyError) as exc:
        raise HTTPException(422, "Incomplete story. Try another model.") from exc


@app.post('/export')
def export(request: Request, frames: UploadFile, audio: UploadFile | None = None):
    if request.headers.get('origin') not in origins:
        raise HTTPException(403)
    if frames.size > 3_000_000_000 or (audio and audio.size > 240_000_000):
        raise HTTPException(413)
    with tempfile.TemporaryDirectory() as folder:
        src = Path(folder)/'frames.mjpg'
        dst = Path(folder)/'town.mp4'
        with src.open('wb') as out:
            shutil.copyfileobj(frames.file, out)
        sound = ['-an']
        if audio:
            wav = Path(folder)/'speech.wav'
            wav.write_bytes(audio.file.read())
            sound = ['-f','wav','-i',str(wav),'-c:a','aac','-b:a','96k']
        subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(),'-loglevel','error','-f','mjpeg','-framerate','24','-i',str(src),*sound,'-c:v','libx264','-preset','veryfast','-pix_fmt','yuv420p','-movflags','+faststart',str(dst)],check=True,timeout=1800)
        return Response(dst.read_bytes(),media_type='video/mp4')
