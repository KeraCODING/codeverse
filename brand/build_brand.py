#!/usr/bin/env python3
"""Builds every GhostCoder icon and branding asset from the sources in brand/source.

Size rules (a big illustration is unreadable when shrunk, so each size range has its own source):
  16–32 px  -> source/ghost-mark-small.svg  (pixel-grid variant, no glow)
  48–96 px  -> source/ghost-mark.svg        (vector mark with glow)
  128+ px   -> source/ghostcoder-mascot.png (the mascot illustration, cropped to a square tile)

Requires: Python 3 + Pillow, rsvg-convert. Run from the repo root:  python3 brand/build_brand.py
"""
from __future__ import annotations

import io
import subprocess
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "brand" / "source"
OUT = ROOT / "brand"
ICONS = ROOT / "src-tauri" / "icons"
PUBLIC = ROOT / "public"
APP_ASSETS = ROOT / "src" / "assets" / "brand"

MASCOT = SRC / "ghostcoder-mascot.png"
MARK = SRC / "ghost-mark.svg"
MARK_SMALL = SRC / "ghost-mark-small.svg"
BG = (5, 3, 12)
# Square crop of the illustration that keeps hood, eyes, </> and the open hand.
MASCOT_CROP = (150, 60, 1104, 1014)


def svg(path: Path, size: int, height: int | None = None) -> Image.Image:
    data = subprocess.run(
        ["rsvg-convert", "-w", str(size), "-h", str(height or size), str(path)],
        check=True, capture_output=True,
    ).stdout
    return Image.open(io.BytesIO(data)).convert("RGBA")


def rounded_mask(size: int, radius_ratio: float = 0.22) -> Image.Image:
    # Draw at 4x and downsample for smooth corners.
    big = size * 4
    m = Image.new("L", (big, big), 0)
    ImageDraw.Draw(m).rounded_rectangle((0, 0, big - 1, big - 1), radius=int(big * radius_ratio), fill=255)
    return m.resize((size, size), Image.LANCZOS)


def mascot_square(size: int) -> Image.Image:
    im = Image.open(MASCOT).convert("RGB").crop(MASCOT_CROP)
    return im.resize((size, size), Image.LANCZOS).convert("RGBA")


def mascot_tile(size: int) -> Image.Image:
    """Illustration in a rounded tile with a faint violet rim (reads on light and dark desktops)."""
    tile = mascot_square(size)
    tile.putalpha(rounded_mask(size))
    rim = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    w = max(1, size // 128)
    ImageDraw.Draw(rim).rounded_rectangle(
        (w // 2, w // 2, size - 1 - w // 2, size - 1 - w // 2),
        radius=int(size * 0.22), outline=(139, 92, 246, 110), width=w,
    )
    return Image.alpha_composite(tile, rim)


def icon(size: int) -> Image.Image:
    if size <= 32:
        return svg(MARK_SMALL, size)
    if size < 128:
        return svg(MARK, size)
    return mascot_tile(size)


def save_png(im: Image.Image, path: Path) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    im.save(path, optimize=True)


def save_ico(path: Path, sizes: list[int]) -> None:
    imgs = [icon(s) for s in sizes]
    path.parent.mkdir(parents=True, exist_ok=True)
    big = imgs[-1]
    big.save(path, format="ICO", sizes=[(s, s) for s in sizes], append_images=imgs[:-1])


def to_bmp(im: Image.Image, path: Path) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    flat = Image.new("RGB", im.size, BG)
    flat.paste(im, (0, 0), im if im.mode == "RGBA" else None)
    flat.save(path, format="BMP")


def text_svg(w: int, h: int, body: str) -> Image.Image:
    tmp = OUT / ".tmp.svg"
    tmp.write_text(
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">{body}</svg>',
        encoding="utf-8",
    )
    try:
        return svg(tmp, w, h)
    finally:
        tmp.unlink()


def glow_backdrop(w: int, h: int, cx: float, cy: float, r: float) -> Image.Image:
    bg = Image.new("RGBA", (w, h), BG + (255,))
    g = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    ImageDraw.Draw(g).ellipse((cx - r, cy - r, cx + r, cy + r), fill=(76, 40, 170, 120))
    return Image.alpha_composite(bg, g.filter(ImageFilter.GaussianBlur(r / 2)))


def faded_mascot(size: int) -> Image.Image:
    """Mascot whose square edges fade into the brand background, for banners."""
    im = mascot_square(size)
    m = Image.new("L", (size, size), 0)
    pad = size * 0.08
    ImageDraw.Draw(m).ellipse((pad, pad, size - pad, size - pad), fill=255)
    im.putalpha(m.filter(ImageFilter.GaussianBlur(size * 0.07)))
    return im


WORD = 'font-family="Inter, sans-serif" font-weight="700"'


def main() -> None:
    # ---- Tauri bundle icons ----
    for name, s in {
        "32x32.png": 32, "64x64.png": 64, "128x128.png": 128, "128x128@2x.png": 256, "icon.png": 1024,
        "Square30x30Logo.png": 30, "Square44x44Logo.png": 44, "Square71x71Logo.png": 71,
        "Square89x89Logo.png": 89, "Square107x107Logo.png": 107, "Square142x142Logo.png": 142,
        "Square150x150Logo.png": 150, "Square284x284Logo.png": 284, "Square310x310Logo.png": 310,
        "StoreLogo.png": 50,
    }.items():
        save_png(icon(s), ICONS / name)
    save_ico(ICONS / "icon.ico", [16, 20, 24, 32, 40, 48, 64, 96, 128, 256])
    icns = [icon(s) for s in (16, 32, 64, 128, 256, 512, 1024)]
    icns[-1].save(ICONS / "icon.icns", format="ICNS", append_images=icns[:-1])

    # ---- Linux hicolor theme ----
    for s in (16, 24, 32, 48, 64, 128, 256, 512):
        save_png(icon(s), OUT / "linux" / "hicolor" / f"{s}x{s}" / "apps" / "ghostcoder.png")
    (OUT / "linux" / "hicolor" / "scalable" / "apps").mkdir(parents=True, exist_ok=True)
    (OUT / "linux" / "hicolor" / "scalable" / "apps" / "ghostcoder.svg").write_bytes(MARK.read_bytes())

    # ---- Favicon / web ----
    save_ico(PUBLIC / "favicon.ico", [16, 32, 48])
    (PUBLIC / "favicon.svg").write_bytes(MARK.read_bytes())
    save_png(icon(180), PUBLIC / "apple-touch-icon.png")
    for s in (192, 512):
        save_png(icon(s), OUT / "web" / f"icon-{s}.png")

    # ---- In-app illustration (small WebP, used by splash, welcome and About) ----
    APP_ASSETS.mkdir(parents=True, exist_ok=True)
    faded_mascot(480).save(APP_ASSETS / "ghost-hero.webp", format="WEBP", quality=82, method=6)

    # ---- Windows installer (NSIS) bitmaps ----
    side = glow_backdrop(164, 314, 82, 120, 90)
    m = faded_mascot(164)
    side.alpha_composite(m, (0, 40))
    side.alpha_composite(text_svg(164, 314,
        f'<text x="82" y="236" text-anchor="middle" {WORD} font-size="19" fill="#f3ecff">GhostCoder</text>'
        '<text x="82" y="256" text-anchor="middle" font-family="Inter, sans-serif" font-size="10" fill="#a996d9">'
        'Hər sətri başa düş.</text>'))
    to_bmp(side, ICONS / "installer" / "nsis-sidebar.bmp")
    head = Image.new("RGBA", (150, 57), (255, 255, 255, 255))
    head.alpha_composite(svg(MARK, 44), (100, 6))
    to_bmp(head, ICONS / "installer" / "nsis-header.bmp")

    # ---- Android adaptive icon (future) ----
    dens = {"mdpi": 1, "hdpi": 1.5, "xhdpi": 2, "xxhdpi": 3, "xxxhdpi": 4}
    for d, k in dens.items():
        fg = int(108 * k)
        # Foreground: illustration inside the 66dp safe zone, fading into the background layer.
        layer = Image.new("RGBA", (fg, fg), (0, 0, 0, 0))
        inner = faded_mascot(int(fg * 0.86))
        layer.alpha_composite(inner, ((fg - inner.width) // 2, (fg - inner.height) // 2))
        base = OUT / "android" / "res" / f"mipmap-{d}"
        save_png(layer, base / "ic_launcher_foreground.png")
        mono = svg(MARK_SMALL, fg)  # monochrome layer: silhouette only
        alpha = mono.split()[3]
        save_png(Image.merge("RGBA", (alpha, alpha, alpha, alpha)), base / "ic_launcher_monochrome.png")
        legacy = icon(int(48 * k))
        save_png(legacy, base / "ic_launcher.png")
        rnd = mascot_square(int(48 * k)) if 48 * k >= 128 else svg(MARK, int(48 * k))
        cm = Image.new("L", rnd.size, 0)
        ImageDraw.Draw(cm).ellipse((0, 0, rnd.width - 1, rnd.height - 1), fill=255)
        rnd.putalpha(ImageChops.multiply(rnd.split()[3], cm))
        save_png(rnd, base / "ic_launcher_round.png")
    anydpi = OUT / "android" / "res" / "mipmap-anydpi-v26"
    anydpi.mkdir(parents=True, exist_ok=True)
    xml = ('<?xml version="1.0" encoding="utf-8"?>\n'
           '<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n'
           '    <background android:drawable="@color/ic_launcher_background"/>\n'
           '    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>\n'
           '    <monochrome android:drawable="@mipmap/ic_launcher_monochrome"/>\n'
           '</adaptive-icon>\n')
    (anydpi / "ic_launcher.xml").write_text(xml)
    (anydpi / "ic_launcher_round.xml").write_text(xml)
    vals = OUT / "android" / "res" / "values"
    vals.mkdir(parents=True, exist_ok=True)
    (vals / "ic_launcher_background.xml").write_text(
        '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n'
        '    <color name="ic_launcher_background">#05030C</color>\n</resources>\n')
    save_png(icon(512), OUT / "android" / "play-store-512.png")

    # ---- Marketing ----
    mk = OUT / "marketing"
    card = glow_backdrop(1200, 630, 930, 315, 300)
    hero = faded_mascot(560)
    card.alpha_composite(hero, (660, 35))
    card.alpha_composite(text_svg(1200, 630,
        f'<text x="80" y="290" {WORD} font-size="84" fill="#f3ecff" letter-spacing="-1">GhostCoder</text>'
        '<text x="84" y="350" font-family="Inter, sans-serif" font-size="30" fill="#b9a6ee">'
        "Don't just write code. Understand every line.</text>"
        '<text x="84" y="400" font-family="Inter, sans-serif" font-size="22" fill="#7f6fb3">'
        'Offline programming learning environment · Windows</text>'))
    save_png(card.convert("RGB"), mk / "social-card-1200x630.png")
    save_png(mascot_square(1024).convert("RGB"), mk / "mascot-1024.png")
    banner = glow_backdrop(1600, 400, 1250, 200, 260)
    banner.alpha_composite(faded_mascot(400), (1050, 0))
    banner.alpha_composite(svg(MARK, 120), (90, 140))
    banner.alpha_composite(text_svg(1600, 400,
        f'<text x="240" y="205" {WORD} font-size="72" fill="#f3ecff">GhostCoder</text>'
        '<text x="244" y="255" font-family="Inter, sans-serif" font-size="26" fill="#b9a6ee">'
        'Sadəcə kod yazma. Hər sətri başa düş.</text>'))
    save_png(banner.convert("RGB"), mk / "github-banner-1600x400.png")
    (mk / "logo-mark.svg").write_bytes(MARK.read_bytes())
    print("brand assets written")


if __name__ == "__main__":
    main()
