import sys
import numpy as np
from PIL import Image, ImageFilter, ImageDraw
src, out = sys.argv[1], sys.argv[2]
im = Image.open(src).convert("RGB")
W, H = 2560, 1440
SW, SH = 1546, 423
# região que precisa aparecer em qualquer tela: do rosto do palhaço até o fim do nome,
# do topo da cabeça até a fileira de ícones
kx0, ky0, kx1, ky1 = 470, 95, 1815, 560
s = min(SW / (kx1 - kx0), SH / (ky1 - ky0))
big = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
cx = (kx0 + kx1) / 2 * s
cy = (ky0 + ky1) / 2 * s
ox, oy = round(W / 2 - cx), round(H / 2 - cy)
# fundo: a mesma arte ampliada e desfocada, cobrindo tudo
cs = max(W / im.width, H / im.height)
cover = im.resize((round(im.width * cs), round(im.height * cs)), Image.LANCZOS)
cover = cover.crop(((cover.width - W) // 2, (cover.height - H) // 2,
                    (cover.width - W) // 2 + W, (cover.height - H) // 2 + H))
cover = cover.filter(ImageFilter.GaussianBlur(28))
cover = Image.eval(cover, lambda v: int(v * 0.75))
# arte nítida com bordas esfumadas para emendar no fundo
fade = 90
m = np.ones((big.height, big.width), float)
for i in range(fade):
    k = i / fade
    m[i, :] *= k; m[-1 - i, :] *= k; m[:, i] *= k; m[:, -1 - i] *= k
mask = Image.fromarray((m * 255).astype(np.uint8))
cover.paste(big, (ox, oy), mask)
cover.save(f"{out}/banner_youtube_2560x1440.png")
pv = cover.copy()
x0, y0 = (W - SW) // 2, (H - SH) // 2
d = ImageDraw.Draw(pv)
d.rectangle((x0, y0, x0 + SW, y0 + SH), outline=(255, 0, 255), width=6)
d.rectangle((0, y0, W, y0 + SH), outline=(0, 255, 255), width=4)
pv.resize((1280, 720)).save(f"{out}/_previa_banner_area_segura.jpg", quality=88)
print(s, ox, oy)
