"""Menghitung cahaya ruang dengan Blender Cycles.
Pakai: blender -b --factory-startup --python alat/cahaya.py -- <folder kerja> <keadaan A|B|C> [sampel] [ukuran]
A: lantai 1 terbuka dari atas. B: gedung utuh. C: atap dilepas."""
import json, os, sys, time
import bpy
import numpy as np

arg = sys.argv[sys.argv.index('--') + 1:]
KERJA, KEADAAN = arg[0], arg[1]
SAMPEL = int(arg[2]) if len(arg) > 2 else 56
UKURAN = int(arg[3]) if len(arg) > 3 else 2048
info = json.load(open(KERJA + '/bentuk.json'))
TAMAN = json.load(open('src/data/denah.json', encoding='utf8'))['taman']
data = np.fromfile(KERJA + '/bentuk.bin', 'f4').reshape(-1, 14)

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = 'CYCLES'
c = sc.cycles
c.device = 'CPU'
c.samples = SAMPEL
c.max_bounces, c.diffuse_bounces, c.transparent_max_bounces = 7, 5, 24
c.sample_clamp_indirect = 4
c.use_adaptive_sampling = False
sc.render.threads_mode = 'FIXED'
sc.render.threads = 10


def tampak(r):
    if KEADAAN == 'A':
        return r['suasana'] == '1' and not r['atap']
    if KEADAAN == 'C':
        return not (r['atap'] and r['suasana'] == '2')
    return True


def bahan(nama, gambar=None):
    m = bpy.data.materials.new(nama)
    if hasattr(m, 'use_nodes') and not m.node_tree:
        m.use_nodes = True
    t = m.node_tree
    t.nodes.clear()
    out = t.nodes.new('ShaderNodeOutputMaterial')
    if nama in ('kaca', 'gelas'):
        s = t.nodes.new('ShaderNodeBsdfTransparent')
        s.inputs[0].default_value = (.92, .95, .95, 1)
    elif nama == 'nyala':
        s = t.nodes.new('ShaderNodeEmission')
        s.inputs[0].default_value = (1, .74, .42, 1)
        s.inputs[1].default_value = 7
    else:
        s = t.nodes.new('ShaderNodeBsdfDiffuse')
        a = t.nodes.new('ShaderNodeAttribute')
        a.attribute_name = 'warna'
        t.links.new(a.outputs['Color'], s.inputs[0])
        if nama == 'daun':
            tr = t.nodes.new('ShaderNodeBsdfTranslucent')
            t.links.new(a.outputs['Color'], tr.inputs[0])
            mix = t.nodes.new('ShaderNodeMixShader')
            mix.inputs[0].default_value = .35
            t.links.new(s.outputs[0], mix.inputs[1])
            t.links.new(tr.outputs[0], mix.inputs[2])
            s = mix
            # Cahaya menembus sela daun di gambar ranting. Titik kartunya sendiri tetap dihitung.
            uv, g = t.nodes.new('ShaderNodeUVMap'), t.nodes.new('ShaderNodeTexImage')
            uv.uv_map = 'asli'
            g.image = bpy.data.images.load(os.path.abspath('public/ruang/daun.webp'), check_existing=True)
            t.links.new(uv.outputs[0], g.inputs[0])
            jalan, atau, sela, kali = t.nodes.new('ShaderNodeLightPath'), t.nodes.new('ShaderNodeMath'), t.nodes.new('ShaderNodeMath'), t.nodes.new('ShaderNodeMath')
            atau.operation, sela.operation, kali.operation = 'MAXIMUM', 'SUBTRACT', 'MULTIPLY'
            t.links.new(jalan.outputs['Is Shadow Ray'], atau.inputs[0])
            t.links.new(jalan.outputs['Is Diffuse Ray'], atau.inputs[1])
            # Daun asli tipis: sebagian cahaya tetap lolos, jadi bayangannya tidak sepekat papan.
            tipis = t.nodes.new('ShaderNodeMath')
            tipis.operation = 'MULTIPLY'
            tipis.inputs[1].default_value = .6
            t.links.new(g.outputs['Alpha'], tipis.inputs[0])
            sela.inputs[0].default_value = 1
            t.links.new(tipis.outputs[0], sela.inputs[1])
            t.links.new(atau.outputs[0], kali.inputs[0])
            t.links.new(sela.outputs[0], kali.inputs[1])
            bening, akhir = t.nodes.new('ShaderNodeBsdfTransparent'), t.nodes.new('ShaderNodeMixShader')
            t.links.new(kali.outputs[0], akhir.inputs[0])
            t.links.new(s.outputs[0], akhir.inputs[1])
            t.links.new(bening.outputs[0], akhir.inputs[2])
            s = akhir
    t.links.new(s.outputs[0], out.inputs[0])
    if gambar:
        n = t.nodes.new('ShaderNodeTexImage')
        n.image = gambar
        t.nodes.active = n
    return m


def objek(nama, daftar, gambar=None):
    """Satu objek dari beberapa potongan. Urutan titik dijaga supaya hasilnya bisa dikembalikan."""
    if not daftar:
        return None
    d = np.concatenate([data[r['geser']:r['geser'] + r['n']] for r in daftar])
    y = d[:, 1].copy()
    for r, a in zip(daftar, np.cumsum([0] + [r['n'] for r in daftar])):
        if r['dinding'] and ((KEADAAN == 'A' and r['suasana'] == '1') or (KEADAAN == 'C' and r['suasana'] == '2')):
            y[a:a + r['n']] = d[a:a + r['n'], 13]
    n = len(d)
    me = bpy.data.meshes.new(nama)
    me.vertices.add(n)
    me.vertices.foreach_set('co', np.stack([d[:, 0], -d[:, 2], y], 1).ravel())
    me.loops.add(n)
    me.loops.foreach_set('vertex_index', np.arange(n, dtype='i4'))
    me.polygons.add(n // 3)
    me.polygons.foreach_set('loop_start', np.arange(0, n, 3, dtype='i4'))
    jenis = list(dict.fromkeys(r['bahan'] for r in daftar))
    for j in jenis:
        me.materials.append(bahan(j, gambar))
    me.polygons.foreach_set('material_index', np.concatenate([np.full(r['n'] // 3, jenis.index(r['bahan']), 'i4') for r in daftar]))
    me.update(calc_edges=True)
    w = me.attributes.new('warna', 'FLOAT_COLOR', 'CORNER')
    w.data.foreach_set('color', np.concatenate([d[:, 8:11], np.ones((n, 1), 'f4')], 1).ravel())
    uv = me.uv_layers.new(name='peta')
    uv.data.foreach_set('uv', d[:, 11:13].ravel())
    asli = me.uv_layers.new(name='asli')
    asli.data.foreach_set('uv', d[:, 6:8].ravel())
    if len(me.polygons) == n // 3:
        me.normals_split_custom_set(np.stack([d[:, 3], -d[:, 5], d[:, 4]], 1))
    o = bpy.data.objects.new(nama, me)
    sc.collection.objects.link(o)
    return o


# Langit dan matahari pagi
w = bpy.data.worlds.new('langit')
sc.world = w
if not w.node_tree:
    w.use_nodes = True
bg = next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND')
bg.inputs[0].default_value = (.70, .84, 1, 1)
bg.inputs[1].default_value = {'A': .62, 'B': 1.25, 'C': .62}[KEADAAN]
s = bpy.data.lights.new('matahari', 'SUN')
s.energy, s.angle, s.color = {'A': 2.6, 'B': 5, 'C': 2.6}[KEADAAN], .03, (1, .87, .68)
m = bpy.data.objects.new('matahari', s)
from mathutils import Vector
arah = {'A': (-13, 19, 3), 'B': (9, 14, 13), 'C': (-13, 19, 3)}[KEADAAN]
m.rotation_euler = Vector((arah[0], -arah[2], arah[1])).to_track_quat('Z', 'Y').to_euler()
sc.collection.objects.link(m)
if KEADAAN == 'B':
    # Lampu plafon yang tidak terlihat, supaya bagian dalam tidak gelap.
    for x, y, h, wx, wy in [(3.2, 2.4, 2.72, 4, 3), (14.5, 6, 2.72, 5, 7), (13, 11, 2.72, 5, 2.5), (2.6, 11, 2.72, 3.5, 3), (6.2, 8.8, 2.72, 2, 6), (9, 2.8, 2.72, 4, 1.6), (12.9, 1.5, 2.72, 2.4, 2),
                            (4, 3.5, 5.92, 6, 5), (14.6, 1.4, 5.92, 6, 2), (14.5, 6.4, 5.92, 4, 5), (9.2, 11, 5.92, 7, 3), (9, 2, 5.92, 5, 2.5)]:
        a = bpy.data.lights.new('plafon', 'AREA')
        a.shape, a.size, a.size_y, a.energy, a.color = 'RECTANGLE', wx, wy, 7.5 * wx * wy, (1, .90, .76)
        o = bpy.data.objects.new('plafon', a)
        o.location = (x, -y, h)
        sc.collection.objects.link(o)

    # Langit di atas atap kaca taman, dan pantulannya dari samping ke batang pohon.
    x, y, wx, wy = TAMAN['x'], TAMAN['y'], TAMAN['w'], TAMAN['h']
    for h, daya in [(6.2, 22), (3.1, 9)]:
        a = bpy.data.lights.new('taman', 'AREA')
        a.shape, a.size, a.size_y, a.energy, a.color = 'RECTANGLE', wx - .3, wy - .3, daya * wx * wy, (.93, .97, 1)
        o = bpy.data.objects.new('taman', a)
        o.location = (x + wx / 2, -(y + wy / 2), h)
        sc.collection.objects.link(o)

ada = [r for r in info['daftar'] if tampak(r)]
kecil = lambda r: not r['peta'] and r['bahan'] not in ('kaca', 'gelas', 'nyala')
target = {}
for q in ('1', '2'):
    if (KEADAAN == 'A' and q == '2') or (KEADAAN == 'C' and q == '1'):
        continue
    img = bpy.data.images.new('peta' + q, UKURAN, UKURAN, float_buffer=True, alpha=False)
    img.colorspace_settings.name = 'Non-Color'
    target['peta' + q] = (objek('peta' + q, [r for r in ada if r['peta'] and r['suasana'] == q], img), img)
target['titik'] = (objek('titik', [r for r in ada if kecil(r)]), None)
objek('lain', [r for r in ada if not kecil(r) and not (r['peta'] and 'peta' + r['suasana'] in target)])

# Tanah di sekeliling gedung, untuk bayangan
me = bpy.data.meshes.new('tanah')
me.from_pydata([(-16, 19, -.325), (34, 19, -.325), (34, -31, -.325), (-16, -31, -.325)], [], [(3, 2, 1, 0)])
uv = me.uv_layers.new(name='peta')
for i, k in enumerate([(0, 1), (1, 1), (1, 0), (0, 0)][::-1]):
    uv.data[i].uv = k
gt = bpy.data.images.new('tanah', 768, 768, float_buffer=True, alpha=False)
gt.colorspace_settings.name = 'Non-Color'
mt = bpy.data.materials.new('tanah')
if not mt.node_tree:
    mt.use_nodes = True
nt = mt.node_tree
nt.nodes.clear()
o1, b1, i1 = nt.nodes.new('ShaderNodeOutputMaterial'), nt.nodes.new('ShaderNodeBsdfDiffuse'), nt.nodes.new('ShaderNodeTexImage')
b1.inputs[0].default_value = (.62, .68, .70, 1)
nt.links.new(b1.outputs[0], o1.inputs[0])
i1.image = gt
nt.nodes.active = i1
me.materials.append(mt)
tn = bpy.data.objects.new('tanah', me)
sc.collection.objects.link(tn)
target['tanah'] = (tn, gt)


def bersihkan(img):
    """Menghilangkan bintik dengan OpenImageDenoise lewat compositor."""
    n = img.size[0]
    sc.render.resolution_x = sc.render.resolution_y = n
    sc.render.resolution_percentage = 100
    ng = bpy.data.node_groups.new('bersih', 'CompositorNodeTree')
    ng.interface.new_socket('Image', in_out='OUTPUT', socket_type='NodeSocketColor')
    a, b, z = ng.nodes.new('CompositorNodeImage'), ng.nodes.new('CompositorNodeDenoise'), ng.nodes.new('NodeGroupOutput')
    a.image = img
    ng.links.new(a.outputs[0], b.inputs[0])
    ng.links.new(b.outputs[0], z.inputs[0])
    sc.compositing_node_group = ng
    sc.render.use_compositing = True
    cam = bpy.data.objects.new('k', bpy.data.cameras.new('k'))
    sc.collection.objects.link(cam)
    sc.camera = cam
    lama = (c.samples, {o: o.hide_render for o in sc.objects})
    for o in sc.objects:
        o.hide_render = True
    c.samples = 1
    sc.view_settings.view_transform = 'Raw'
    im = sc.render.image_settings
    im.file_format, im.color_mode, im.color_depth = 'OPEN_EXR', 'RGB', '32'
    f = f'{KERJA}/{img.name}_{KEADAAN}.exr'
    sc.render.filepath = f
    bpy.ops.render.render(write_still=True)
    c.samples = lama[0]
    for o, h in lama[1].items():
        o.hide_render = h
    h = bpy.data.images.load(f)
    h.colorspace_settings.name = 'Non-Color'
    return h


bk = sc.render.bake
bk.use_pass_direct = bk.use_pass_indirect = True
bk.use_pass_color = False
bk.margin = 3
for nama, (o, img) in target.items():
    t0 = time.time()
    bpy.ops.object.select_all(action='DESELECT')
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    if img:
        bk.target = 'IMAGE_TEXTURES'
        o.data.uv_layers.active = o.data.uv_layers['peta']
    else:
        bk.target = 'VERTEX_COLORS'
        c.samples = SAMPEL * 2
        a = o.data.attributes.new('hasil', 'FLOAT_COLOR', 'CORNER')
        o.data.attributes.active_color = a
    bpy.ops.object.bake(type='DIFFUSE')
    c.samples = SAMPEL
    if img:
        img.update()
        b = bersihkan(img)
        hasil = np.empty(b.size[0] * b.size[1] * b.channels, 'f4')
        b.pixels.foreach_get(hasil)
        hasil = hasil.reshape(b.size[1], b.size[0], -1)[:, :, :3]
    else:
        at = o.data.attributes['hasil']
        hasil = np.empty(len(at.data) * 4, 'f4')
        at.data.foreach_get('color', hasil)
        hasil = hasil.reshape(-1, 4)[:, :3]
    np.save(f'{KERJA}/{nama}_{KEADAAN}.npy', hasil.astype('f2'))
    print('JADI', nama, KEADAAN, hasil.shape, 'rata', hasil.mean(0).round(3), 'p50/95/99', np.percentile(hasil, [50, 95, 99]).round(3), f'{time.time() - t0:.0f}s', flush=True)
