#!/usr/bin/env python3
"""
generate_icons.py — Genera los iconos PNG de la PWA
Requiere: pip install Pillow

Uso: python3 generate_icons.py
Los iconos se crean en public/icons/
"""

import os
import sys

try:
    from PIL import Image, ImageDraw, ImageFont
except ImportError:
    print("Instala Pillow: pip install Pillow")
    sys.exit(1)

SIZES = [72, 96, 128, 144, 152, 192, 384, 512]
OUTPUT_DIR = os.path.join(os.path.dirname(__file__), 'public', 'icons')
os.makedirs(OUTPUT_DIR, exist_ok=True)

BG_COLOR   = (10, 14, 26)       # --bg-deep
GOLD_COLOR = (200, 168, 75)     # --gold

def create_icon(size: int) -> Image.Image:
    img  = Image.new('RGBA', (size, size), BG_COLOR + (255,))
    draw = ImageDraw.Draw(img)

    # Círculo dorado de fondo
    margin = size * 0.08
    draw.ellipse(
        [margin, margin, size - margin, size - margin],
        fill=GOLD_COLOR,
    )

    # Emoji ⚽ como texto centrado
    emoji = '⚽'
    font_size = int(size * 0.52)
    try:
        # Intentar fuente del sistema con soporte emoji
        font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', font_size)
    except Exception:
        font = ImageFont.load_default()

    # Texto centrado
    bbox = draw.textbbox((0, 0), emoji, font=font)
    tw = bbox[2] - bbox[0]
    th = bbox[3] - bbox[1]
    x  = (size - tw) // 2 - bbox[0]
    y  = (size - th) // 2 - bbox[1]
    draw.text((x, y), emoji, font=font, fill=(10, 14, 26))

    return img

for size in SIZES:
    path = os.path.join(OUTPUT_DIR, f'icon-{size}.png')
    icon = create_icon(size)
    icon.save(path, 'PNG', optimize=True)
    print(f'✓ icon-{size}.png')

print(f'\n🎉 {len(SIZES)} iconos generados en {OUTPUT_DIR}')
