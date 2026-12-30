# Pictures of the cards

One scene per card, drawn with Blender used as a Python module (Cycles, on the processor).

```
pip install bpy==5.3.1 pillow
python run.py food d dumpling      # draft of one card, about 30 s, in out/
python run.py food f               # the finished pictures of a file, about a minute each
python export.py ../../frontend/public/card-art
```

- `kit.py`: camera, light, sky, materials, and what several scenes share (animals, people, dragons, roofs, clouds, flowers).
- `zodiac.py`, `food.py`, `nature.py`, `arts.py`, `festivals.py`, `places.py`, `myths.py`, `idioms.py`: one function per card,
  named like its key; `pilot.py` holds the first five.
- `food2.py`, `nature2.py`, `arts2.py`, `festivals2.py`, `places2.py`, `myths2.py`, `idioms2.py`: the six cards added to each
  of these families; `cities.py` and `fun.py`: the two families added with them, 18 cards each.
- `frames.py`: the four frames of the upgraded cards, on a transparent background (`python frames.py f`, then PNG to WebP).
- `sheet.py`: several pictures side by side, to compare them.

The same script always gives the same picture. A few scenes write Chinese characters: `kit.py` expects Noto Serif CJK in
`/usr/share/fonts/opentype/noto/`.
