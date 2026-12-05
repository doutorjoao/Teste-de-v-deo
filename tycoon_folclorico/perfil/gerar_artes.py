import sys, random
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from scipy import ndimage

SRC, CUT, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
MONO = "/usr/share/fonts/truetype/jetbrains-mono/JetBrainsMono-ExtraBold.ttf"
INTER = "/usr/share/fonts/opentype/inter/Inter-Black.otf"
GREEN = (57, 255, 120)
BG = (8, 12, 10)

# --- avatar recortado, com buracos do alfa preenchidos ---
orig = Image.open(SRC).convert("RGB")
cut = Image.open(CUT).convert("RGBA")
a = np.array(cut)[:, :, 3]
solid = ndimage.binary_fill_holes(a > 40)
alpha = np.maximum(a, (solid * 255).astype(np.uint8))
# remove restos fracos (fantasma da interface, "HEH" apagado) e pedaços soltos pequenos
alpha[alpha < 110] = 0
lab, n = ndimage.label(alpha > 0)
sizes = ndimage.sum(np.ones_like(alpha), lab, range(1, n + 1))
for i, sz in enumerate(sizes, 1):
    if sz < 4000:
        alpha[lab == i] = 0
alpha = np.array(Image.fromarray(alpha).filter(ImageFilter.GaussianBlur(0.8)))
av = orig.convert("RGBA")
av.putalpha(Image.fromarray(alpha))
av = av.crop(av.getbbox())


def code_rain(w, h, seed, density=0.5, size=26):
    """Fundo de terminal: colunas de caracteres verdes, mais fortes no topo."""
    random.seed(seed)
    img = Image.new("RGBA", (w, h), BG + (255,))
    d = ImageDraw.Draw(img)
    f = ImageFont.truetype(MONO, size)
    chars = "01<>/{}[]=+*#ADVHCKR$%&"
    for x in range(0, w, int(size * 0.9)):
        if random.random() > density:
            continue
        y0 = random.randint(-h, h)
        length = random.randint(6, 22)
        for i in range(length):
            y = y0 + i * size
            if 0 <= y < h:
                k = (i + 1) / length
                col = tuple(int(c * (0.12 + 0.5 * k)) for c in GREEN) + (255,)
                if i == length - 1:
                    col = (200, 255, 215, 255)
                d.text((x, y), random.choice(chars), font=f, fill=col)
    return img


def glow(img, center, radius, color, strength=1.0):
    w, h = img.size
    yy, xx = np.mgrid[0:h, 0:w]
    dist = np.sqrt((xx - center[0]) ** 2 + (yy - center[1]) ** 2) / radius
    m = np.clip(1 - dist, 0, 1) ** 2 * strength
    base = np.array(img.convert("RGB")).astype(float)
    for c in range(3):
        base[:, :, c] = base[:, :, c] * (1 - m * 0.6) + color[c] * m
    return Image.fromarray(np.clip(base, 0, 255).astype(np.uint8)).convert("RGBA")


def vignette(img, strength=0.65):
    w, h = img.size
    yy, xx = np.mgrid[0:h, 0:w]
    d = np.sqrt(((xx - w / 2) / (w / 2)) ** 2 + ((yy - h / 2) / (h / 2)) ** 2)
    m = 1 - np.clip(d - 0.55, 0, 1) * strength
    base = np.array(img.convert("RGB")).astype(float) * m[:, :, None]
    return Image.fromarray(base.astype(np.uint8)).convert("RGBA")


def outline(sprite, px, color):
    """Contorno sólido em volta do avatar (estilo sticker)."""
    al = sprite.split()[3]
    grown = al.filter(ImageFilter.MaxFilter(px * 2 + 1))
    o = Image.new("RGBA", sprite.size, color + (0,))
    o.putalpha(grown)
    o.alpha_composite(sprite)
    return o


def pad(sprite, p):
    c = Image.new("RGBA", (sprite.width + 2 * p, sprite.height + 2 * p), (0, 0, 0, 0))
    c.paste(sprite, (p, p))
    return c


# ================= FOTO DE PERFIL 1080x1080 =================
S = 1080
pf = code_rain(S, S, 7, density=0.55, size=30)
pf = glow(pf, (S * 0.5, S * 0.45), S * 0.55, (255, 70, 30), 0.55)
pf = glow(pf, (S * 0.5, S * 0.95), S * 0.5, (20, 200, 90), 0.35)
pf = vignette(pf)

# corta da cabeça até a cintura
aw, ah = av.size
head = av.crop((0, 0, aw, int(ah * 0.62)))
scale = S * 0.98 / head.width
head = head.resize((int(head.width * scale), int(head.height * scale)), Image.LANCZOS)
head = outline(pad(head, 20), 9, GREEN)
pf.alpha_composite(head, ((S - head.width) // 2, int(S * 0.14)))
pf.convert("RGB").save(f"{OUT}/foto_perfil_1080.png")

# prévia em círculo (como aparece nas redes)
mask = Image.new("L", (S, S), 0)
ImageDraw.Draw(mask).ellipse((0, 0, S, S), fill=255)
prev = Image.new("RGB", (S, S), (255, 255, 255))
prev.paste(pf.convert("RGB"), (0, 0), mask)
prev.save(f"{OUT}/_previa_circulo.png")

# ================= BANNER YOUTUBE 2560x1440 =================
W, H = 2560, 1440
bn = code_rain(W, H, 3, density=0.45, size=28)
bn = glow(bn, (W * 0.66, H * 0.5), 700, (255, 70, 30), 0.5)
bn = glow(bn, (W * 0.38, H * 0.5), 900, (20, 200, 90), 0.25)
bn = vignette(bn, 0.5)

# área segura (aparece em todos os aparelhos): 1546x423 no centro
SX0, SY0 = (W - 1546) // 2, (H - 423) // 2

d = ImageDraw.Draw(bn)
f_big = ImageFont.truetype(MONO, 168)
f_sub = ImageFont.truetype(INTER, 54)
f_tag = ImageFont.truetype(MONO, 40)

tx = SX0 + 20
d.text((tx, SY0 + 10), ">_", font=f_tag, fill=GREEN)
title = "AdvHacker"
# brilho verde atrás do nome
gl = Image.new("RGBA", (W, H), (0, 0, 0, 0))
ImageDraw.Draw(gl).text((tx, SY0 + 60), title, font=f_big, fill=GREEN + (255,))
gl = gl.filter(ImageFilter.GaussianBlur(18))
bn.alpha_composite(gl)
d = ImageDraw.Draw(bn)
d.text((tx, SY0 + 60), title, font=f_big, fill=(225, 255, 235))
tw = d.textlength(title, font=f_big)
d.rectangle((tx + tw + 14, SY0 + 95, tx + tw + 50, SY0 + 230), fill=GREEN)  # cursor

d.text((tx + 4, SY0 + 268), "Criador do Tycoon Folclórico no Roblox", font=f_sub, fill=(255, 255, 255))
d.text((tx + 4, SY0 + 345), "LEAKS • DEVLOGS • GAMEPLAY  |  PT / EN", font=f_tag, fill=GREEN)

# busto do avatar à direita, dentro da área segura
bust = av.crop((0, 0, aw, int(ah * 0.6)))
bh = 600
bust = bust.resize((int(bust.width * bh / bust.height), bh), Image.LANCZOS)
bust = outline(pad(bust, 20), 8, GREEN)
bx = SX0 + 1546 - bust.width + 30
by = SY0 + 423 // 2 - bust.height // 2 + 10
bn.alpha_composite(bust, (bx, by))
bn.convert("RGB").save(f"{OUT}/banner_youtube_2560x1440.png")

# prévia com a área segura marcada
pv = bn.convert("RGB").copy()
ImageDraw.Draw(pv).rectangle((SX0, SY0, SX0 + 1546, SY0 + 423), outline=(255, 0, 255), width=6)
pv.resize((1280, 720)).save(f"{OUT}/_previa_banner_area_segura.jpg", quality=88)
print("ok")
