"""Foto 360 derajat (HDR Poly Haven, CC0) jadi latar di luar jendela.
Pakai: blender -b --factory-startup --python alat/langit.py -- <berkas .hdr>"""
import os, sys
import bpy
import numpy as np

sumber = os.path.abspath(sys.argv[sys.argv.index('--') + 1])
keluar = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', 'public', 'ruang', 'langit.webp'))
img = bpy.data.images.load(sumber)
img.scale(2048, 1024)
a = np.empty(2048 * 1024 * 4, 'f4')
img.pixels.foreach_get(a)
a = a.reshape(1024, 2048, 4)[..., :3]
terang = a @ np.array([.3, .59, .11], 'f4')
a = a * (.42 / np.median(terang))
# Bagian yang sangat terang dirapatkan, lalu sedikit dipucatkan seperti dilihat dari dalam ruangan.
a = a * (1 + a / 9) / (1 + a)
a = np.where(a <= .0031308, a * 12.92, 1.055 * np.clip(a, .0031308, None) ** (1 / 2.4) - .055)
a = a * .9 + .1
out = bpy.data.images.new('langit', 2048, 1024, alpha=False)
out.pixels.foreach_set(np.ascontiguousarray(np.dstack([np.clip(a, 0, 1), np.ones((1024, 2048))]), 'f4').ravel())
out.file_format = 'WEBP'
out.filepath_raw = keluar
out.save(quality=80)
print('LANGIT', os.path.getsize(keluar) // 1024, 'KB')
