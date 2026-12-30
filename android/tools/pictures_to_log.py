"""Prints small copies of the emulator's pictures as text, readable from the log of the build:

    python android/tools/pictures_to_log.py <folder>                  (in the workflow)
    gh api repos/<repo>/actions/jobs/<id>/logs | python android/tools/pictures_to_log.py --read <folder>
"""

import base64
import io
import re
import sys
from pathlib import Path

MARK = "@@picture"


def write(folder: Path) -> None:
    from PIL import Image

    for path in sorted(folder.rglob("*.png")):
        image = Image.open(path).convert("RGB")
        image.thumbnail((400, 900))
        data = io.BytesIO()
        image.save(data, "JPEG", quality=62)
        text = base64.b64encode(data.getvalue()).decode()
        for i in range(0, len(text), 3000):
            print(MARK, path.stem, text[i : i + 3000])


def read(folder: Path) -> None:
    folder.mkdir(parents=True, exist_ok=True)
    pictures: dict[str, str] = {}
    for name, data in re.findall(MARK + r" (\S+) (\S+)", sys.stdin.read()):
        pictures[name] = pictures.get(name, "") + data
    for name, data in pictures.items():
        (folder / f"{name}.jpg").write_bytes(base64.b64decode(data))
    print(len(pictures), "pictures")


if __name__ == "__main__":
    read(Path(sys.argv[2])) if sys.argv[1] == "--read" else write(Path(sys.argv[1]))
