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
kecil = [r for r in info['daftar'] if not r['peta'] and r['bahan'] not in ('kaca', 'gelas', 'nyala')]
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


data = np.fromfile(KERJA + '/bentuk.bin', 'f4').reshape(-1, 14)


def haluskan(r, c):
    """Menghapus pola segitiga dari hitungan per titik. Bentuknya tidak diubah."""
    d = data[r['geser']:r['geser'] + r['n']]
    p, nm = d[:, :3], d[:, 3:6]
    # Titik yang sama letak dan arahnya mendapat terang yang sama.
    kunci = np.concatenate([np.round(p * 2000), np.round(nm * 8)], 1).astype('i4')
    _, ke = np.unique(kunci, axis=0, return_inverse=True)
    ke = ke.ravel()
    banyak = np.bincount(ke).astype('f4')[:, None]
    rata = lambda v: np.stack([np.bincount(ke, v[:, i]) for i in range(3)], 1).astype('f4') / banyak
    u = rata(c)
    if r['bahan'] in ('kulit', 'kain'):  # bantal: diratakan juga dengan tetangganya
        t = ke.reshape(-1, 3)
        dari, tuju = t[:, [0, 1, 2, 1, 2, 0]].ravel(), t[:, [1, 2, 0, 0, 1, 2]].ravel()
        n = np.bincount(tuju, minlength=len(u)).astype('f4')[:, None]
        for _ in range(3):
            g = np.stack([np.bincount(tuju, u[dari, i], len(u)) for i in range(3)], 1).astype('f4')
            u = u * .4 + g / np.maximum(n, 1) * .6
    c = u[ke]
    # Bidang persegi yang lebar: perubahan terangnya dibuat lurus, supaya garis diagonalnya hilang.
    if r['n'] % 6 == 0:
        q, kq, cq = p.reshape(-1, 6, 3), ke.reshape(-1, 6), c.reshape(-1, 6, 3)
        datar = np.abs(nm.reshape(-1, 6, 3) - nm.reshape(-1, 6, 3)[:, :1]).max((1, 2)) < 1e-3
        # Urutan three.js: a b d, b c d
        pola = (np.abs(q[:, 1] - q[:, 3]).max(1) < 1e-5) & (np.abs(q[:, 2] - q[:, 5]).max(1) < 1e-5)
        luas = np.linalg.norm(np.cross(q[:, 1] - q[:, 0], q[:, 2] - q[:, 0]), axis=1)
        i = np.flatnonzero(datar & pola & (luas > .02))
        e = (cq[i, 0] + cq[i, 4] - cq[i, 1] - cq[i, 2]) / 4
        for k, tanda in zip(range(6), (-1, 1, 1, 1, -1, 1)):
            cq[i, k] += tanda * e
        c = np.maximum(cq.reshape(-1, 3), 0)
    return c


a = 0
for r in kecil:
    for k in 'ABC':
        nilai[k][a:a + r['n']] = haluskan(r, nilai[k][a:a + r['n']])
    a += r['n']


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
