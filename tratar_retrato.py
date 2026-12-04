"""Tratamento do retrato noturno: fundo desfocado e dourado, camisa recuperada, recorte 4:5.

Uso: python3 tratar_retrato.py fotos/retrato_noite_original.jpg fotos/retrato_noite_tratado.jpg
O contorno do retratado é específico desta foto (640x640).
"""
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

src = Image.open(sys.argv[1]).convert('RGB')
W, H = src.size
img = np.asarray(src).astype(np.float32) / 255.0

# Contorno do retratado (coordenadas da foto 640x640).
poly = [(190,150),(191,112),(203,76),(224,50),(255,32),(300,24),(350,29),(392,45),(421,70),(436,100),(434,132),
        (427,150),(427,172),(423,186),(420,198),(428,222),(418,236),(422,256),(414,270),(416,300),(413,318),
        (392,329),(386,336),(396,342),(440,360),(487,378),(522,396),(556,421),(576,456),(590,520),(600,600),(603,640),
        (0,640),(0,500),(30,440),(55,405),(90,380),(135,360),(175,345),(215,325),(236,317),(245,300),(248,280),(249,256),
        (240,251),(224,246),(215,226),(212,200),(218,186),(204,180),(195,170)]
S = 4
m = Image.new('L', (W*S, H*S), 0)
ImageDraw.Draw(m).polygon([(x*S, y*S) for x, y in poly], fill=255)
m = m.resize((W, H), Image.LANCZOS).filter(ImageFilter.GaussianBlur(2.2))
mask = (np.asarray(m).astype(np.float32) / 255.0)[..., None]

def blur(a, r):
    # gaussiana separável em numpy (bordas espelhadas)
    n = int(r * 3) + 1
    k = np.exp(-(np.arange(-n, n + 1) ** 2) / (2 * r * r)).astype(np.float32)
    k /= k.sum()
    out = a
    for axis in (0, 1):
        pad = [(0, 0)] * out.ndim
        pad[axis] = (n, n)
        p = np.pad(out, pad, mode='reflect')
        acc = np.zeros_like(out)
        for i, kv in enumerate(k):
            sl = [slice(None)] * out.ndim
            sl[axis] = slice(i, i + out.shape[axis])
            acc += p[tuple(sl)] * kv
        out = acc
    return out

lum = lambda a: (a[..., :1]*0.2126 + a[..., 1:2]*0.7152 + a[..., 2:3]*0.0722)

# ── Fundo: desfoque sem "vazar" a camisa (desfoque ponderado só pelo fundo) ──
lin = img ** 2.2
hard = np.clip((mask - 0.15) / 0.5, 0, 1)
w = 1 - hard
bg = blur(lin * w, 7) / np.maximum(blur(w, 7), 1e-3)
# bokeh: realça os pontos de luz antes de escurecer o resto
l = lum(bg)
# cor: verdes/azuis -> âmbar e dourado
grey = np.repeat(l, 3, axis=2)
warm = grey * np.array([1.30, 0.98, 0.52], np.float32)
greenish = np.clip((bg[..., 1:2] - np.maximum(bg[..., :1], bg[..., 2:3])) * 6, 0, 1)
bluish = np.clip((bg[..., 2:3] - bg[..., :1]) * 5, 0, 1)
mixw = np.clip(0.45 + 0.5 * np.maximum(greenish, bluish), 0, 1)
bg = bg * (1 - mixw) + warm * mixw
bg = bg * (0.34 + 1.1 * np.clip(l * 3.0, 0, 1) ** 1.3)   # escurece as sombras, mantém as luzes

# ── Retratado: recupera a camisa, dá volume, aquece de leve ──
fg = lin.copy()
lf = lum(fg)
soft = blur(lf, 18)
fg = fg * (1 + 0.22 * (lf - soft) / np.maximum(soft, 0.05) * np.clip(1 - lf * 1.1, 0, 1))  # contraste local nos meios-tons
fg = fg * np.array([1.03, 1.0, 0.95], np.float32)
out = bg * (1 - mask) + fg * mask

# ── Volta para sRGB, curva e compressão das altas luzes ──
o = np.clip(out, 0, None) ** (1 / 2.2)
k = 0.80
hi = k + (1 - k) * np.tanh((o - k) / (1 - k)) * 0.93
o = np.where(o > k, hi, o)
o = o + 0.07 * np.sin((o - 0.5) * np.pi) * 0.5 * (1 - mask * 0.4)       # leve curva em S
# vinheta centrada no rosto
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
d = np.sqrt(((xx - 330) / 420) ** 2 + ((yy - 250) / 520) ** 2)[..., None]
o = o * (1 - 0.42 * np.clip(d - 0.45, 0, 1) ** 1.6)
o = np.clip(o, 0, 1)

res = Image.fromarray((o * 255 + 0.5).astype(np.uint8))
# Recorte 4:5 com respiro na direção do olhar + ampliação para o formato do Instagram.
crop = res.crop((104, 0, 104 + 512, 640)).resize((1080, 1350), Image.LANCZOS)
crop = crop.filter(ImageFilter.UnsharpMask(radius=1.6, percent=55, threshold=2))
a = np.asarray(crop).astype(np.float32)
rng = np.random.default_rng(7)
a += rng.normal(0, 2.2, a.shape[:2])[..., None]
Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save(sys.argv[2], quality=95, subsampling=0)
