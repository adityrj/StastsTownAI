"""Run after node test.mjs with the Phase 8 API running."""
import io, math, sys
import json
import subprocess
import urllib.request
import wave
from pathlib import Path

import imageio_ffmpeg
import numpy as np


def request(lines, voice, minimums=None):
    data = json.dumps(dict(lines=lines, voice=voice, minimums=minimums)).encode()
    req = urllib.request.Request("http://127.0.0.1:8001/narrate", data,
                                 {"Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=120) as response:
        counts = np.array(json.loads(response.headers["X-Frames"]))
        with wave.open(io.BytesIO(response.read())) as wav:
            assert wav.getframerate() == 24000 and wav.getnframes() == counts.sum()*1000
            return np.split(np.frombuffer(wav.readframes(wav.getnframes()), "<i2").astype(float), np.cumsum(counts[:-1])*1000)


def verify(src="Lucky Catch.mp4", script="app/story.json"):
    story = json.loads(Path(script).read_text())
    minimums = [math.ceil(24*s.get("duration",max(2, abs(s["end"]-s["start"])/(4 if s["action"]=="Run" else 2),abs(s.get("dog",0)-s.get("to",0))/4))) for s in story]
    minimums = [v for s,m in zip(story,minimums) for v in [m]+[24]*len(s.get("replies",[]))]
    groups=story
    story = [line for s in story for line in [s,*s.get("replies",[])]]
    # Independent single-voice renders catch accidental narrator fallback.
    expected = [request([s["text"]], s.get("voice","af_heart"), [m])[0] for s,m in zip(story,minimums)]
    clips=iter(expected)
    expected=[]
    for group in groups:
        parts=[]
        for line in [group,*group.get("replies",[])]:
            pcm=next(clips)
            start=0
            if parts:
                prev=parts[-1]
                mode=line.get("timing","Pause")
                gap=line.get("delay",(.58 if prev[3]["text"].endswith(("?","…")) else .32 if len(line["text"].split())<=3 else .38 if prev[3]["text"].endswith("!") else .45) if mode=="Pause" else .65)
                start=max(v[1] for v in parts)+max(-8,math.floor((gap-.45)*24+.5)) if mode=="Pause" else max(prev[0]+6,prev[1]-11-math.floor(gap*24+.5))
                for v in parts:
                    if v[1]>start and (mode=="Interrupt" or v[3].get("speaker")==line.get("speaker")):
                        v[1]=min(start+3,v[1])
                        v[2]=v[2][:(v[1]-v[0])*1000].copy()
                        v[2][-1200:]*=np.arange(1200,0,-1)/1200
            parts.append([start,start+len(pcm)//1000,pcm,line])
        mix=np.zeros(max(v[1] for v in parts)*1000)
        for a,b,pcm,_ in parts:
            mix[a*1000:b*1000]+=pcm
        expected.append(mix)
    ffmpeg = imageio_ffmpeg.get_ffmpeg_exe()
    samples=sum(map(len, expected))
    frames=imageio_ffmpeg.count_frames_and_secs(src)[0]
    assert frames*1000==samples
    print(src,frames,frames/24)
    output = subprocess.check_output([
        ffmpeg, "-v", "error", "-i", src, "-map", "0:a:0",
        "-ar", "24000", "-ac", "1", "-f", "s16le", "-"
    ])
    assert samples <= len(output)//2 <= samples+1024
    actual = np.split(np.frombuffer(output, "<i2", count=samples).astype(float),np.cumsum(list(map(len,expected)))[:-1])
    for i, (preview, export) in enumerate(zip(expected, actual)):
        if not preview.any():
            assert np.max(abs(export))<10
            continue
        similarity = np.corrcoef(preview, export)[0, 1]
        assert similarity > .95, (i, similarity)
        assert np.max(abs(preview[:2400])) == 0
        assert np.max(abs(preview[-1200:])) == 0
        print(f"Scene {i+1}: waveform correlation {similarity:.4f}")
    for voice in ["af_bella", "am_michael"]:
        data = request(["", "Leo waved hello.", "", "", "", ""], voice)
        assert np.max(abs(data[1])) > 100 and sum(map(np.count_nonzero,data)) == np.count_nonzero(data[1])
        print(voice, "passed")


if __name__ == "__main__":
    verify(*sys.argv[1:])
