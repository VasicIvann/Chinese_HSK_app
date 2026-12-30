"""Icons of the app, drawn from one character (Noto Sans CJK SC Bold), and the icons of the site made from it.

    pip install fonttools pillow
    python android/tools/icons.py

Writes the vector drawables of android/app/src/main/res and a few PNG files of frontend/public.
"""

from __future__ import annotations

from pathlib import Path

from fontTools.misc.transform import Transform
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTCollection
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[2]
RES = ROOT / "android/app/src/main/res"
PUBLIC = ROOT / "frontend/public"
IOS = ROOT / "ios/App/Assets.xcassets"
FONT = "/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc"
SC = 2  # Simplified Chinese, in the collection
RED, CREAM = "#C8362F", "#FBF8F3"

_font = TTCollection(FONT).fonts[SC]
_glyphs, _cmap = _font.getGlyphSet(), _font.getBestCmap()


def path(char: str, size: float, center: float) -> str:
    """The character, `size` high or wide, centred on (center, center)."""
    glyph = _glyphs[_cmap[ord(char)]]
    bounds = BoundsPen(_glyphs)
    glyph.draw(bounds)
    x0, y0, x1, y1 = bounds.bounds
    k = size / max(x1 - x0, y1 - y0)
    pen = SVGPathPen(_glyphs, ntos=lambda v: f"{v:.2f}".rstrip("0").rstrip("."))
    glyph.draw(TransformPen(pen, Transform(k, 0, 0, -k, center - k * (x0 + x1) / 2, center + k * (y0 + y1) / 2)))
    return pen.getCommands()


def vector(name: str, size: int, *shapes: str, view: int | None = None) -> None:
    view = view or size
    body = "\n".join(f"    <path\n        {shape} />" for shape in shapes)
    (RES / "drawable").mkdir(exist_ok=True)
    (RES / f"drawable/{name}.xml").write_text(
        f"""<?xml version="1.0" encoding="utf-8"?>
<!-- Written by android/tools/icons.py. -->
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="{size}dp"
    android:height="{size}dp"
    android:viewportWidth="{view}"
    android:viewportHeight="{view}">
{body}
</vector>
"""
    )


def fill(data: str, color: str) -> str:
    return f'android:fillColor="{color}"\n        android:pathData="{data}"'


def line(data: str, color: str, width: float, cap: str = "round") -> str:
    return (
        f'android:pathData="{data}"\n        android:strokeWidth="{width}"\n        android:strokeColor="{color}"\n'
        f'        android:strokeLineCap="{cap}"\n        android:strokeLineJoin="round"'
    )


def dashes(x0: float, y0: float, x1: float, y1: float, step: float = 4) -> str:
    length = ((x1 - x0) ** 2 + (y1 - y0) ** 2) ** 0.5
    n = int(length // step)
    ux, uy = (x1 - x0) / length, (y1 - y0) / length
    return "".join(
        f"M{x0 + ux * i * step:.1f},{y0 + uy * i * step:.1f}L{x0 + ux * (i + 0.5) * step:.1f},{y0 + uy * (i + 0.5) * step:.1f}" for i in range(n)
    )


def draw_png(size: int, char: str, scale: float, ink: str, paper: str | None, radius: float = 0) -> Image.Image:
    big = size * 4
    image = Image.new("RGBA", (big, big), (0, 0, 0, 0))
    draw = ImageDraw.Draw(image)
    if paper:
        draw.rounded_rectangle((0, 0, big - 1, big - 1), radius * big, fill=paper)
    font = ImageFont.truetype(FONT, int(big * scale), index=SC)
    draw.text((big / 2, big / 2), char, font=font, fill=ink, anchor="mm")
    # "mm" centres the line, not the drawing: moved by what is left.
    box = Image.new("L", (big, big))
    ImageDraw.Draw(box).text((big / 2, big / 2), char, font=font, fill=255, anchor="mm")
    x0, y0, x1, y1 = box.getbbox()
    shift = (int(big / 2 - (x0 + x1) / 2), int(big / 2 - (y0 + y1) / 2))
    if any(shift):
        image = Image.new("RGBA", (big, big), (0, 0, 0, 0))
        draw = ImageDraw.Draw(image)
        if paper:
            draw.rounded_rectangle((0, 0, big - 1, big - 1), radius * big, fill=paper)
        draw.text((big / 2 + shift[0], big / 2 + shift[1]), char, font=font, fill=ink, anchor="mm")
    return image.resize((size, size), Image.LANCZOS)


def ios() -> None:
    """iPhone and iPad: the same icon, as a full square (iOS rounds it), in its three styles."""

    def square(ink: str, paper: str | None, grid: str | None) -> Image.Image:
        size = 1024
        image = Image.new("RGBA", (size, size), paper or (0, 0, 0, 0))
        if grid:
            layer = Image.new("RGBA", image.size, (0, 0, 0, 0))
            draw = ImageDraw.Draw(layer)
            for at in range(24, size, 46):
                draw.rounded_rectangle((at, size / 2 - 5, at + 24, size / 2 + 5), 5, fill=grid)
                draw.rounded_rectangle((size / 2 - 5, at, size / 2 + 5, at + 24), 5, fill=grid)
            image = Image.alpha_composite(image, layer)
        glyph = draw_png(size, "学", 0.62, ink, None)
        return Image.alpha_composite(image, glyph)

    icon = IOS / "AppIcon.appiconset"
    square(CREAM, RED, "#FFF3E033").convert("RGB").save(icon / "light.png", optimize=True)
    square("#E8584F", None, None).save(icon / "dark.png", optimize=True)
    square("#FFFFFF", "#000000", None).convert("L").save(icon / "tinted.png", optimize=True)
    draw_png(420, "学", 0.92, CREAM, None).save(IOS / "LaunchLogo.imageset/logo@3x.png", optimize=True)


def main() -> None:
    # Launcher icon: 108 × 108, of which the phone shows about the 72 in the middle, in its own shape.
    vector("ic_launcher_foreground", 108, fill(path("学", 44, 54), CREAM))
    vector("ic_launcher_monochrome", 108, fill(path("学", 44, 54), "#FF000000"))
    grid = dashes(54, 2, 54, 106) + dashes(2, 54, 106, 54)
    vector("ic_launcher_background", 108, fill("M0,0h108v108h-108z", RED), line(grid, "#33FFF3E0", 0.9))
    (RES / "mipmap-anydpi-v26").mkdir(exist_ok=True)
    (RES / "mipmap-anydpi-v26/ic_launcher.xml").write_text(
        """<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@drawable/ic_launcher_background" />
    <foreground android:drawable="@drawable/ic_launcher_foreground" />
    <monochrome android:drawable="@drawable/ic_launcher_monochrome" />
</adaptive-icon>
"""
    )
    # Android 7: no adaptive icons yet.
    (RES / "mipmap-xxxhdpi").mkdir(exist_ok=True)
    draw_png(192, "学", 0.6, CREAM, RED, 0.22).save(RES / "mipmap-xxxhdpi/ic_launcher.png", optimize=True)

    vector("splash", 200, fill(path("学", 128, 100), CREAM))
    vector("ic_notification", 24, fill(path("学", 20, 12), "#FFFFFFFF"))
    for name, char in (("shortcut_words", "词"), ("shortcut_speaking", "说"), ("shortcut_writing", "写"), ("shortcut_chests", "宝")):
        vector(name, 48, fill("M24,2a22,22 0 1,0 0.01,0z", CREAM), fill(path(char, 24, 24), RED))
    vector("ic_next", 24, line("M5,12h14M13,6l6,6l-6,6", "@color/widget_soft", 2))

    preview = Image.new("RGBA", (440, 440), (0, 0, 0, 0))
    draw = ImageDraw.Draw(preview)
    draw.rounded_rectangle((0, 0, 439, 439), 76, fill=CREAM)
    small = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 46)
    draw.text((220, 170), "加油", font=ImageFont.truetype(FONT, 168, index=SC), fill="#1D1A18", anchor="mm")
    draw.text((220, 335), "jiāyóu", font=small, fill="#B72C20", anchor="mm")
    (RES / "drawable-nodpi").mkdir(exist_ok=True)
    preview.save(RES / "drawable-nodpi/widget_preview.png", optimize=True)

    ios()

    # Site: an icon the phone may crop, and the white shape of the notifications.
    draw_png(512, "学", 0.5, CREAM, RED).convert("RGB").save(PUBLIC / "icon-maskable-512.png", optimize=True)
    draw_png(96, "学", 0.92, "#FFFFFF", None).save(PUBLIC / "badge.png", optimize=True)


if __name__ == "__main__":
    main()
