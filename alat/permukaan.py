"""Mengolah permukaan hasil pindaian (Poly Haven, CC0) jadi tekstur web.
Warnanya dinormalkan supaya warna dari denah dan palet tetap yang menentukan; serat dan poinya dari foto.
Pakai: python alat/permukaan.py <folder berisi <nama>_Diffuse.jpg, _nor_gl.jpg, _Rough.jpg>"""
import os, sys
import numpy as np
from PIL import Image

SUMBER = sys.argv[1]
KELUAR = os.path.join(os.path.dirname(__file__), '..', 'public', 'ruang')
# nama web: (sumber, ukuran, terang rata-rata, sisa warna asli, kontras)
DAFTAR = {
    'kayu': ('oak_veneer_01', 1024, .80, .35, 1.0),
    'lantai': ('laminate_floor_02', 1024, .80, .35, 1.0),
    'kulit': ('leather_white', 512, .86, .0, .9),
    'kain': ('rough_linen', 512, .82, .0, 1.0),
    'plester': ('painted_plaster_wall', 1024, .93, .0, .22),
    'paving': ('concrete_tiles_02', 1024, .82, .2, 1.0),
}

def baca(n, jenis, u):
    return np.asarray(Image.open(f'{SUMBER}/{n}_{jenis}.jpg').convert('RGB').resize((u, u), Image.LANCZOS), 'f4') / 255

def simpan(nama, a, mutu):
    Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype('u1')).save(f'{KELUAR}/{nama}.webp', quality=mutu, method=6)

for nama, (n, u, terang, warna, kontras) in DAFTAR.items():
    a = baca(n, 'Diffuse', u)
    abu = a @ np.array([.3, .59, .11], 'f4')
    rata = a.reshape(-1, 3).mean(0)
    rona = 1 + (a / rata - abu[..., None] / abu.mean()) * warna
    v = terang * (1 + (abu / abu.mean() - 1) * kontras)
    simpan(nama, v[..., None] * rona, 82)
    simpan(nama + '_n', baca(n, 'nor_gl', u), 85)
    if nama in ('kayu', 'lantai', 'kulit'):
        r = baca(n, 'Rough', 512)
        simpan(nama + '_r', r / r.mean() * .5, 80)
    print(nama, os.path.getsize(f'{KELUAR}/{nama}.webp') // 1024, 'KB')
