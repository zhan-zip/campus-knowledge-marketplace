"""用知遇透明原图生成横版标志和各平台图标。运行前安装 Pillow。"""
from pathlib import Path
from PIL import Image

public = Path(__file__).resolve().parents[1] / 'public'
icons = public / 'icons'
icons.mkdir(exist_ok=True)
logo = Image.open(public / 'art' / 'zhiyu.png').convert('RGBA')
mark = logo.crop((12, 4, 488, 346))
word = logo.crop((4, 383, 512, 609))


def resize(image, width):
    height = round(width * image.height / image.width)
    return image.resize((width, height), Image.Resampling.LANCZOS)


# 导航栏横排沿用原图字形，保留图案与文字的独立比例。
horizontal = Image.new('RGBA', (828, 288))
horizontal.alpha_composite(resize(mark, 400))
horizontal.alpha_composite(resize(word, 360), (468, 64))
resize(horizontal, 414).save(public / 'art' / 'zhiyu-horizontal.png', optimize=True)


def save_icon(filename, size, ratio, background):
    canvas = Image.new('RGBA', (size, size), background)
    symbol = resize(mark, round(size * ratio))
    canvas.alpha_composite(symbol, ((size - symbol.width) // 2, (size - symbol.height) // 2))
    canvas.save(icons / filename, optimize=True)


save_icon('favicon.png', 64, 1, (0, 0, 0, 0))
save_icon('apple-touch-icon.png', 180, .76, 'white')
for size in (192, 512):
    save_icon(f'icon-{size}.png', size, .86, 'white')
# 可裁切图标的有效内容保持在直径为边长 80% 的中心圆内。
save_icon('icon-512-maskable.png', 512, .64, 'white')
