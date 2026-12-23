"""Membuat tekstur bahan yang bisa disambung tanpa garis. Jalankan: python alat/tekstur.py"""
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
    Image.fromarray((np.clip(rgb, 0, 1) * 255).astype('uint8')).save(os.path.join(KELUAR, nama), quality=mutu)


def normal(t, kuat):
    gx = (np.roll(t, -1, 1) - np.roll(t, 1, 1)) * kuat
    gy = (np.roll(t, -1, 0) - np.roll(t, 1, 0)) * kuat
    n = np.dstack([-gx, gy, np.ones_like(t)])
    return n / np.linalg.norm(n, axis=2, keepdims=True) * .5 + .5


def serat(n):
    """Serat kayu mendatar: urat besar yang melengkung dan pori halus."""
    lengkung = derau(n, 3, 5) * 9
    y = np.arange(n)[:, None] + lengkung
    urat = np.zeros((n, n))
    for i, f in enumerate((9, 17, 31, 54)):
        urat += np.sin(2 * np.pi * f * y / n + derau(n, 2, 6) * 1.5 + i) / (i + 1.5)
    pori = derau(n, 10, 300, .3)
    return urat * .35 + derau(n, 4, 60) * .5, pori


def warnai(v, gelap, terang):
    v = np.clip(v, 0, 1)[..., None]
    return np.array(gelap) * (1 - v) + np.array(terang) * v


n = 1024
u, p = serat(n)
simpan('kayu.jpg', warnai(.62 + u * .17 - np.clip(p, 0.6, 3) * .06 + .04, (.60, .50, .40), (1, .97, .93)))

# Papan lantai: 12 baris, tiap papan 1/2 lebar, setiap papan memotong serat di tempat berbeda.
baris, tinggi = 12, np.zeros((n, n))
warna = np.zeros((n, n, 3))
batas = np.linspace(0, n, baris + 1).astype(int)
for i in range(baris):
    a, b = batas[i], batas[i + 1]
    geser = (i * 377) % n
    for j in range(2):
        x = (np.arange(n // 2) + geser + j * n // 2) % n
        potong = np.roll(np.roll(u, R.integers(n), 0), R.integers(n), 1)[a:b, :n // 2]
        pp = np.roll(p, R.integers(n), 0)[a:b, :n // 2]
        nada = R.uniform(-.13, .1)
        w = warnai(.68 + potong * .14 - np.clip(pp, .6, 3) * .05 + nada, (.60, .50, .40), (1, .96, .91))
        warna[a:b, x] = w * np.array([1, R.uniform(.97, 1), R.uniform(.92, 1)])
        t = np.zeros((b - a, n // 2)) + potong * .05
        for k, s in enumerate((-1.0, -.4)):
            t[k, :] = t[-1 - k, :] = s
            t[:, k] = t[:, -1 - k] = s
        tinggi[a:b, x] = t
sela = tinggi < -.35
warna[sela] *= .45
simpan('lantai.jpg', warna)
simpan('lantai_n.jpg', normal(tinggi, .9), 88)

# Kain tenun
n = 512
y, x = np.mgrid[0:n, 0:n]
k = 2 * np.pi * 48 / n
tenun = np.where(((x * 48 // n) + (y * 48 // n)) % 2 == 0, np.abs(np.sin(k * y / 2)), np.abs(np.sin(k * x / 2)))
v = .78 + tenun * .2 + derau(n, 20, 20) * .03
simpan('kain.jpg', np.dstack([v, v, v]))
simpan('kain_n.jpg', normal(tenun, 1.1))

# Plester dinding: hampir rata
v = .955 + derau(n, 5, 5) * .012 + derau(n, 90, 90) * .01
simpan('plester.jpg', np.dstack([v, v, v * .995]))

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
simpan('batu.jpg', v)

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
simpan('ubin.jpg', v)
simpan('ubin_n.jpg', normal(t + awan * .12, 1.0))
print({f: os.path.getsize(os.path.join(KELUAR, f)) // 1024 for f in sorted(os.listdir(KELUAR)) if f.endswith('.jpg')})
