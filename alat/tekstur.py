"""Membuat tekstur teraso dan ubin yang bisa disambung tanpa garis. Jalankan: python alat/tekstur.py
Permukaan lainnya (kayu, lantai, kulit, kain, plester, paving) berasal dari pindaian: alat/permukaan.py."""
import os
import numpy as np
from PIL import Image

KELUAR = os.path.join(os.path.dirname(__file__), '..', 'public', 'ruang')
R = np.random.default_rng(11)


def derau(n, fx, fy, pangkat=1.0):
    """Derau halus yang berulang sempurna. fx dan fy: lebar pita frekuensi per arah."""
    f = np.fft.fft2(R.standard_normal((n, n)))
    ky, kx = np.meshgrid(np.fft.fftfreq(n) * n, np.fft.fftfreq(n) * n, indexing='ij')
    k = np.sqrt((kx / fx) ** 2 + (ky / fy) ** 2)
    d = np.fft.ifft2(f * np.exp(-k ** 2 / 2) / (1 + k) ** pangkat).real
    d -= d.mean()
    return d / d.std()


def simpan(nama, rgb, mutu=86):
    Image.fromarray((np.clip(rgb, 0, 1) * 255).astype('uint8')).save(os.path.join(KELUAR, nama), quality=mutu, method=6)


def normal(t, kuat):
    gx = (np.roll(t, -1, 1) - np.roll(t, 1, 1)) * kuat
    gy = (np.roll(t, -1, 0) - np.roll(t, 1, 0)) * kuat
    n = np.dstack([-gx, gy, np.ones_like(t)])
    return n / np.linalg.norm(n, axis=2, keepdims=True) * .5 + .5


# Teraso
n = 1024
v = np.ones((n, n, 3)) * np.array([.9, .9, .88]) + (derau(n, 120, 120) * .015)[..., None]
palet = np.array([[.62, .64, .63], [.80, .72, .60], [.98, .98, .96], [.50, .55, .56], [.76, .80, .78]])
yy, xx = np.mgrid[0:n, 0:n]
for _ in range(900):
    cx, cy, r, a = R.uniform(0, n), R.uniform(0, n), R.gamma(3, 2.6) + 2, R.uniform(0, 3.14)
    dx, dy = (xx - cx + n / 2) % n - n / 2, (yy - cy + n / 2) % n - n / 2
    q, s = dx * np.cos(a) + dy * np.sin(a), -dx * np.sin(a) + dy * np.cos(a)
    sudut = np.arctan2(s, q)
    m = np.hypot(q, s * 1.6) < r * (1 + .22 * np.sin(3 * sudut + a * 5) + .14 * np.sin(5 * sudut + a))
    v[m] = palet[R.integers(5)] * R.uniform(.92, 1.04)
simpan('batu.webp', v)

# Ubin dinding 10 x 10 cm, sedikit berbeda nada
n, ub = 1024, 10
v, t = np.ones((n, n, 3)), np.zeros((n, n))
b = np.linspace(0, n, ub + 1).astype(int)
awan = derau(n, 14, 14)
for i in range(ub):
    for j in range(ub):
        s = (slice(b[i], b[i + 1]), slice(b[j], b[j + 1]))
        v[s] = np.array([1, 1, 1]) * R.uniform(.74, 1) * np.array([R.uniform(.93, 1), 1, R.uniform(.95, 1)])
        ti = np.ones(t[s].shape)
        for k, h in enumerate((0, .1, .5, .8)):
            ti[k, :] = ti[-1 - k, :] = np.minimum(ti[k, :], h)
            ti[:, k] = ti[:, -1 - k] = np.minimum(ti[:, k], h)
        t[s] = ti
v *= (1 + awan * .05)[..., None]
v[t < .3] = (.86, .86, .83)
simpan('ubin.webp', v)
simpan('ubin_n.webp', normal(t + awan * .12, 1.0))
print({f: os.path.getsize(os.path.join(KELUAR, f)) // 1024 for f in sorted(os.listdir(KELUAR)) if f.endswith('.webp')})
