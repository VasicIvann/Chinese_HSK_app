"""Pictures of the store pages, from screens of the site.

    python android/tools/store.py <folder of the screens> [path of Chromium]     fr-quiz2.png, en-quiz2.png, …

Google Play: android/store/<language>/1.jpg … (1080 × 1920), feature.jpg (1024 × 500), android/store/icon-512.png.
App Store: ios/store/<language>/iphone-1.jpg … (1320 × 2868) and ipad-1.jpg … (2064 × 2752), from fr-ipad-quiz2.png, …
"""

from __future__ import annotations

import base64
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "android/store"
ART = ROOT / "frontend/public/card-art"

# screen, background, text colour, small pictures around the phone, titles
PAGES = [
    ("quiz2", "#b72c20", "#fff6e8", ("nature-mountain", "zodiac-tiger"), {"fr": "Chaque mot revient<br>au bon moment", "en": "Every word comes back<br>at the right time"}),
    ("speaking", "#1d3f86", "#eef4ff", ("arts-opera", "idioms-jiayou"), {"fr": "Parle : tes tons<br>se dessinent", "en": "Speak, and see<br>your tones"}),
    ("writing", "#1c6b52", "#effaf1", ("arts-brush", "nature-bamboo"), {"fr": "Écris à la main,<br>trait par trait", "en": "Write by hand,<br>stroke by stroke"}),
    ("exam", "#f0dcb4", "#2a1c14", ("zodiac-rat", "food-tea"), {"fr": "Les épreuves du HSK 3.0,<br>de A à Z", "en": "The HSK 3.0 exam,<br>part by part"}),
    ("cards", "#2c0f3a", "#ffe3a8", ("zodiac-dragon", "myths-phoenix"), {"fr": "Ouvre des coffres,<br>collectionne 174 cartes", "en": "Open chests,<br>collect 174 cards"}),
]
WIDGET = {
    "fr": ("Un mot par jour,<br>sur ton écran d’accueil", [("雪", "xuě", "neige"), ("加油", "jiāyóu", "courage"), ("朋友", "péngyou", "ami")]),
    "en": ("A word a day,<br>on your home screen", [("雪", "xuě", "snow"), ("加油", "jiāyóu", "keep going"), ("朋友", "péngyou", "friend")]),
}
FEATURE = {"fr": "Le chinois, un caractère après l’autre", "en": "Chinese, one character at a time"}

CSS = """
*{box-sizing:border-box;margin:0}
body{font-family:Inter,"Noto Sans CJK SC",sans-serif;-webkit-font-smoothing:antialiased}
.page{position:relative;width:1080px;height:1920px;overflow:hidden}
h1{position:absolute;left:0;right:0;top:96px;text-align:center;font-size:82px;line-height:1.12;font-weight:800;letter-spacing:-.03em;word-spacing:.08em}
.phone{position:absolute;left:150px;top:360px;width:780px;height:1500px;border-radius:84px;background:#120d0b;padding:20px;box-shadow:0 50px 110px rgb(0 0 0/.38)}
.phone{height:1640px}
.phone img{width:740px;border-radius:66px;display:block;background:#fbf8f3}
.art{position:absolute;width:250px;border-radius:26px;box-shadow:0 24px 50px rgb(0 0 0/.35)}
.grid{position:absolute;inset:0;opacity:.13}
.widget{position:absolute;border-radius:72px;background:#fbf8f3;color:#1d1a18;display:flex;flex-direction:column;align-items:center;justify-content:center;box-shadow:0 40px 90px rgb(0 0 0/.3)}
.widget b{font-weight:700;line-height:1.1}.widget i{font-style:normal;font-weight:700;color:#b72c20}.widget span{color:#6d645c}
"""
GRID = (
    '<svg class="grid" width="100%" height="100%"><defs><pattern id="g" width="270" height="270" patternUnits="userSpaceOnUse">'
    '<path d="M0 0H270V270M135 0V270M0 135H270M0 0L270 270M270 0L0 270" fill="none" stroke="currentColor" stroke-width="2.5" stroke-dasharray="14 12"/>'
    '</pattern></defs><rect width="100%" height="100%" fill="url(#g)"/></svg>'
)


def data(path: Path) -> str:
    kind = "webp" if path.suffix == ".webp" else "png"
    return f"data:image/{kind};base64,{base64.b64encode(path.read_bytes()).decode()}"


def art(name: str, style: str) -> str:
    return f'<img class="art" style="{style}" src="{data(ART / f"{name}.webp")}">'


def main(screens: Path) -> None:
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=sys.argv[2] if len(sys.argv) > 2 else None)
        page = browser.new_page(viewport={"width": 1080, "height": 1920})

        def shoot(html: str, path: Path, width: int, height: int) -> None:
            path.parent.mkdir(parents=True, exist_ok=True)
            page.set_viewport_size({"width": width, "height": height})
            page.set_content(f"<style>{CSS}</style>{html}")
            page.wait_for_timeout(250)
            page.screenshot(path=path, type="jpeg", quality=92)

        for language in ("fr", "en"):
            for i, (screen, color, ink, (left, right), titles) in enumerate(PAGES, 1):
                shoot(
                    f'<div class="page" style="background:{color};color:{ink}">{GRID}<h1>{titles[language]}</h1>'
                    + art(left, "left:-42px;top:560px;rotate:-9deg")
                    + art(right, "right:-42px;top:1330px;rotate:8deg")
                    + f'<div class="phone"><img src="{data(screens / f"{language}-{screen}.png")}"></div></div>',
                    OUT / language / f"{i}.jpg",
                    1080,
                    1920,
                )
                # App Store: the same page, stretched to the shape of the device.
                shoot(
                    f'<div class="page" style="background:{color};color:{ink};width:1320px;height:2868px">{GRID}'
                    f'<h1 style="top:150px;font-size:104px">{titles[language]}</h1>'
                    + art(left, "left:-50px;top:900px;width:320px;rotate:-9deg")
                    + art(right, "right:-50px;top:2150px;width:320px;rotate:8deg")
                    + f'<div class="phone" style="left:160px;top:520px;width:1000px;height:2500px;border-radius:120px;padding:26px">'
                    f'<img style="width:948px;border-radius:96px" src="{data(screens / f"{language}-tall-{screen}.png")}"></div></div>',
                    ROOT / f"ios/store/{language}/iphone-{i}.jpg",
                    1320,
                    2868,
                )
                shoot(
                    f'<div class="page" style="background:{color};color:{ink};width:2064px;height:2752px">{GRID}'
                    f'<h1 style="top:140px;font-size:100px">{titles[language].replace("<br>", " ")}</h1>'
                    f'<div class="phone" style="left:182px;top:420px;width:1700px;height:2500px;border-radius:90px;padding:44px">'
                    f'<img style="width:1612px;border-radius:50px" src="{data(screens / f"{language}-ipad-{screen}.png")}"></div></div>',
                    ROOT / f"ios/store/{language}/ipad-{i}.jpg",
                    2064,
                    2752,
                )
            title, words = WIDGET[language]
            boxes = [(230, 430, 620, 230), (96, 1130, 420, 128), (564, 1130, 420, 128)]
            widgets = "".join(
                f'<div class="widget" style="left:{x}px;top:{y}px;width:{w}px;height:{w}px"><b style="font-size:{size}px">{hanzi}</b>'
                f'<i style="font-size:{w * 0.1:.0f}px;margin-top:{w * 0.03:.0f}px">{pinyin}</i><span style="font-size:{w * 0.08:.0f}px">{meaning}</span></div>'
                for (x, y, w, size), (hanzi, pinyin, meaning) in zip(boxes, words)
            )
            shoot(
                f'<div class="page" style="background:linear-gradient(170deg,#8fb7e8,#e9c7d6 60%,#f6dcb8);color:#231a3a"><h1>{title}</h1>{widgets}</div>',
                OUT / language / "6.jpg",
                1080,
                1920,
            )
            cards = [("zodiac-dragon", 560, 78, -10), ("nature-panda", 690, 48, -2), ("myths-phoenix", 820, 78, 7)]
            shoot(
                f'<div style="position:relative;width:1024px;height:500px;overflow:hidden;background:#b72c20;color:#fff6e8">{GRID}'
                '<div style="position:absolute;left:64px;top:96px;font-size:132px;font-weight:700;line-height:1">学</div>'
                '<div style="position:absolute;left:64px;top:246px;font-size:62px;font-weight:800;letter-spacing:-.035em">HSK Trainer</div>'
                f'<div style="position:absolute;left:64px;top:328px;width:430px;font-size:31px;line-height:1.3;opacity:.94">{FEATURE[language]}</div>'
                + "".join(art(name, f"left:{x}px;top:{y}px;width:236px;rotate:{r}deg") for name, x, y, r in cards)
                + "</div>",
                OUT / language / "feature.jpg",
                1024,
                500,
            )
        browser.close()
    from icons import CREAM, RED, draw_png

    # Google rounds the corners itself: a full square.
    draw_png(512, "学", 0.6, CREAM, RED).convert("RGB").save(OUT / "icon-512.png", optimize=True)


if __name__ == "__main__":
    main(Path(sys.argv[1]))
