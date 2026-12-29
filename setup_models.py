"""One-time download for offline narration."""
from pathlib import Path
import urllib.request

root = Path(__file__).parent / "models"
root.mkdir(exist_ok=True)
base = "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/"
for name, size in [("kokoro-v1.0.onnx", 325532387), ("voices-v1.0.bin", 28214398)]:
    target = root / name
    if target.exists() and target.stat().st_size == size:
        continue
    print("Downloading", name, flush=True)
    partial = root / (name + ".partial")
    urllib.request.urlretrieve(base + name, partial)
    if partial.stat().st_size != size:
        raise RuntimeError(f"Incomplete download of {name}")
    partial.replace(target)
