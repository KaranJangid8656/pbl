"""Regenerate app/favicon.ico from the geometry in app/icon.svg. Requires Pillow."""
from pathlib import Path
from PIL import Image, ImageDraw

root = Path(__file__).resolve().parent.parent
scale = 8
image = Image.new("RGBA", (64 * scale, 64 * scale))
draw = ImageDraw.Draw(image)
def rounded_rectangle(box, radius, color):
    draw.rounded_rectangle(tuple(round(v * scale) for v in box), radius=radius * scale, fill=color)

rounded_rectangle((0, 0, 64, 64), 15, "#176c60")
rounded_rectangle((13, 36, 23, 51), 3, "#d5f0e5")
rounded_rectangle((27, 26, 37, 51), 3, "#a8ddc9")
rounded_rectangle((41, 13, 51, 51), 3, "#ffffff")
image.save(root / "app/favicon.ico", format="ICO", sizes=[(16, 16), (32, 32), (48, 48), (64, 64)])
