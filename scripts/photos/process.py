"""Phase 8D: background removal + consistent framing for the in-stock rod photos.

Run from the repo root with the venv's Python (see docs/build/how-to-notes.md):

  scripts/photos/.venv/Scripts/python -I scripts/photos/process.py --sample          the 8 review images
  scripts/photos/.venv/Scripts/python -I scripts/photos/process.py --all             every image in the manifest
  scripts/photos/.venv/Scripts/python -I scripts/photos/process.py --handle <h> [--handle <h2>]

Reads scripts/photos/output/manifest.json (from fetch.mjs). Writes:
  output/processed/<handle>/<position>.webp     transparent WebP, square canvas
  output/compare/<handle>-<position>.jpg        original | result on the card gradient | result on dark
Already-processed files are skipped unless --force.

Steps per image:
  1. rembg with BiRefNet (birefnet-general) -> alpha mask.
  2. Thin-part rescue: on light-background photos, pixels clearly darker or more saturated than the
     background that touch the model's mask (hysteresis) are added back, so fine tips, guides and thread
     wraps the model softens do not vanish. Isolated specks and soft shadows are left out.
  3. Trim to the alpha bounding box, scale to fit the inner box, center on a CANVAS x CANVAS transparent canvas.
"""

import argparse
import json
import time
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter, ImageOps

CANVAS = 2000        # square: RodCard is aspect-square + object-cover, so anything else gets cropped
PADDING = 0.06       # fraction of the canvas kept clear on each side
ALPHA_FLOOR = 10     # alpha below this counts as empty when trimming
THIN_PX = 9          # rescue step: added detail wider than this (px, original photo) counts as shadow
WEBP_QUALITY = 90
MODEL = 'birefnet-general'

# (handle, position), picked to mix ice / open water, cork / EVA,
# full rod / close-up, white / black backgrounds, plus the glow rod and a shadowed shot.
SAMPLE = [
    ('28-metallic-blue-carbon-crush-neon-pink-thread-custom-cork-split-grip', 1),          # ice, full rod, cork, thin tip
    ('28-metallic-purple-carbon-crush-black-thread-custom-cork-split-grip', 3),            # ice, cork close-up
    ('36-metallic-blue-carbon-crush-gray-thread-custom-eva-split-grip', 2),                # ice, EVA close-up
    ('68-black-medium-extra-fast-bass-spinning-dark-purple-thread-custom-cork-split-grip', 1),  # open water, full rod
    ('68-black-medium-extra-fast-bass-spinning-red-thread-custom-eva-split-grip', 2),      # open water, EVA close-up
    ('68-black-medium-extra-fast-bass-spinning-seafoam-thread-custom-cork-split-grip', 1), # open water, cork + guide, black bg
    ('glow-in-the-dark-lime-green-power-noodle', 1),                                       # edge case: glow rod, dark
    ('28-black-hole-hog-brown-threads-custom-cork-straight-grip', 1),                      # edge case: soft shadow
]

OUT = Path('scripts/photos/output')
LIGHT, ACCENT, DARK = (252, 252, 252), (210, 210, 210), (22, 22, 22)


def background_is_light(rgb: np.ndarray) -> bool:
    border = np.concatenate([rgb[:8].reshape(-1, 3), rgb[-8:].reshape(-1, 3), rgb[:, :8].reshape(-1, 3), rgb[:, -8:].reshape(-1, 3)])
    return float(np.median(border.mean(axis=1))) > 200


def rescue_thin_parts(rgb: np.ndarray, alpha: np.ndarray) -> np.ndarray:
    """Add back fine detail on light backgrounds that the model dropped or faded."""
    lum = rgb.mean(axis=2)
    sat = rgb.max(axis=2) - rgb.min(axis=2)
    bg_lum = np.median(np.concatenate([lum[:8].ravel(), lum[-8:].ravel(), lum[:, :8].ravel(), lum[:, -8:].ravel()]))
    # "Clearly not background": a good deal darker, or colored. Soft grey shadows fall under both.
    strong = ((bg_lum - lum) > 70) | (sat > 60)
    weak = ((bg_lum - lum) > 35) | (sat > 35)
    seed = (alpha > 128)
    # Hysteresis: grow from the model's mask through `weak` pixels, a few px at a time.
    grown = seed.copy()
    weak_img = Image.fromarray((weak | seed).astype(np.uint8) * 255)
    for _ in range(40):
        dil = np.array(Image.fromarray(grown.astype(np.uint8) * 255).filter(ImageFilter.MaxFilter(5))) > 0
        nxt = dil & (np.array(weak_img) > 0)
        if (nxt == grown).all():
            break
        grown = nxt
    add = grown & ~seed & (strong | weak)
    # Only thin structures (tips, guides, wraps) may be rescued. Anything that survives an opening of
    # THIN_PX is a wide blob, which on these photos means a shadow, so it is dropped.
    add_img = Image.fromarray(add.astype(np.uint8) * 255)
    wide = np.array(add_img.filter(ImageFilter.MinFilter(THIN_PX)).filter(ImageFilter.MaxFilter(THIN_PX + 4))) > 0
    add &= ~wide
    out = alpha.copy()
    out[add] = np.maximum(out[add], np.clip((bg_lum - lum[add]) * 3 + sat[add] * 2, 0, 255).astype(np.uint8))
    return out


EDGE_PX = 3          # subject pixels this close to a photo edge mean the photo cut the rod off there
EDGE_MIN = 3         # ...if at least this many pixels touch


def touched_edges(alpha: np.ndarray) -> dict:
    a = alpha >= 128
    return {
        'top': a[:EDGE_PX].sum() >= EDGE_MIN, 'bottom': a[-EDGE_PX:].sum() >= EDGE_MIN,
        'left': a[:, :EDGE_PX].sum() >= EDGE_MIN, 'right': a[:, -EDGE_PX:].sum() >= EDGE_MIN,
    }


def frame(rgba: Image.Image) -> Image.Image:
    """Trim, scale and place on the square canvas.

    Whole subjects are centered with PADDING on every side. Where the original photo cut the rod off
    (subject touches that edge), the rod stays flush to the same canvas edge, so close-ups still read as
    running out of frame instead of ending at a hard line in mid-air.
    """
    alpha = np.array(rgba.getchannel('A'))
    ys, xs = np.where(alpha >= ALPHA_FLOOR)
    if len(xs) == 0:
        raise ValueError('empty mask')
    t = touched_edges(alpha)
    crop = rgba.crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))
    pad = CANVAS * PADDING
    left, right = (0 if t['left'] else pad), (0 if t['right'] else pad)
    top, bottom = (0 if t['top'] else pad), (0 if t['bottom'] else pad)
    avail_w, avail_h = CANVAS - left - right, CANVAS - top - bottom
    fill_w, fill_h = t['left'] and t['right'], t['top'] and t['bottom']
    sx, sy = avail_w / crop.width, avail_h / crop.height
    if fill_w and fill_h:
        scale = max(sx, sy)            # cut off on all sides: cover the canvas
    elif fill_h:
        scale = sy if crop.width * sy <= CANVAS else min(sx, sy)
    elif fill_w:
        scale = sx if crop.height * sx <= CANVAS else min(sx, sy)
    else:
        scale = min(sx, sy)
    w, h = max(1, round(crop.width * scale)), max(1, round(crop.height * scale))
    crop = crop.resize((w, h), Image.LANCZOS)

    def place(size, avail, start, flush_start, flush_end):
        if flush_start and not flush_end:
            return 0
        if flush_end and not flush_start:
            return CANVAS - size
        return round(start + (avail - size) / 2)

    x = place(w, avail_w, left, t['left'], t['right'])
    y = place(h, avail_h, top, t['top'], t['bottom'])
    canvas = Image.new('RGBA', (CANVAS, CANVAS), (0, 0, 0, 0))
    canvas.paste(crop, (x, y), crop)
    return canvas


def gradient_bg(size: int) -> Image.Image:
    # Approximates RodCard / ProductGallery: from-light via-accent/0 to-accent/60
    t = np.linspace(0, 1, size)[:, None]
    end = np.array(LIGHT) * 0.4 + np.array(ACCENT) * 0.6
    col = np.where(t < 0.5, np.array(LIGHT), np.array(LIGHT) + (end - np.array(LIGHT)) * ((t - 0.5) * 2))
    arr = np.repeat(col[:, None, :], size, axis=1).reshape(size, size, 3).astype(np.uint8)
    return Image.fromarray(arr, 'RGB')


def compare(original: Image.Image, result: Image.Image, path: Path) -> None:
    S = 700
    o = original.convert('RGB').copy(); o.thumbnail((S, S))
    tile_o = Image.new('RGB', (S, S), 'white'); tile_o.paste(o, ((S - o.width) // 2, (S - o.height) // 2))
    r = result.resize((S, S), Image.LANCZOS)
    on_card = gradient_bg(S); on_card.paste(r, (0, 0), r)
    on_dark = Image.new('RGB', (S, S), DARK); on_dark.paste(r, (0, 0), r)
    sheet = Image.new('RGB', (S * 3 + 20, S), 'white')
    for i, t in enumerate([tile_o, on_card, on_dark]):
        sheet.paste(t, (i * (S + 10), 0))
    sheet.save(path, quality=88)


def main() -> None:
    ap = argparse.ArgumentParser()
    g = ap.add_mutually_exclusive_group(required=True)
    g.add_argument('--sample', action='store_true')
    g.add_argument('--all', action='store_true')
    g.add_argument('--handle', action='append')
    ap.add_argument('--force', action='store_true')
    ap.add_argument('--no-rescue', action='store_true', help='skip the thin-part rescue step')
    args = ap.parse_args()

    manifest = json.loads((OUT / 'manifest.json').read_text(encoding='utf-8'))
    flat = [(m, img) for m in manifest for img in m['images']]
    if args.sample:
        jobs = [(m, img) for m, img in flat if (m['handle'], img['position']) in SAMPLE]
    elif args.handle:
        jobs = [(m, img) for m, img in flat if m['handle'] in args.handle]
    else:
        jobs = flat

    session = None  # loaded on first cache miss (the model is ~1 GB)

    (OUT / 'compare').mkdir(parents=True, exist_ok=True)
    report = []
    for n, (m, img) in enumerate(jobs, 1):
        dest = OUT / 'processed' / m['handle'] / f"{img['position']}.webp"
        if dest.exists() and not args.force:
            continue
        dest.parent.mkdir(parents=True, exist_ok=True)
        original = ImageOps.exif_transpose(Image.open(OUT / img['file'])).convert('RGB')
        # The model mask is cached: re-framing or re-tuning the rescue step does not re-run the model.
        mask_path = OUT / 'masks' / m['handle'] / f"{img['position']}.png"
        if mask_path.exists():
            alpha = np.array(Image.open(mask_path).convert('L'))
        else:
            if session is None:
                from rembg import new_session
                session = new_session(MODEL)
            from rembg import remove
            t0 = time.time()
            alpha = np.array(remove(original, session=session, only_mask=True).convert('L'))
            mask_path.parent.mkdir(parents=True, exist_ok=True)
            Image.fromarray(alpha).save(mask_path)
            print(f'  model {time.time() - t0:.0f}s', flush=True)
        rgb = np.array(original)
        light = background_is_light(rgb)
        if light and not args.no_rescue:
            alpha = rescue_thin_parts(rgb, alpha)
        rgba = Image.fromarray(np.dstack([rgb, alpha]), 'RGBA')
        result = frame(rgba)
        result.save(dest, 'WEBP', quality=WEBP_QUALITY, method=6)
        compare(original, result, OUT / 'compare' / f"{m['handle']}-{img['position']}.jpg")
        report.append({'handle': m['handle'], 'position': img['position'], 'background': 'light' if light else 'dark', 'out': str(dest)})
        print(f"[{n}/{len(jobs)}] {m['handle']} #{img['position']} ({'light' if light else 'dark'} bg)", flush=True)

    (OUT / 'process-report.json').write_text(json.dumps(report, indent=2), encoding='utf-8')


if __name__ == '__main__':
    sys.exit(main())
