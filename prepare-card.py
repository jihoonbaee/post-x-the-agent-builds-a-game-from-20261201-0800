"""Type only in the official card's field; prove the other pixels are untouched."""
from pathlib import Path
from hashlib import sha256
import json
import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent
BUILD = ROOT / '.build'
EVIDENCE = ROOT / 'evidence'
BUILD.mkdir(exist_ok=True)
EVIDENCE.mkdir(exist_ok=True)
manifest = json.loads((ROOT / 'assets/press-manifest.json').read_text())
layout = manifest['referral_card']['fields']['9:16']['code']
source_path = ROOT / 'assets/makefun-card-9x16.png'
source = Image.open(source_path).convert('RGB')
assert source.size == (1080, 1920)
code = 'te67nat9'
font = ImageFont.truetype(str(ROOT / 'assets/JetBrainsMono-Bold.ttf'), layout['font_size_px'])
box = font.getbbox(code)
x = layout['box']['x']
y = layout['centre_y'] - (box[1] + box[3]) / 2
assert font.getlength(code) <= layout['box']['width']
cover = layout['cover']
original = np.asarray(source)
allowed = np.zeros((1920, 1080), dtype=bool)
allowed[1230:1312, 208:721] = True
final = None
for count in range(9):
    image = source.copy()
    if count:
        draw = ImageDraw.Draw(image)
        draw.rectangle((cover['x'], cover['y'], cover['x'] + cover['width'] - 1,
                        cover['y'] + cover['height'] - 1), fill=layout['cover_with'])
        draw.text((x, y), code[:count], font=font, fill=layout['colour'])
    pixels = np.asarray(image)
    assert np.array_equal(pixels[~allowed], original[~allowed]), 'Artwork changed outside the code field'
    image.save(BUILD / f'card-{count}.png')
    final = image
final.save(EVIDENCE / 'referral-card-with-code.png')
changed = np.any(np.asarray(final) != original, axis=2)
ys, xs = np.where(changed)
verification = {
    'source': source_path.name,
    'source_sha256': sha256(source_path.read_bytes()).hexdigest(),
    'dimensions': list(source.size),
    'referral_code': code,
    'font': 'JetBrains Mono Bold', 'font_size_px': 62,
    'code_origin_x': x, 'code_centre_y': layout['centre_y'],
    'code_width_px': font.getlength(code),
    'changed_pixels': int(changed.sum()),
    'changed_bounds_xyxy': [int(xs.min()), int(ys.min()), int(xs.max()), int(ys.max())],
    'outside_code_region_changed_pixels': int(changed[~allowed].sum()),
    'outside_code_region_exact_match': True,
    'colour': layout['colour'],
    'final_png_sha256': sha256((EVIDENCE / 'referral-card-with-code.png').read_bytes()).hexdigest()
}
(EVIDENCE / 'card-pixel-check.json').write_text(json.dumps(verification, indent=2) + '\n')
print(json.dumps(verification, indent=2))
