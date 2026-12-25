"""Mengemas bentuk dan gambar dari Blender menjadi berkas ringan untuk web. Dipakai model.py dan orang.py."""
import gzip, json, os
import bpy
import numpy as np

KELUAR = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', 'public', 'ruang'))
os.makedirs(KELUAR + '/benda', exist_ok=True)


def piksel(img, u):
    """Isi gambar dalam u x u, tanpa mengubah aslinya."""
    k = img.copy()
    k.scale(u, u)
    a = np.empty(u * u * 4, 'f4')
    k.pixels.foreach_get(a)
    return a.reshape(u, u, 4)


def ke_web(a):
    """Sumbu Blender (z ke atas) ke sumbu web (y ke atas)."""
    return np.stack([a[:, 0], a[:, 2], -a[:, 1]], 1)


class Wadah:
    def __init__(self):
        self.bagian, self.biner, self.geser = [], [], 0

    def _tambah(self, a):
        b = a.tobytes()
        b += b'\0' * (-len(b) % 4)
        self.biner.append(b)
        di = self.geser
        self.geser += len(b)
        return di

    def gambar(self, kunci, a, tembus, mutu=82):
        u = len(a)
        g = bpy.data.images.new(kunci, u, u, alpha=tembus)
        g.pixels.foreach_set(np.ascontiguousarray(np.clip(a, 0, 1), 'f4').ravel())
        g.file_format = 'WEBP'
        g.filepath_raw = f'{KELUAR}/benda/{kunci}.webp'
        g.save(quality=mutu)

    def bentuk(self, kunci, model, co, nor, uv, a, tembus):
        """co, nor, uv: satu baris per sudut segitiga. a: gambarnya, untuk warna rata-rata tiap titik."""
        isi = np.concatenate([co, nor, uv], 1)
        # Titik yang sama dipakai bersama.
        _, pertama, indeks = np.unique(np.round(isi, 4), axis=0, return_index=True, return_inverse=True)
        isi, indeks, u = isi[pertama], indeks.ravel(), len(a)
        assert len(isi) < 65536, kunci
        lo, hi = isi[:, :3].min(0), isi[:, :3].max(0)
        ulo, uhi = isi[:, 6:].min(0), isi[:, 6:].max(0)
        pos = ((isi[:, :3] - lo) / np.maximum(hi - lo, 1e-6) * 65535 + .5).astype('u2')
        tex = ((isi[:, 6:] - ulo) / np.maximum(uhi - ulo, 1e-6) * 65535 + .5).astype('u2')
        # Warna rata-rata per titik (dalam warna linear), dipakai Blender menghitung pantulan cahaya.
        px = np.clip((np.mod(isi[:, 6:], 1) * u).astype(int), 0, u - 1)
        srgb = a[px[:, 1], px[:, 0], :3]
        warna = (np.where(srgb <= .04045, srgb / 12.92, ((srgb + .055) / 1.055) ** 2.4) * 255 + .5).astype('u1')
        self.bagian.append({'kunci': kunci, 'model': model, 'n': len(isi), 'i': len(indeks), 'tembus': tembus,
                            'lo': lo.tolist(), 'hi': hi.tolist(), 'ulo': ulo.tolist(), 'uhi': uhi.tolist(),
                            'pos': self._tambah(pos), 'nor': self._tambah(np.clip(np.round(isi[:, 3:6] * 127), -127, 127).astype('i1')),
                            'uv': self._tambah(tex), 'warna': self._tambah(warna), 'indeks': self._tambah(indeks.astype('u2'))})
        print('BAGIAN', kunci, len(indeks) // 3, 'segitiga', len(isi), 'titik', 'tembus' if tembus else '')

    def simpan(self, nama):
        json.dump(self.bagian, open(f'{KELUAR}/{nama}.json', 'w'), separators=(',', ':'))
        open(f'{KELUAR}/{nama}.dat', 'wb').write(gzip.compress(b''.join(self.biner), 9, mtime=0))
        print('BERKAS', nama, os.path.getsize(f'{KELUAR}/{nama}.dat') // 1024, 'KB')
