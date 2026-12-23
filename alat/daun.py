"""Merangkai foto daun jadi satu ranting tembus pandang, dan menyiapkan kulit pohon (Poly Haven island_tree_02, CC0).
Pakai: python alat/daun.py <folder textures island_tree_02>"""
import os, sys
import numpy as np
from PIL import Image, ImageDraw

SUMBER = sys.argv[1]
KELUAR = os.path.join(os.path.dirname(__file__), '..', 'public', 'ruang')
R = np.random.default_rng(4)
a = np.asarray(Image.open(f'{SUMBER}/island_tree_02_leaves_diff_1k.jpg').convert('RGB'), 'f4') / 255
alfa = np.clip((a.max(2) - .06) / .06, 0, 1)
# Terang dinormalkan: hijaunya ditentukan warna di benda.ts, urat dan bintiknya dari foto.
abu = a @ np.array([.3, .59, .11], 'f4')
terang = np.clip(.78 * (1 + (abu / abu[alfa > .5].mean() - 1) * .7), 0, 1)
rona = a / np.maximum(abu, .02)[..., None]
warna = np.clip(terang[..., None] * (1 + (rona - 1) * .3), 0, 1)
foto = Image.fromarray((np.dstack([warna, alfa]) * 255 + .5).astype('u1'))
# Kotak tiap daun pada gambar 1024 (kiri, atas, kanan, bawah).
daun = [foto.crop(k) for k in [(165, 15, 345, 400), (525, 45, 670, 375), (705, 15, 840, 425), (220, 585, 365, 1023), (10, 15, 155, 410), (430, 615, 570, 1005)]]

U = 1024
kartu = Image.new('RGBA', (U, U), (0, 0, 0, 0))
ImageDraw.Draw(kartu).line([(512, 1023), (505, 700), (520, 380), (512, 200)], fill=(170, 150, 110, 255), width=9)
for i in range(15):
    t = i / 14
    d = daun[i % len(daun)]
    p = int(330 - 90 * t + R.integers(-25, 25))
    d = d.resize((int(d.width * p / d.height * 1.1), p), Image.LANCZOS)
    # Pangkal daun ditaruh di tengah gambar supaya berputar di pangkalnya.
    k = Image.new('RGBA', (2 * p, 2 * p), (0, 0, 0, 0))
    k.paste(d, (p - d.width // 2, 0))
    sudut = 0 if i == 14 else (1 if i % 2 else -1) * (78 - 38 * t + R.uniform(-9, 9))
    k = k.rotate(sudut, Image.BICUBIC)
    y = int(930 - 640 * t)
    lapis = Image.new('RGBA', (U, U), (0, 0, 0, 0))
    lapis.paste(k, (512 - p, y - p))
    kartu = Image.alpha_composite(kartu, lapis)
kartu = kartu.resize((512, 512), Image.LANCZOS)
b = np.asarray(kartu).copy()
b[b[..., 3] < 8, :3] = (190, 200, 150)  # tepi tidak menghitam saat dikecilkan kartu grafis
Image.fromarray(b).save(f'{KELUAR}/daun.webp', quality=84, method=6, exact=True)

g = np.asarray(Image.open(f'{SUMBER}/island_tree_02_branches_diff_1k.jpg').convert('RGB').resize((512, 512), Image.LANCZOS), 'f4') / 255
Image.fromarray((np.clip(.75 * g / g.reshape(-1, 3).mean(0), 0, 1) * 255).astype('u1')).save(f'{KELUAR}/pepaga.webp', quality=80, method=6)
Image.open(f'{SUMBER}/island_tree_02_branches_nor_gl_1k.jpg').convert('RGB').resize((512, 512), Image.LANCZOS).save(f'{KELUAR}/pepaga_n.webp', quality=82, method=6)
print({f: os.path.getsize(f'{KELUAR}/{f}') // 1024 for f in ('daun.webp', 'pepaga.webp', 'pepaga_n.webp')}, 'tertutup', round(float((b[..., 3] > 127).mean()), 2))
