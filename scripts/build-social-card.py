"""Build the static link-preview image. Requires Pillow only when regenerating."""
from pathlib import Path
import argparse
import os
from PIL import Image, ImageDraw, ImageFont

parser = argparse.ArgumentParser()
font_dir = Path(os.environ.get('WINDIR', 'C:/Windows')) / 'Fonts'
parser.add_argument('--cjk-font', default=str(font_dir / 'msjh.ttc'))
parser.add_argument('--cjk-bold-font', default=str(font_dir / 'msjhbd.ttc'))
parser.add_argument('--serif-font', default=str(font_dir / 'georgia.ttf'))
args = parser.parse_args()
scale = 2
image = Image.new('RGB', (1200 * scale, 630 * scale))
draw = ImageDraw.Draw(image)
for y in range(630 * scale):
    t = y / (630 * scale)
    draw.line((0, y, 1200 * scale, y), fill=(int(28-11*t), int(34-13*t), int(43-16*t)))

def box(bounds, **kwargs):
    draw.rounded_rectangle(tuple(int(v*scale) for v in bounds), **kwargs)

def line(points, color, width=1):
    draw.line(tuple(int(v*scale) for v in points), fill=color, width=width*scale)

def text(position, value, size, font, color):
    face = ImageFont.truetype(font, size*scale)
    draw.text(tuple(int(v*scale) for v in position), value, font=face, fill=color, anchor='lt')

gold = '#d1b579'
muted = '#b9b5a9'
box((24, 24, 1176, 606), radius=12*scale, outline='#78613e', width=scale)
line((64, 96, 1136, 96), '#514632')
text((76, 61), 'GRANADO ESPADA  /  MARKET INDEX', 16, args.cjk_font, gold)
text((72, 132), 'GEland', 86, args.serif_font, gold)
text((76, 268), '市場物品查詢', 68, args.cjk_bold_font, '#e8d5ae')
text((78, 365), '中英名稱搜尋 · 一鍵複製英文', 30, args.cjk_font, '#e9e3d7')
for x, width, value in [(76, 240, '中文 / English'), (334, 190, '歷史譯名'), (542, 190, '個人漢化')]:
    box((x, 446, x+width, 500), radius=7*scale, fill='#212833', outline='#78613e', width=scale)
    text((x+22, 462), value, 22, args.cjk_font, gold)
text((78, 552), 'tzekang262.github.io/geland-market/', 20, args.cjk_font, muted)
# Native geometric search emblem; no third-party or game artwork.
box((882, 146, 1106, 370), radius=24*scale, fill='#151a22', outline='#78613e', width=2*scale)
draw.ellipse((926*scale, 188*scale, 1010*scale, 272*scale), outline=gold, width=5*scale)
line((999, 261, 1061, 323), gold, 6)
line((822, 421, 1106, 421), '#78613e')
text((883, 448), "THE PIONEER'S", 16, args.cjk_font, muted)
text((925, 476), 'ARCHIVE', 16, args.cjk_font, muted)
image = image.resize((1200, 630), Image.Resampling.LANCZOS)
output = Path(__file__).resolve().parents[1] / 'assets' / 'geland-social-v1.png'
output.parent.mkdir(parents=True, exist_ok=True)
image.save(output, optimize=True)
print(f'{output.name}: {image.width}x{image.height}, {output.stat().st_size} bytes')
