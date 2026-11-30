"""Render the site's existing U+269C crest into browser and home-screen icons."""
from pathlib import Path
import argparse
import os
from PIL import Image, ImageDraw, ImageFont

parser = argparse.ArgumentParser()
parser.add_argument('--font', default=str(Path(os.environ.get('WINDIR', 'C:/Windows')) / 'Fonts' / 'seguisym.ttf'))
args = parser.parse_args()
root = Path(__file__).resolve().parents[1]
assets = root / 'assets'
assets.mkdir(exist_ok=True)
size = 1024
image = Image.new('RGBA', (size, size), (0, 0, 0, 0))
draw = ImageDraw.Draw(image)
draw.rounded_rectangle((0, 0, size-1, size-1), radius=160, fill='#151a22')
font = ImageFont.truetype(args.font, 820)
glyph = '\u269c'
left, top, right, bottom = draw.textbbox((0, 0), glyph, font=font)
draw.text(((size-(right-left))/2-left, (size-(bottom-top))/2-top), glyph, font=font, fill='#d1b579')
for edge in [16, 32, 180]:
    name = f'favicon-{edge}-v1.png' if edge != 180 else 'apple-touch-icon-v1.png'
    image.resize((edge, edge), Image.Resampling.LANCZOS).save(assets/name, optimize=True)
image.save(root/'favicon.ico', format='ICO', sizes=[(16,16), (32,32), (48,48)])
print('Generated 16/32px PNG, 180px Apple icon and multi-size ICO from the existing crest.')
