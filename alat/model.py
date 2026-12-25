"""Meringankan model hasil pindaian (Poly Haven, CC0) untuk web.
Pakai: blender -b --factory-startup --python alat/model.py -- <folder model>
Keluaran: public/ruang/benda/<bagian>.webp, benda.json, benda.dat (gzip)."""
import os, sys
import bpy
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from wadah import ke_web, piksel, Wadah

SUMBER = sys.argv[sys.argv.index('--') + 1]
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
    'kursilipat': ('outdoor_table_chair_set_01', ['_chair_01'], 1900, 512),
    'papan': ('standing_chalkboard_01', None, 1100, 512),
    'talenan': ('wooden_cutting_board', None, 420, 256),
    'lemon': ('lemon', None, 260, 256),
    'pisang': ('bananas', ['_bunch'], 1300, 256),
    'keranjang': ('wicker_basket_01', None, 3600, 512),
    'kuestroberi': ('strawberry_chocolate_cake', None, 2200, 512),
    'vas2': ('ceramic_vase_04', None, 1200, 256),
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

w = Wadah()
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
    if nama == 'kursilipat':
        o.rotation_mode = 'XYZ'
        o.rotation_euler = (0, 0, 0)  # di sumbernya berdiri miring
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
    co, nor = ke_web(co), ke_web(nor)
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
        w.gambar(kunci, a, tembus)
        loops = np.array([t.loops for t in tri]).ravel()
        vert = np.array([t.vertices for t in tri]).ravel()
        w.bentuk(kunci, nama, co[vert], nor[loops], uv[loops], a, tembus)
    ukuran = co.max(0) - co.min(0)
    print('UKURAN', nama, [round(float(x), 2) for x in ukuran])

w.simpan('benda')
