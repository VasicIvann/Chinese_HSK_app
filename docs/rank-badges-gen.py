# Generates the 12 rank badges (SVG). Run: python3 docs/rank-badges-gen.py, then copy
# docs/svg/rank-*.svg to frontend/public/ranks/.
"""Rank badges of HSK Trainer: zodiac animals cut out of paper, on medallions whose material
rises with the rank (clay → bronze → jade → gold → imperial)."""
import json, pathlib

TIERS = {
    "clay":     dict(rim="#b8603f", rim2="#8f4329", face="#f6e6d6", ink="#7a3420", glow="#e9b99c"),
    "bronze":   dict(rim="#9a7b3f", rim2="#5f7f6b", face="#efe7d2", ink="#3f4f3f", glow="#c9b27a"),
    "jade":     dict(rim="#2f8a6c", rim2="#1d5f4a", face="#e3f3ea", ink="#174d3c", glow="#9fd6bd"),
    "gold":     dict(rim="#c8962a", rim2="#8c6414", face="#fbf1d2", ink="#6b4708", glow="#f0d27a"),
    "imperial": dict(rim="#b42318", rim2="#7a120c", face="#fff3e0", ink="#8f1a10", glow="#f2c14e"),
}

# Animals drawn in a 100x100 box, centred around (50, 52). Paths only: one ink colour,
# with "cut" details in the face colour (FACE).
A = {}
A["rat"] = '''
<path d="M24 62 C24 48 38 40 52 42 C62 43 70 47 76 52 L84 55 C86 56 86 58 84 59 L76 61 C72 66 64 70 52 70 C38 70 24 70 24 62 Z"/>
<circle cx="66" cy="43" r="7"/><circle cx="66" cy="43" r="3.5" fill="FACE"/>
<circle cx="76" cy="54" r="1.8" fill="FACE"/>
<path d="M25 63 C14 63 12 72 18 76 C24 80 34 76 38 80" fill="none" stroke="INK" stroke-width="3" stroke-linecap="round"/>
<path d="M44 70 L42 76 M60 70 L62 76" stroke="INK" stroke-width="3.5" stroke-linecap="round"/>
'''
A["rooster"] = '''
<path d="M58 30 C60 24 64 24 64 29 C66 23 71 24 70 30 C74 27 77 31 73 35 Z"/>
<path d="M62 34 C70 34 74 40 73 46 L80 48 L73 51 C72 58 68 62 66 64 C64 72 56 76 46 76 C34 76 26 68 26 58 C26 52 30 48 36 48 C42 48 50 54 55 54 C56 46 55 38 62 34 Z"/>
<path d="M70 52 C70 56 67 58 65 56" fill="FACE"/>
<circle cx="66" cy="42" r="2" fill="FACE"/>
<path d="M30 56 C18 50 16 36 22 28 C24 38 30 44 36 48 Z"/>
<path d="M34 50 C24 40 26 26 34 20 C33 32 38 40 42 48 Z"/>
<path d="M44 76 L42 84 L37 86 M54 76 L56 84 L61 86" fill="none" stroke="INK" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M40 60 C46 66 54 66 58 62" fill="none" stroke="FACE" stroke-width="2" stroke-linecap="round"/>
'''
A["rabbit"] = '''
<path d="M30 74 C24 74 22 66 28 62 C30 50 40 44 50 46 C54 40 60 38 66 40 C74 42 76 52 70 56 C70 64 66 72 58 74 Z"/>
<path d="M60 40 C56 30 56 18 60 14 C64 18 66 30 64 40 Z"/>
<path d="M66 41 C66 30 70 20 75 18 C78 23 74 34 69 42 Z"/>
<path d="M61 38 C59 30 59 22 60 19 C62 23 63 30 63 38 Z" fill="FACE"/>
<circle cx="67" cy="48" r="2" fill="FACE"/>
<circle cx="25" cy="64" r="6"/>
<path d="M44 62 C50 66 54 70 52 74" fill="none" stroke="FACE" stroke-width="2.2" stroke-linecap="round"/>
'''
A["goat"] = '''
<path d="M26 50 C26 44 32 42 40 42 L62 42 C64 36 70 32 76 34 C80 36 82 42 80 46 L76 52 C74 56 70 58 66 56 L64 60 C62 64 58 66 52 66 L34 66 C28 66 26 60 26 56 Z"/>
<path d="M68 34 C64 26 56 22 50 24 C56 26 60 30 62 36 Z"/>
<path d="M72 33 C70 24 64 18 58 18 C64 22 67 28 67 34 Z"/>
<path d="M74 54 C74 62 72 66 70 68 C68 62 69 58 70 55 Z"/>
<circle cx="73" cy="41" r="1.8" fill="FACE"/>
<path d="M32 64 L31 80 M40 65 L41 80 M54 65 L53 80 M60 63 L62 80" stroke="INK" stroke-width="3.6" stroke-linecap="round"/>
<path d="M26 48 C22 46 21 42 23 40" fill="none" stroke="INK" stroke-width="3" stroke-linecap="round"/>
<path d="M36 48 C42 52 50 52 56 48" fill="none" stroke="FACE" stroke-width="2" stroke-linecap="round"/>
'''
A["dog"] = '''
<path d="M26 50 C26 44 32 42 40 42 L58 42 C59 36 63 31 69 30 C74 29 78 32 80 36 L86 40 C88 42 87 45 84 46 L77 47 C75 51 71 54 66 55 L63 60 C61 64 57 66 51 66 L34 66 C29 66 26 61 26 57 Z"/>
<path d="M66 31 C62 32 60 38 61 44 C64 43 67 38 68 33 Z" fill="FACE" opacity="0.5"/>
<circle cx="73" cy="37" r="1.9" fill="FACE"/>
<path d="M28 47 C20 42 18 32 22 26 C25 34 29 40 33 43 Z"/>
<path d="M32 64 L30 80 M40 65 L41 80 M53 65 L52 80 M60 62 L62 80" stroke="INK" stroke-width="3.8" stroke-linecap="round"/>
<path d="M36 50 C42 54 50 54 56 50" fill="none" stroke="FACE" stroke-width="2" stroke-linecap="round"/>
'''
A["monkey"] = '''
<path d="M38 78 C30 78 28 70 32 64 C34 56 40 52 48 52 C58 52 64 60 64 68 C64 74 60 78 54 78 Z"/>
<circle cx="52" cy="38" r="14"/>
<circle cx="38" cy="38" r="5"/><circle cx="66" cy="38" r="5"/>
<path d="M44 34 C44 30 48 29 50 31 C52 29 56 29 58 32 C60 36 58 46 51 47 C45 47 43 40 44 34 Z" fill="FACE"/>
<circle cx="48" cy="36" r="1.6"/><circle cx="55" cy="36" r="1.6"/>
<path d="M49 42 C51 43.5 53 43.5 55 42" fill="none" stroke="INK" stroke-width="1.4" stroke-linecap="round"/>
<path d="M62 72 C74 74 80 66 78 58 C76 50 68 52 70 58 C71 62 74 60 73 58" fill="none" stroke="INK" stroke-width="3.2" stroke-linecap="round"/>
<path d="M40 60 C44 64 48 70 46 76" fill="none" stroke="FACE" stroke-width="2" stroke-linecap="round"/>
'''
A["horse"] = '''
<path d="M22 54 C22 47 28 44 36 44 L54 44 C56 38 58 32 62 28 C64 24 68 21 72 21 C76 21 80 24 82 28 L86 36 C87 39 85 41 82 40 L76 38 C73 40 71 44 70 50 C68 58 64 64 56 64 L34 64 C27 64 22 60 22 57 Z"/>
<path d="M58 40 C55 33 57 25 63 20 C62 22 64 23 66 21 C64 25 66 26 68 24 C66 30 64 36 63 42 Z" fill="FACE"/>
<path d="M60 42 C57 35 59 27 64 22 L66 24 C63 30 62 36 63 43 Z"/>
<circle cx="74" cy="27" r="1.7" fill="FACE"/>
<path d="M28 62 L24 80 M35 63 L37 80 M54 63 L52 80 M61 60 L66 78" stroke="INK" stroke-width="3.6" stroke-linecap="round"/>
<path d="M23 51 C14 54 13 64 17 72 C19 64 22 60 27 58 Z"/>
<path d="M34 50 C42 54 50 54 56 50" fill="none" stroke="FACE" stroke-width="2" stroke-linecap="round"/>
'''
A["ox"] = '''
<path d="M18 52 C18 44 26 40 36 40 L56 40 C62 40 66 42 68 46 L70 44 C72 42 76 42 80 44 C84 46 86 50 84 56 C82 60 78 62 74 62 L70 62 C68 66 64 68 58 68 L32 68 C24 68 18 64 18 58 Z"/>
<path d="M70 45 C64 42 62 34 66 28 C67 34 70 38 74 41 Z"/>
<path d="M80 44 C84 38 90 36 94 38 C90 40 86 42 84 47 Z"/>
<circle cx="77" cy="50" r="1.9" fill="FACE"/>
<path d="M78 57 C80 58 82 58 83 57" fill="none" stroke="FACE" stroke-width="1.6" stroke-linecap="round"/>
<path d="M26 66 L25 82 M35 67 L35 82 M54 67 L54 82 M63 66 L64 82" stroke="INK" stroke-width="4.8" stroke-linecap="round"/>
<path d="M19 50 C13 52 13 62 16 68" fill="none" stroke="INK" stroke-width="2.6" stroke-linecap="round"/>
<path d="M30 48 C40 54 52 54 60 48" fill="none" stroke="FACE" stroke-width="2.2" stroke-linecap="round"/>
'''
A["tiger"] = '''
<path d="M20 54 C20 46 28 44 36 44 L58 44 C60 38 66 34 72 34 C80 34 84 40 84 46 C84 52 80 56 74 56 L66 58 C64 62 60 66 54 66 L32 66 C24 66 20 62 20 58 Z"/>
<path d="M66 36 L64 30 L70 33 Z M78 35 L82 30 L82 37 Z"/>
<circle cx="75" cy="44" r="1.8" fill="FACE"/>
<path d="M78 50 C80 51 82 51 83 50" fill="none" stroke="FACE" stroke-width="1.6" stroke-linecap="round"/>
<path d="M34 45 L38 56 M42 44 L46 57 M50 44 L54 56 M58 46 L60 54" stroke="FACE" stroke-width="2.6" stroke-linecap="round"/>
<path d="M26 64 L25 80 M34 65 L35 80 M52 65 L51 80 M60 63 L62 80" stroke="INK" stroke-width="4" stroke-linecap="round"/>
<path d="M21 52 C12 52 10 40 16 34 C16 42 18 46 23 48" fill="none" stroke="INK" stroke-width="3.2" stroke-linecap="round"/>
'''
A["dragon"] = '''
<path d="M14 70 C18 58 28 52 38 56 C46 60 52 62 58 56 C64 50 62 42 56 40 C48 38 44 30 50 24 C56 18 68 20 74 28 C76 31 77 34 76 38 L70 37 C70 31 64 27 58 29 C54 31 55 35 60 36 C70 38 74 50 66 60 C58 70 46 70 36 64 C30 61 24 62 20 68 Z"/>
<path d="M68 26 L72 14 L75 26 Z M73 28 L84 20 L79 31 Z"/>
<path d="M76 37 L90 36 L84 41 L90 46 L76 44 Z"/>
<circle cx="69" cy="32" r="2" fill="FACE"/>
<path d="M30 56 L31 48 L36 55 Z M42 59 L45 51 L48 60 Z M54 58 L59 51 L59 59 Z M61 47 L68 43 L64 51 Z"/>
<path d="M34 64 L32 72 L28 74 M50 66 L52 74 L56 76" fill="none" stroke="INK" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M14 70 C8 72 6 80 10 84 C12 78 14 76 18 74 Z"/>
<path d="M40 60 C46 63 52 62 56 58" fill="none" stroke="FACE" stroke-width="1.8" stroke-linecap="round"/>
'''

A["pig"] = '''
<path d="M22 56 C22 44 34 38 48 38 C60 38 68 42 72 46 L80 45 C85 45 88 49 88 54 C88 59 85 62 80 62 L74 62 C70 68 62 72 50 72 L36 72 C27 72 22 66 22 60 Z"/>
<path d="M62 41 L66 30 L72 42 Z"/>
<ellipse cx="82" cy="54" rx="4.2" ry="5.5" fill="FACE"/>
<circle cx="81" cy="52" r="1.1"/><circle cx="81" cy="56.5" r="1.1"/>
<circle cx="70" cy="50" r="1.9" fill="FACE"/>
<path d="M30 70 L30 81 M39 71 L39 81 M55 71 L55 81 M63 69 L64 81" stroke="INK" stroke-width="4.4" stroke-linecap="round"/>
<path d="M23 54 C16 54 14 48 18 45 C21 43 24 46 21 49" fill="none" stroke="INK" stroke-width="2.6" stroke-linecap="round"/>
<path d="M34 50 C42 55 52 55 60 50" fill="none" stroke="FACE" stroke-width="2" stroke-linecap="round"/>
'''
A["snake"] = '''
<path d="M26 78 C18 78 16 70 22 66 C28 62 40 66 50 66 C62 66 68 60 66 54 C64 48 56 48 46 48 C34 48 26 42 28 34 C30 26 40 22 54 24 L58 25 L58 33 L52 32 C42 31 36 33 36 37 C36 41 42 41 48 41 C64 41 76 44 76 56 C76 70 64 76 50 76 C42 76 34 74 30 76 Z"/>
<path d="M56 21 C62 17 72 18 76 24 C79 29 76 35 70 36 C65 37 60 35 57 33 Z"/>
<circle cx="69" cy="26" r="2" fill="FACE"/>
<path d="M76 31 L84 33 M84 33 L88 30 M84 33 L88 36" fill="none" stroke="INK" stroke-width="1.8" stroke-linecap="round"/>
<path d="M30 70 L34 67 M40 69 L44 66 M52 68 L56 65 M62 64 L66 60 M68 54 L71 50 M42 44 L46 41 M32 38 L35 35" stroke="FACE" stroke-width="2" stroke-linecap="round"/>
'''

RANKS = [
    ("rat", "鼠", "clay"), ("rooster", "鸡", "clay"), ("rabbit", "兔", "clay"),
    ("goat", "羊", "bronze"), ("pig", "猪", "bronze"), ("dog", "狗", "bronze"),
    ("monkey", "猴", "jade"), ("horse", "马", "jade"), ("ox", "牛", "jade"),
    ("snake", "蛇", "gold"), ("tiger", "虎", "gold"), ("dragon", "龙", "imperial"),
]


def badge(i: int) -> str:
    key, hanzi, tier = RANKS[i]
    t = TIERS[tier]
    art = A[key].replace("FACE", t["face"]).replace("INK", t["ink"])
    gid = f"r{i+1}"
    # Rim: notches multiply with the rank (scalloped like a seal / coin).
    notches = 8 + i * 2
    import math
    scallop = " ".join(
        f'<circle cx="{60 + 55*math.cos(2*math.pi*k/notches):.2f}" cy="{60 + 55*math.sin(2*math.pi*k/notches):.2f}" r="{3.2 if i < 9 else 3.4}"/>'
        for k in range(notches)
    )
    extra = ""
    if tier in ("gold", "imperial"):
        # Rays behind the medallion.
        rays = " ".join(
            f'<path d="M60 60 L{60+60*math.cos(a-0.07):.1f} {60+60*math.sin(a-0.07):.1f} L{60+60*math.cos(a+0.07):.1f} {60+60*math.sin(a+0.07):.1f} Z"/>'
            for a in [2*math.pi*k/16 for k in range(16)]
        )
        extra = f'<g fill="{t["glow"]}" opacity="0.55">{rays}</g>'
    clouds = ""
    if tier == "imperial":
        clouds = f'''<g fill="none" stroke="{t["glow"]}" stroke-width="2" stroke-linecap="round">
<path d="M24 92 C20 88 24 82 30 84 C30 78 38 78 40 84"/><path d="M96 92 C100 88 96 82 90 84 C90 78 82 78 80 84"/></g>'''
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" role="img" aria-label="{key}">
<defs><radialGradient id="{gid}f" cx="50%" cy="40%" r="60%"><stop offset="0" stop-color="#ffffff" stop-opacity="0.9"/><stop offset="1" stop-color="{t['face']}"/></radialGradient>
<linearGradient id="{gid}r" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="{t['rim']}"/><stop offset="1" stop-color="{t['rim2']}"/></linearGradient></defs>
{extra}
<g fill="url(#{gid}r)">{scallop}</g>
<circle cx="60" cy="60" r="55" fill="url(#{gid}r)"/>
<circle cx="60" cy="60" r="47" fill="url(#{gid}f)"/>
<circle cx="60" cy="60" r="43.5" fill="none" stroke="{t['rim']}" stroke-width="1" stroke-dasharray="2 3" opacity="0.7"/>
<g transform="translate(60 56) scale(0.96) translate(-52 -52)" fill="{t['ink']}">{art}</g>
{clouds}
<g transform="translate(60 99)"><rect x="-9" y="-9" width="18" height="18" rx="3" fill="{t['rim2'] if tier!='imperial' else '#b42318'}" stroke="{t['face']}" stroke-width="1.5"/>
<text x="0" y="5" text-anchor="middle" font-size="12.5" font-family="'Songti SC','Noto Serif SC','SimSun',serif" font-weight="700" fill="{t['face']}">{hanzi}</text></g>
</svg>'''


out = pathlib.Path(__file__).parent / "svg"
out.mkdir(exist_ok=True)
for i in range(len(RANKS)):
    (out / f"rank-{i+1}.svg").write_text(badge(i))
sheet = "".join(f'<div style="text-align:center;font:13px sans-serif"><img src="svg/rank-{i+1}.svg" width="150"><br>{i+1} {RANKS[i][0]}</div>' for i in range(len(RANKS)))
(pathlib.Path(__file__).parent / "sheet.html").write_text(f'<body style="margin:20px;background:#faf7f2;display:grid;grid-template-columns:repeat(6,170px);gap:16px">{sheet}</body>')
