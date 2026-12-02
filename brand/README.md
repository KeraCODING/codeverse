# GhostCoder brand

The official mascot is a hooded ghost with glowing violet eyes holding a glowing `</>` symbol,
on a deep black / dark-purple background with violet and subtle electric-blue light.

## Files

| Path | Use |
|---|---|
| `source/ghostcoder-mascot.png` | Master illustration (1254 px). Hero art, marketing, icons from 128 px |
| `source/ghost-mark.svg` | Vector mark for 48–96 px, splash, UI brand mark, favicon |
| `source/ghost-mark-small.svg` | Pixel-grid mark for 16–32 px (no glow; stays readable) |
| `linux/hicolor/` | Linux icon theme (`ghostcoder.png` 16–512 px + scalable SVG) |
| `web/` | PWA / web icons 192 and 512 px |
| `android/res/` | Future Android adaptive icon (foreground, monochrome, background colour, legacy and round) |
| `marketing/` | Social card 1200×630, GitHub banner 1600×400, mascot 1024 px, logo SVG |

Generated into the app: `src-tauri/icons/*` (ICO, ICNS, PNG, Store logos), `src-tauri/icons/installer/*.bmp`
(NSIS), `public/favicon.*`, `src/assets/brand/ghost-hero.webp`.

Rebuild everything after changing a source: `python3 brand/build_brand.py` (needs Pillow and `rsvg-convert`).

## Rules

- Never shrink the illustration below 128 px; use the marks instead.
- Inside the app, use the mark (sidebar, loader, splash) or the line glyph (empty states). The full mascot
  appears only in the welcome, About and installer — the app stays a developer tool, not a game.
- Colours: ink `#05030c`, violet `#8b5cf6`, light violet `#a78bfa`, electric blue `#5aa0ff`, glyph white `#f3ecff`.
- The mascot always sits on its own dark tile, so it reads in light and dark themes.
