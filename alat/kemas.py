"""Mengemas hasil hitungan cahaya menjadi berkas ringan untuk web. Pakai: python alat/kemas.py <folder kerja>"""
import gzip, json, os, sys
import numpy as np
from PIL import Image

KERJA = sys.argv[1]
KELUAR = os.path.join(os.path.dirname(__file__), '..', 'public', 'ruang')
RENTANG = 2.6
info = json.load(open(KERJA + '/bentuk.json'))
baca = lambda n: np.load(f'{KERJA}/{n}.npy').astype('f4')


def tepi(a, kali=5):
    """Melebarkan isi ke bagian kosong, supaya tidak ada garis hitam di sambungan."""
    a = a.copy()
    for _ in range(kali):
        kosong = a.sum(2) <= 1e-5
        jumlah, n = np.zeros_like(a), np.zeros(a.shape[:2])
        for s, x in ((1, 0), (-1, 0), (1, 1), (-1, 1)):
            g = np.roll(a, s, x)
            isi = g.sum(2) > 1e-5
            jumlah += g * isi[..., None]
            n += isi
        a[kosong] = (jumlah / np.maximum(n, 1)[..., None])[kosong]
    return a


for nama, sumber in (('cahaya-1a', 'peta1_A'), ('cahaya-1b', 'peta1_B'), ('cahaya-2b', 'peta2_B'), ('cahaya-2c', 'peta2_C')):
    a = np.sqrt(np.clip(tepi(baca(sumber)) / RENTANG, 0, 1))
    Image.fromarray((a * 255 + .5).astype('u1')[::-1]).save(f'{KELUAR}/{nama}.webp', quality=88, method=6)

# Benda kecil: terang dan rona untuk dua keadaan, empat bita per titik.
kecil = [r for r in info['daftar'] if not r['peta'] and r['bahan'] not in ('kaca', 'nyala')]
tampak = {'A': lambda r: r['suasana'] == '1' and not r['atap'], 'B': lambda r: True, 'C': lambda r: not (r['atap'] and r['suasana'] == '2')}
nilai = {}
for k in 'ABC':
    penuh = np.zeros((sum(r['n'] for r in kecil), 3), 'f4')
    isi, a, b = baca('titik_' + k), 0, 0
    for r in kecil:
        if tampak[k](r):
            penuh[a:a + r['n']] = isi[b:b + r['n']]
            b += r['n']
        a += r['n']
    assert b == len(isi)
    nilai[k] = penuh


def sandi(c):
    terang = c @ np.array([.3, .59, .11], 'f4')
    rona = (c[:, 0] - c[:, 2]) / np.maximum(c[:, 0] + c[:, 2], 1e-4)
    return np.stack([np.sqrt(np.clip(terang / RENTANG, 0, 1)), np.clip(rona * .5 + .5, 0, 1)], 1)


keluar, a, daftar = [], 0, []
for r in kecil:
    s = slice(a, a + r['n'])
    p, q = ('B', 'B') if r['atap'] else {'1': ('A', 'B'), '2': ('B', 'C'), 'luar': ('B', 'B')}[r['suasana']]
    keluar.append(np.concatenate([sandi(nilai[p][s]), sandi(nilai[q][s])], 1))
    daftar.append(r['n'])
    a += r['n']
# Tiap saluran disimpan berurutan lalu dimampatkan; ukurannya jauh lebih kecil.
# Dibulatkan (terang per 4, rona per 16 dari 255): tidak terlihat bedanya, berkasnya hampir separuh.
LANGKAH = np.array([4, 16, 4, 16], 'f4')
bita = np.clip(np.round(np.concatenate(keluar) * 255 / LANGKAH) * LANGKAH, 0, 255).astype('u1')
open(KELUAR + '/titik.dat', 'wb').write(gzip.compress(bita.T.tobytes(), 9, mtime=0))

# Bayangan di tanah: merah = keadaan A, hijau = B, biru = C.
t = []
for k in 'ABC':
    g = baca('tanah_' + k).mean(2)
    t.append(np.clip(g / np.percentile(g, 80), 0, 1))
Image.fromarray((np.dstack(t) * 255 + .5).astype('u1')[::-1]).save(KELUAR + '/tanah.webp', quality=88)
json.dump({'sidik': info['sidik'], 'rentang': RENTANG, 'titik': daftar}, open(KELUAR + '/cahaya.json', 'w'))
print({f: os.path.getsize(f'{KELUAR}/{f}') // 1024 for f in sorted(os.listdir(KELUAR))})
