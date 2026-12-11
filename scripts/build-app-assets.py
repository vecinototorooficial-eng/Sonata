"""Genera las fuentes de icono y splash para @capacitor/assets a partir de icons/ (PIL).
assets/icon-only.png (1024), icon-background.png + icon-foreground.png (adaptativo), splash.png y splash-dark.png (2732)."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter

root = Path(__file__).resolve().parent.parent
out = root / 'assets'
out.mkdir(exist_ok=True)
icon = Image.open(root / 'icons' / 'icon-512.png').convert('RGBA')
maskable = Image.open(root / 'icons' / 'maskable-512.png').convert('RGBA')
LANCZOS = Image.Resampling.LANCZOS

# Icono clásico (legacy) a 1024.
icon.resize((1024, 1024), LANCZOS).save(out / 'icon-only.png')

# Adaptativo: el lanzador recorta ~66 % del lienzo de 108 dp. Fondo = degradado azul de las esquinas del icono,
# con el icono al 70 % centrado y bordes fundidos; primer plano transparente.
def lerp(a, b, t):
    return tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(3))
src = icon.convert('RGB')
tl, tr, bl, br = src.getpixel((5, 5)), src.getpixel((506, 5)), src.getpixel((5, 506)), src.getpixel((506, 506))
small = Image.new('RGB', (64, 64))
for y in range(64):
    for x in range(64):
        small.putpixel((x, y), lerp(lerp(tl, tr, x / 63), lerp(bl, br, x / 63), y / 63))
bg = small.resize((1024, 1024), Image.Resampling.BICUBIC).convert('RGBA')
inner = 720
art = icon.resize((inner, inner), LANCZOS)
feather = Image.new('L', (inner, inner), 0)
pad = 36
ImageDraw.Draw(feather).rounded_rectangle([pad, pad, inner - pad, inner - pad], radius=140, fill=255)
feather = feather.filter(ImageFilter.GaussianBlur(30))
off = (1024 - inner) // 2
bg.paste(art, (off, off), feather)
bg.convert('RGB').save(out / 'icon-background.png')
Image.new('RGBA', (1024, 1024), (0, 0, 0, 0)).save(out / 'icon-foreground.png')

# Splash: icono redondeado centrado sobre blanco (claro) o azul noche (oscuro).
def splash(color, name):
    canvas = Image.new('RGBA', (2732, 2732), color)
    size = 720
    art = icon.resize((size, size), LANCZOS)
    mask = Image.new('L', (size, size), 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, size, size], radius=160, fill=255)
    canvas.paste(art, ((2732 - size) // 2, (2732 - size) // 2), mask)
    canvas.convert('RGB').save(out / name, optimize=True)
splash((255, 255, 255, 255), 'splash.png')
splash((20, 33, 59, 255), 'splash-dark.png')
print('assets/ listo')
