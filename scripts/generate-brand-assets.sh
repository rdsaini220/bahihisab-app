#!/usr/bin/env bash
set -euo pipefail

# Single-source generator: builds ALL BahiHisab brand icons & flavor badges from:
#   - src/assets/logo/logo.svg
#   - src/assets/app-icons/base/notification-icon.svg
# Usage: ./scripts/generate-brand-assets.sh

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
LOGO_SVG="$ROOT_DIR/src/assets/logo/logo.svg"
MONO_SVG="$ROOT_DIR/src/assets/app-icons/base/notification-icon.svg"
BASE_DIR="$ROOT_DIR/src/assets/app-icons/base"
DEV_DIR="$ROOT_DIR/src/assets/app-icons/dev"
STG_DIR="$ROOT_DIR/src/assets/app-icons/staging"
TMP_DIR="$(mktemp -d)"
trap 'rm -rf "$TMP_DIR"' EXIT

# Pick Python with Pillow
if [ -x "$ROOT_DIR/../bahihisab-monorepo/.venv/bin/python" ]; then
  PY="$ROOT_DIR/../bahihisab-monorepo/.venv/bin/python"
else
  PY="$(command -v python3)"
fi

mkdir -p "$BASE_DIR" "$DEV_DIR" "$STG_DIR"

# Helper: render SVG -> PNG via macOS qlmanage (respects transparency on SVGs with no white rect)
render_svg() {
  local src="$1"
  local size="$2"
  local out="$3"
  local base_name
  base_name="$(basename "$src")"
  qlmanage -t -s "$size" -o "$TMP_DIR" "$src" >/dev/null 2>&1
  mv "$TMP_DIR/${base_name}.png" "$out"
}

render_svg "$LOGO_SVG" 1024 "$TMP_DIR/logo_raw.png"
render_svg "$MONO_SVG" 1024 "$TMP_DIR/mono_raw.png"

"$PY" - "$TMP_DIR" "$ROOT_DIR" <<'PYEOF'
import sys, os
from PIL import Image, ImageDraw, ImageFont

tmp_dir, root_dir = sys.argv[1], sys.argv[2]
base_dir = os.path.join(root_dir, "src/assets/app-icons/base")
dev_dir = os.path.join(root_dir, "src/assets/app-icons/dev")
stg_dir = os.path.join(root_dir, "src/assets/app-icons/staging")
logo_dir = os.path.join(root_dir, "src/assets/logo")

def make_transparent_from_white(img: Image.Image) -> Image.Image:
    """Ensure near-pure-white background rendered by qlmanage becomes crisp alpha transparency."""
    rgba = img.convert("RGBA")
    px = rgba.load()
    w, h = rgba.size
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            # qlmanage paints transparent SVG backgrounds solid white (255,255,255)
            # Only feather very bright near-white neutral pixels
            if a == 255 and r > 246 and g > 246 and b > 246:
                px[x, y] = (255, 255, 255, 0)
            elif a == 255 and r > 230 and g > 230 and b > 230 and abs(r - g) < 8 and abs(g - b) < 8:
                lum = (r + g + b) / 3.0
                alpha = int(max(0, min(255, (246 - lum) / 16.0 * 255)))
                px[x, y] = (r, g, b, alpha)
    return rgba

def make_white_silhouette_from_white_bg(img: Image.Image) -> Image.Image:
    """Wait: mono SVG has white strokes on white qlmanage bg -> detect via dark-bg SVG instead."""
    return img.convert("RGBA")

def save_opt(img: Image.Image, path: str, mode: str = None):
    if mode and img.mode != mode:
        img = img.convert(mode)
    img.save(path, format="PNG", optimize=True)

logo_raw = Image.open(os.path.join(tmp_dir, "logo_raw.png")).convert("RGBA")
# Check if qlmanage already kept transparency; if not, strip white background cleanly
corner_alpha = logo_raw.getpixel((4, 4))[3]
if corner_alpha > 10:
    logo_rgba = make_transparent_from_white(logo_raw)
else:
    logo_rgba = logo_raw

# Trim outer margin gently and re-center with uniform padding helper
def fit_centered(src: Image.Image, canvas_size: int, inner_ratio: float, bg=None) -> Image.Image:
    bbox = src.getbbox()
    cropped = src.crop(bbox) if bbox else src
    cw, ch = cropped.size
    target = int(canvas_size * inner_ratio)
    scale = min(target / cw, target / ch)
    nw, nh = max(1, int(cw * scale)), max(1, int(ch * scale))
    resized = cropped.resize((nw, nh), Image.Resampling.LANCZOS)
    if bg is None:
        canvas = Image.new("RGBA", (canvas_size, canvas_size), (0, 0, 0, 0))
    else:
        canvas = Image.new("RGBA", (canvas_size, canvas_size), bg)
    ox = (canvas_size - nw) // 2
    oy = (canvas_size - nh) // 2
    canvas.paste(resized, (ox, oy), resized)
    return canvas

def add_badge(canvas: Image.Image, label: str, bg_hex: str, fg_hex: str) -> Image.Image:
    out = canvas.copy().convert("RGBA")
    draw = ImageDraw.Draw(out)
    w, h = out.size
    # Clean bottom-right pill badge inside Android adaptive safe zone
    bw, bh = int(w * 0.34), int(h * 0.145)
    bx2 = int(w * 0.88)
    by2 = int(h * 0.88)
    bx1 = bx2 - bw
    by1 = by2 - bh
    draw.rounded_rectangle([bx1, by1, bx2, by2], radius=bh // 2, fill=bg_hex, outline="#FFFFFF", width=max(4, w // 128))
    font = None
    for fp in ["/System/Library/Fonts/Supplemental/Arial Bold.ttf", "/System/Library/Fonts/Helvetica.ttc"]:
        if os.path.exists(fp):
            try:
                font = ImageFont.truetype(fp, int(bh * 0.56))
                break
            except Exception:
                pass
    if font is None:
        font = ImageFont.load_default()
    tb = draw.textbbox((0, 0), label, font=font)
    tw, th = tb[2] - tb[0], tb[3] - tb[1]
    tx = bx1 + (bw - tw) // 2 - tb[0]
    ty = by1 + (bh - th) // 2 - tb[1]
    draw.text((tx, ty), label, font=font, fill=fg_hex)
    return out

# 1. In-app logo.png (transparent, crisp 1024x1024)
save_opt(fit_centered(logo_rgba, 1024, 0.84, bg=None), os.path.join(logo_dir, "logo.png"), "RGBA")

# 2. Base App Icons
base_icon = fit_centered(logo_rgba, 1024, 0.74, bg=(255, 255, 255, 255))
save_opt(base_icon, os.path.join(base_dir, "icon.png"), "RGB")

base_fg = fit_centered(logo_rgba, 1024, 0.60, bg=None)
save_opt(base_fg, os.path.join(base_dir, "android-icon-foreground.png"), "RGBA")

base_bg = Image.new("RGB", (1024, 1024), (255, 255, 255))
save_opt(base_bg, os.path.join(base_dir, "android-icon-background.png"), "RGB")

# Splash icon (transparent 1024x1024, centered)
save_opt(fit_centered(logo_rgba, 1024, 0.72, bg=None), os.path.join(base_dir, "splash-icon.png"), "RGBA")

# Favicon (256x256 opaque white)
save_opt(fit_centered(logo_rgba, 256, 0.78, bg=(255, 255, 255, 255)), os.path.join(base_dir, "favicon.png"), "RGB")

# Pure white silhouette derived directly from logo_rgba alpha channel (100% accurate!)
def to_white_silhouette(src_rgba: Image.Image) -> Image.Image:
    w, h = src_rgba.size
    sil = Image.new("RGBA", (w, h), (255, 255, 255, 0))
    sil.putalpha(src_rgba.split()[3])
    return sil

sil_master = to_white_silhouette(logo_rgba)
save_opt(fit_centered(sil_master, 1024, 0.60, bg=None), os.path.join(base_dir, "android-icon-monochrome.png"), "RGBA")
save_opt(fit_centered(sil_master, 96, 0.78, bg=None), os.path.join(base_dir, "notification-icon.png"), "RGBA")

# 3. Dev flavor icons (DEV badge in #07382D + #A3E635 text)
save_opt(add_badge(base_icon, "DEV", "#07382D", "#A3E635"), os.path.join(dev_dir, "icon.png"), "RGB")
save_opt(add_badge(base_fg, "DEV", "#07382D", "#A3E635"), os.path.join(dev_dir, "android-icon-foreground.png"), "RGBA")

# 4. Staging flavor icons (STG badge in #00AF66 + #FFFFFF text)
save_opt(add_badge(base_icon, "STG", "#00AF66", "#FFFFFF"), os.path.join(stg_dir, "icon.png"), "RGB")
save_opt(add_badge(base_fg, "STG", "#00AF66", "#FFFFFF"), os.path.join(stg_dir, "android-icon-foreground.png"), "RGBA")

print("Generated all BahiHisab brand assets cleanly.")
PYEOF
