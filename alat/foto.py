"""Memotong foto menu jadi persegi 800 px. Pakai: python alat/foto.py <folder foto asli>"""
import os, sys
from PIL import Image, ImageOps

# Titik tengah potongan (0-1) untuk foto yang pokoknya tidak di tengah.
TENGAH = {'jus-jambu': (.68, .5), 'susu-kedelai-jahe': (.28, .5), 'gado-gado': (.55, .5)}
for f in os.listdir(sys.argv[1]):
    nama = f.rsplit('.', 1)[0]
    g = ImageOps.exif_transpose(Image.open(os.path.join(sys.argv[1], f))).convert('RGB')
    ImageOps.fit(g, (800, 800), Image.LANCZOS, centering=TENGAH.get(nama, (.5, .5))).save(f'public/menu/{nama}.webp', quality=82, method=6)
    print(nama, g.size, os.path.getsize(f'public/menu/{nama}.webp') // 1024, 'KB')
