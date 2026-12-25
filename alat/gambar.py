"""Membuat satu lembar gambar untuk ruang 3D: layar laptop, papan ketik, poster, papan menu, dan busa kopi.
Pakai: python alat/gambar.py   Letak tiap gambar ditulis ke src/ruang/gambar.json."""
import json, math, os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

AKAR = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
L, T = 2048, 1024
lembar, letak = Image.new('RGB', (L, T), '#888'), {}
R = np.random.default_rng(4)


def huruf(jenis, u):
    f = {'biasa': 'segoeui.ttf', 'tebal': 'seguisb.ttf', 'serif': 'georgia.ttf', 'miring': 'georgiai.ttf', 'kode': 'consola.ttf'}[jenis]
    return ImageFont.truetype('C:/Windows/Fonts/' + f, u)


def tempel(nama, x, y, g):
    lembar.paste(g, (x, y))
    letak[nama] = [x, y, g.width, g.height]


def kertas(w, h, warna):
    g = Image.new('RGB', (w, h), warna)
    return g, ImageDraw.Draw(g)


def garis_teks(d, x, y, w, n, warna, tinggi=6, jarak=15):
    for i in range(n):
        d.rounded_rectangle((x, y + i * jarak, x + w * (R.uniform(.75, 1) if i < n - 1 else .45), y + i * jarak + tinggi), 3, fill=warna)


# Layar laptop: dokumen, lembar kerja, kode, dan papan tugas. Semuanya buatan sendiri.
g, d = kertas(512, 320, '#eef1f4')
d.rectangle((0, 0, 512, 34), fill='#2f5f8a')
d.text((14, 7), 'Laporan bulanan', font=huruf('tebal', 14), fill='white')
d.rectangle((96, 48, 416, 320), fill='white')
d.text((126, 66), 'Ringkasan proyek', font=huruf('tebal', 20), fill='#23303c')
garis_teks(d, 126, 104, 260, 5, '#a9b4be')
for i, t in enumerate((30, 52, 44, 70, 62, 88)):
    d.rectangle((134 + i * 42, 282 - t, 160 + i * 42, 282), fill=['#7fa8c9', '#2f5f8a'][i % 2])
tempel('layar0', 0, 0, g)
g, d = kertas(512, 320, 'white')
d.rectangle((0, 0, 512, 34), fill='#2e7d55')
d.text((14, 7), 'Anggaran', font=huruf('tebal', 14), fill='white')
for i in range(12):
    y = 40 + i * 23
    if i == 0: d.rectangle((0, y, 512, y + 23), fill='#dfeee6')
    d.line((0, y, 512, y), fill='#d5dbd8')
    for j in range(6):
        d.line((j * 86, 40, j * 86, 320), fill='#d5dbd8')
        d.text((j * 86 + 10, y + 4), ['Pos', 'Jan', 'Feb', 'Mar', 'Apr', 'Mei'][j] if i == 0 else (f'Baris {i}' if j == 0 else f'{R.integers(120, 980)}'), font=huruf('tebal' if i == 0 else 'biasa', 12), fill='#2c3a33')
tempel('layar1', 512, 0, g)
g, d = kertas(512, 320, '#1f242d')
d.rectangle((0, 0, 100, 320), fill='#191d24')
garis_teks(d, 14, 20, 70, 14, '#4b5563', 5, 20)
W = ['#7fb7e6', '#d8a657', '#a9c77d', '#c6cbd4', '#d0869b']
for i in range(17):
    x = 128 + int(R.integers(0, 4)) * 16
    d.text((106, 12 + i * 18), str(i + 1), font=huruf('kode', 10), fill='#59616e')
    for _ in range(int(R.integers(1, 5))):
        w = int(R.integers(18, 74))
        d.rounded_rectangle((x, 16 + i * 18, x + w, 23 + i * 18), 3, fill=W[int(R.integers(5))])
        x += w + 8
tempel('layar2', 1024, 0, g)
g, d = kertas(512, 320, '#f4efe6')
d.rectangle((0, 0, 512, 40), fill='#8a4b34')
d.text((14, 9), 'Rencana minggu ini', font=huruf('tebal', 16), fill='white')
for k, (judul, n) in enumerate((('Antre', 4), ('Dikerjakan', 2), ('Selesai', 3))):
    x = 14 + k * 166
    d.rounded_rectangle((x, 54, x + 152, 308), 8, fill='#e6ddcf')
    d.text((x + 10, 60), judul, font=huruf('tebal', 13), fill='#5b463a')
    for i in range(n):
        d.rounded_rectangle((x + 8, 84 + i * 54, x + 144, 130 + i * 54), 6, fill='white')
        d.rectangle((x + 16, 91 + i * 54, x + 50, 95 + i * 54), fill=['#c9774f', '#5d8c84', '#d9b45e'][(i + k) % 3])
        garis_teks(d, x + 16, 102 + i * 54, 116, 2, '#b8aea2', 5, 12)
tempel('layar3', 1536, 0, g)

# Tayangan di TV ruang meeting
g, d = kertas(640, 360, '#17323b')
d.text((44, 40), 'Rapat mingguan', font=huruf('serif', 38), fill='#f4ecdc')
for i, t in enumerate(('Capaian minggu lalu', 'Hambatan', 'Rencana berikutnya')):
    d.ellipse((48, 122 + i * 56, 74, 148 + i * 56), fill='#d9b45e')
    d.text((56, 124 + i * 56), str(i + 1), font=huruf('tebal', 15), fill='#17323b')
    d.text((90, 119 + i * 56), t, font=huruf('biasa', 22), fill='#e6eef0')
for i, t in enumerate((60, 96, 80, 132, 168)):
    d.rounded_rectangle((400 + i * 40, 310 - t, 428 + i * 40, 310), 4, fill='#5d9c94')
tempel('tv', 0, 320, g)

# Papan ketik
g, d = kertas(512, 184, '#1c1f22')
y = 6
for baris, h in ((14, 18), (14, 32), (14, 32), (13, 32), (12, 32)):
    w = 500 / baris
    for i in range(baris):
        d.rounded_rectangle((6 + i * w + 1.5, y, 6 + (i + 1) * w - 1.5, y + h - 3), 4, fill='#33383d')
    y += h
for a, b in ((6, 96), (99, 140), (143, 340), (343, 400), (403, 506)):
    d.rounded_rectangle((a, y, b, y + 28), 4, fill='#33383d')
tempel('ketik', 640, 320, g)

# Busa latte: bentuk daun
u = 128
yy, xx = np.mgrid[0:u * 3, 0:u * 3] / (u * 1.5) - 1
r = np.hypot(xx, yy)
kopi, susu = np.array([112, 66, 34.]), np.array([240, 222, 194.])
batang = abs(xx) < .03
lebar = np.clip(.62 - abs(yy + .05) ** 1.7 * .9, 0, 1)
daun = (abs(xx) < lebar) & (np.sin((yy * 1.0 + abs(xx) * .9) * 24) > -.1) & (yy > -.72) & (yy < .62)
m = np.where(batang | daun, 1., 0.) * (r < .8)
a = kopi + (susu - kopi) * m[..., None]
a *= np.clip(1.12 - r * .32, .6, 1.1)[..., None]
g = Image.fromarray(np.clip(a, 0, 255).astype('u1')).filter(ImageFilter.GaussianBlur(3)).resize((u, u), Image.LANCZOS)
tempel('latte', 1152, 320, g)
g, d = kertas(128, 232, '#f6f1e6')  # halaman buku tulis
for i in range(14):
    d.line((10, 20 + i * 15, 118, 20 + i * 15), fill='#c9d2d8')
    if i < 9: d.line((14, 16 + i * 15, 14 + int(R.integers(50, 100)), 16 + i * 15), fill='#3b4a63', width=2)
tempel('catatan', 1152, 448, g)

# Tiga poster
def poster(latar):
    return kertas(256, 352, latar)
g, d = poster('#efe6d6')
d.ellipse((58, 46, 198, 186), fill='#d98a5b')
for i, w in enumerate(('#5d8c84', '#3f6b66', '#28484a')):
    d.polygon([(0, 210 + i * 40)] + [(x, 210 + i * 40 - 26 * math.sin(x / 42 + i * 1.7)) for x in range(0, 257, 8)] + [(256, 352), (0, 352)], fill=w)
tempel('poster0', 1280, 320, g)
g, d = poster('#f2ede3')
for s in (-1, 1):
    for i in range(6):
        y, p = 262 - i * 36, 78 - i * 8
        d.polygon([(128, y), (128 + s * p * .5, y - 34), (128 + s * p, y - 30), (128 + s * p * .6, y - 8)], fill=['#5f7f58', '#7f9c6d'][i % 2])
d.line((128, 300, 128, 50), fill='#4d6647', width=4)
d.text((128, 318), 'Coffea arabica', font=huruf('miring', 18), fill='#4a4037', anchor='mm')
tempel('poster1', 1536, 320, g)
g, d = poster('#c9774f')
d.rounded_rectangle((70, 150, 172, 250), 26, fill='#f4ecdc')
d.arc((150, 168, 206, 226), -90, 90, fill='#f4ecdc', width=12)
d.ellipse((48, 246, 196, 268), fill='#f4ecdc')
for i in range(3):
    d.line([(98 + i * 24 + 6 * math.sin(y / 9), y) for y in range(80, 136, 3)], fill='#f4ecdc', width=5)
d.text((128, 306), 'pelan-pelan saja', font=huruf('miring', 22), fill='#f4ecdc', anchor='mm')
tempel('poster2', 1792, 320, g)

# Papan menu di dapur, nama minumannya diambil dari menu.
menu = json.load(open(AKAR + '/src/data/menu.json', encoding='utf8'))
menu = menu if isinstance(menu, list) else menu['menu']
g, d = kertas(1024, 340, '#23292c')
d.text((512, 44), 'Janji Manis', font=huruf('miring', 44), fill='#f4ecdc', anchor='mm')
makan, minum = [x['nama'] for x in menu if x['jenis'] == 'makanan'], [x['nama'] for x in menu if x['jenis'] != 'makanan']
for x, judul, isi in ((60, 'Makan', makan), (570, 'Minum', minum)):
    d.text((x, 84), judul, font=huruf('tebal', 26), fill='#d9b45e')
    d.line((x, 122, x + 390, 122), fill='#5b6468', width=2)
    for i, n in enumerate(isi[:7]):
        d.text((x, 130 + i * 28), n, font=huruf('biasa', 21), fill='#e8e4da')
tempel('menu', 0, 684, g)

# Papan tulis di depan pintu
g = Image.new('RGB', (230, 340), '#24292a')
d = ImageDraw.Draw(g)
for y, t, u, j, w in ((56, 'Selamat', 38, 'miring', '#f1ede2'), (98, 'datang', 38, 'miring', '#f1ede2'), (160, 'kopi hangat', 24, 'serif', '#e3b96b'), (192, 'meja tenang', 24, 'serif', '#e3b96b'), (224, 'buku bagus', 24, 'serif', '#e3b96b')):
    d.text((115, y), t, font=huruf(j, u), fill=w, anchor='mm')
d.line((50, 128, 180, 128), fill='#9aa09c', width=2)
d.rounded_rectangle((92, 262, 132, 300), 8, outline='#f1ede2', width=3)
d.arc((124, 268, 146, 290), -90, 90, fill='#f1ede2', width=3)
a = np.asarray(g, 'f4') + R.normal(0, 4, (340, 230, 1))
tempel('kapur', 1024, 684, Image.fromarray(np.clip(a, 0, 255).astype('u1')))
g, d = kertas(344, 230, '#f3f5f6')  # layar kasir
d.rectangle((0, 0, 220, 28), fill='#8a4b34')
for i in range(3):
    for j in range(4):
        d.rounded_rectangle((10 + i * 70, 38 + j * 47, 72 + i * 70, 78 + j * 47), 6, fill=['#e8c9a8', '#cfe0d8', '#f0dfb4', '#d9d3e4'][(i + j) % 4])
d.rectangle((226, 0, 344, 230), fill='white')
garis_teks(d, 238, 16, 92, 8, '#aeb6ba', 6, 18)
d.rounded_rectangle((236, 186, 334, 218), 6, fill='#3f7d5a')
tempel('kasir', 1254, 684, g)

lembar.save(AKAR + '/public/ruang/gambar.webp', quality=82, method=6)
json.dump({'ukuran': [L, T], 'letak': letak}, open(AKAR + '/src/ruang/gambar.json', 'w'), separators=(',', ':'))
print(os.path.getsize(AKAR + '/public/ruang/gambar.webp') // 1024, 'KB')
lembar.save(__import__('sys').argv[1]) if len(__import__('sys').argv) > 1 else None
