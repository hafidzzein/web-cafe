"""Meringankan model hasil pindaian (Poly Haven, CC0) untuk web.
Pakai: blender -b --factory-startup --python alat/model.py -- <folder model>
Keluaran: public/ruang/benda/<bagian>.webp, benda.json, benda.dat (gzip)."""
import gzip, json, os, sys
import bpy
import numpy as np

SUMBER = sys.argv[sys.argv.index('--') + 1]
KELUAR = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', 'public', 'ruang'))
os.makedirs(KELUAR + '/benda', exist_ok=True)
# nama web: (model, objek yang dipakai (None = semua), batas segitiga, ukuran tekstur)
DAFTAR = {
    'pot1': ('potted_plant_01', ['_leaves', '_pot', '_stem'], 5000, 512),
    'pot2': ('potted_plant_02', ['_leaves', '_pot'], 4500, 512),
    'sukulen': ('potted_plant_04', None, 2500, 256),
    'pakis1': ('fern_02', ['_b'], 1400, 512),
    'pakis2': ('fern_02', ['_c'], 1400, 512),
    'semak': ('shrub_02', ['_b'], 2600, 512),
    'croissant': ('croissant', None, 900, 512),
    'kue': ('carrot_cake', None, 2400, 512),
    'buku': ('book_encyclopedia_set_01', None, 1800, 512),
    'vas': ('ceramic_vase_01', None, 900, 256),
    'kursi': ('mid_century_lounge_chair', None, 3600, 512),
}

def gambar_dari(soket):
    """Gambar yang tersambung ke sebuah soket, dicari mundur."""
    antre = [l.from_node for l in soket.links]
    while antre:
        n = antre.pop(0)
        if n.type == 'TEX_IMAGE':
            return n.image
        antre += [l.from_node for i in n.inputs for l in i.links]
    return None

def piksel(img, u):
    k = img.copy()
    k.scale(u, u)
    a = np.empty(u * u * 4, 'f4')
    k.pixels.foreach_get(a)
    return a.reshape(u, u, 4)

bagian, biner, geser = [], [], 0
def tambah(a):
    global geser
    b = a.tobytes()
    b += b'\0' * (-len(b) % 4)
    biner.append(b)
    di = geser
    geser += len(b)
    return di

for nama, (model, pilih, batas, u) in DAFTAR.items():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=os.path.abspath(f'{SUMBER}/{model}/{model}.gltf'))
    obs = [o for o in bpy.data.objects if o.type == 'MESH' and (pilih is None or any(o.name.endswith(p) for p in pilih))]
    assert obs, model
    for o in list(bpy.data.objects):
        if o not in obs and o.type == 'MESH':
            bpy.data.objects.remove(o)
    bpy.ops.object.select_all(action='DESELECT')
    for o in obs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]
    if len(obs) > 1:
        bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True) if not o.parent else None
    total = sum(len(p.vertices) - 2 for p in o.data.polygons)
    if total > batas:
        m = o.modifiers.new('ringan', 'DECIMATE')
        m.ratio = batas / total
        bpy.ops.object.modifier_apply(modifier='ringan')
    me = o.data
    me.calc_loop_triangles()
    mw = np.array(o.matrix_world)
    co = np.array([v.co[:] for v in me.vertices], 'f4') @ mw[:3, :3].T + mw[:3, 3]
    nor = np.array([l.vector[:] for l in me.corner_normals], 'f4') @ mw[:3, :3].T
    nor /= np.maximum(np.linalg.norm(nor, axis=1, keepdims=True), 1e-9)
    uv = np.array([d.uv[:] for d in me.uv_layers[0].data], 'f4')
    # Sumbu Blender (z ke atas) ke sumbu web (y ke atas).
    tukar = lambda a: np.stack([a[:, 0], a[:, 2], -a[:, 1]], 1)
    co, nor = tukar(co), tukar(nor)
    tengah = (co.min(0) + co.max(0)) / 2
    co -= [tengah[0], co[:, 1].min(), tengah[2]]
    for i, mat in enumerate(me.materials):
        tri = [t for t in me.loop_triangles if t.material_index == i]
        if not tri:
            continue
        bsdf = next(n for n in mat.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
        dasar, alfa = gambar_dari(bsdf.inputs['Base Color']), gambar_dari(bsdf.inputs['Alpha'])
        kunci = f'{nama}{i}'
        if dasar:
            a = piksel(dasar, u)
        else:
            a = np.ones((u, u, 4), 'f4') * list(bsdf.inputs['Base Color'].default_value)
        tembus = False
        if alfa:
            al = piksel(alfa, u)
            a[..., 3] = al[..., 3] if alfa == dasar else al[..., 0]
            tembus = bool((a[..., 3] < .5).mean() > .02)
        g = bpy.data.images.new(kunci, u, u, alpha=tembus)
        g.pixels.foreach_set(np.ascontiguousarray(np.clip(a, 0, 1), 'f4').ravel())
        g.file_format = 'WEBP'
        g.filepath_raw = f'{KELUAR}/benda/{kunci}.webp'
        g.save(quality=82)
        loops = np.array([t.loops for t in tri]).ravel()
        vert = np.array([t.vertices for t in tri]).ravel()
        isi = np.concatenate([co[vert], nor[loops], uv[loops]], 1)
        # Titik yang sama dipakai bersama.
        unik, pertama, indeks = np.unique(np.round(isi, 4), axis=0, return_index=True, return_inverse=True)
        isi = isi[pertama]
        indeks = indeks.ravel()
        assert len(isi) < 65536, kunci
        lo, hi = isi[:, :3].min(0), isi[:, :3].max(0)
        ulo, uhi = isi[:, 6:].min(0), isi[:, 6:].max(0)
        pos = ((isi[:, :3] - lo) / np.maximum(hi - lo, 1e-6) * 65535 + .5).astype('u2')
        tex = ((isi[:, 6:] - ulo) / np.maximum(uhi - ulo, 1e-6) * 65535 + .5).astype('u2')
        # Warna rata-rata per titik (dalam warna linear), dipakai Blender menghitung pantulan cahaya.
        px = np.clip((np.mod(isi[:, 6:], 1) * u).astype(int), 0, u - 1)
        srgb = a[px[:, 1], px[:, 0], :3]
        warna = (np.where(srgb <= .04045, srgb / 12.92, ((srgb + .055) / 1.055) ** 2.4) * 255 + .5).astype('u1')
        bagian.append({'kunci': kunci, 'model': nama, 'n': len(isi), 'i': len(indeks), 'tembus': tembus,
                       'lo': lo.tolist(), 'hi': hi.tolist(), 'ulo': ulo.tolist(), 'uhi': uhi.tolist(),
                       'pos': tambah(pos), 'nor': tambah(np.clip(np.round(isi[:, 3:6] * 127), -127, 127).astype('i1')),
                       'uv': tambah(tex), 'warna': tambah(warna), 'indeks': tambah(indeks.astype('u2'))})
        print('BAGIAN', kunci, len(tri), 'segitiga', len(isi), 'titik', 'tembus' if tembus else '')
    ukuran = co.max(0) - co.min(0)
    print('UKURAN', nama, [round(float(x), 2) for x in ukuran])

json.dump(bagian, open(KELUAR + '/benda.json', 'w'), separators=(',', ':'))
open(KELUAR + '/benda.dat', 'wb').write(gzip.compress(b''.join(biner), 9, mtime=0))
print('BERKAS', os.path.getsize(KELUAR + '/benda.dat') // 1024, 'KB')
