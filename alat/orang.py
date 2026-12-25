"""Mendudukkan avatar Microsoft Rocketbox (lisensi MIT) di kursi cafe dan meringankannya untuk web.
Pakai: blender -b --factory-startup --python alat/orang.py -- <folder rocketbox> [<folder gambar pratinjau> [<nama,nama>]]
Keluaran: public/ruang/benda/<bagian>.webp, orang.json, orang.dat (gzip)."""
import math, os, sys
import bpy
import numpy as np
from mathutils import Matrix, Vector
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from wadah import ke_web, piksel, Wadah

arg = sys.argv[sys.argv.index('--') + 1:]
SUMBER = os.path.abspath(arg[0])
LIHAT = os.path.abspath(arg[1]) if len(arg) > 1 else None
HANYA = arg[2].split(',') if len(arg) > 2 else None

# nama web: (avatar, sikap, frame gerak)
# ketik = dua tangan di laptop, baca = tangan di buku atau dekat cangkir, barista = berdiri di belakang bar.
DAFTAR = {
    'ketik1': ('Female_Adult_06', 'ketik', 60),
    'ketik2': ('Male_Adult_09', 'ketik', 200),
    'ketik3': ('Female_Adult_08', 'ketik', 420),
    'ketik4': ('Male_Adult_17', 'ketik', 120),
    'ketik5': ('Female_Adult_09', 'ketik', 300),
    'baca1': ('Male_Adult_02', 'baca', 330),
    'baca2': ('Female_Adult_14', 'baca', 500),
    'baca3': ('Female_Adult_06', 'baca', 240),
    'barista': ('Male_Adult_20', 'barista', 1),
}
DUDUKAN = 0.45  # tinggi bantalan setelah tertekan
BATAS = {'body': 1700, 'head': 1500, 'opacity': 340}


def segarkan():
    bpy.context.view_layer.update()


class Tubuh:
    def __init__(self, avatar, sikap, frame):
        bpy.ops.wm.read_factory_settings(use_empty=True)
        self.wanita = avatar.startswith('F')  # bahunya lebih pendek, jadi condong sedikit lebih maju
        d = f'{SUMBER}/{avatar}'
        bpy.ops.import_scene.fbx(filepath=f'{d}/{avatar}.fbx')
        self.r = next(o for o in bpy.data.objects if o.type == 'ARMATURE')
        self.b = next(o for o in bpy.data.objects if o.type == 'MESH')
        self.gambar = {}
        for m in self.b.data.materials:
            m.name = m.name.rsplit('_', 1)[1]
            f = next(x for x in os.listdir(d) if x.endswith(f'_{m.name}_color.tga'))
            self.gambar[m.name] = bpy.data.images.load(f'{d}/{f}')
        self.r.animation_data_clear()
        segarkan()
        self.telapak = {s: (self.r.matrix_world @ self.r.pose.bones[f'Bip01 {s} Foot'].matrix).to_quaternion() for s in 'LR'}
        if sikap != 'barista':
            self.tiru(f"{SUMBER}/gerak/{'f' if avatar.startswith('F') else 'm'}_sit_table_idle_neutral_01.max.fbx", frame)
        getattr(self, sikap)()

    def tiru(self, berkas, frame):
        """Menyalin arah tiap tulang dari gerak duduk. Panjang tulangnya tetap milik avatar."""
        sudah = set(bpy.data.objects)
        bpy.ops.import_scene.fbx(filepath=berkas)
        baru = [o for o in bpy.data.objects if o not in sudah]
        g = next(o for o in baru if o.type == 'ARMATURE')
        bpy.context.scene.frame_set(frame)
        segarkan()
        arah = {pb.name: (g.matrix_world @ pb.matrix).to_quaternion() for pb in g.pose.bones}
        for o in baru:
            bpy.data.objects.remove(o)
        for pb in self.r.pose.bones:  # induk selalu lebih dulu
            if pb.name in arah:
                self.arahkan(pb.name, arah[pb.name])

    def di(self, n):
        return self.r.matrix_world @ self.r.pose.bones['Bip01 ' + n].head

    def arahkan(self, nama, q):
        pb = self.r.pose.bones[nama]
        m = self.r.matrix_world @ pb.matrix
        pb.matrix = self.r.matrix_world.inverted() @ Matrix.LocRotScale(m.to_translation(), q, m.to_scale())
        segarkan()

    def putar(self, n, q):
        pb = self.r.pose.bones['Bip01 ' + n]
        self.arahkan(pb.name, q @ (self.r.matrix_world @ pb.matrix).to_quaternion())

    def tunduk(self, n, derajat):
        """Positif = condong ke depan (depan = -y)."""
        self.putar(n, Matrix.Rotation(math.radians(derajat), 4, 'X').to_quaternion())

    def raih(self, atas, bawah, ujung, tujuan, siku):
        """Dua ruas (lengan atau kaki) ditekuk supaya ujungnya tepat di tujuan. siku = arah tekukan."""
        a, b, c, t = self.di(atas), self.di(bawah), self.di(ujung), Vector(tujuan)
        p, q = (b - a).length, (c - b).length
        arah = t - a
        j = min(arah.length, (p + q) * .995)
        arah.normalize()
        s = Vector(siku)
        s = (s - arah * s.dot(arah)).normalized()
        k = (p * p + j * j - q * q) / (2 * p * j)
        titik = a + arah * p * k + s * p * math.sqrt(max(0, 1 - k * k))
        self.putar(atas, (b - a).rotation_difference(titik - a))
        self.putar(bawah, (self.di(ujung) - self.di(bawah)).rotation_difference(a + arah * j - self.di(bawah)))

    def tangan(self, s, tujuan, siku, jari, tapak=(0, 0, -1)):
        """Tangan di tujuan, jari menunjuk ke arah `jari`, telapak menghadap `tapak`."""
        self.raih(f'{s} UpperArm', f'{s} Forearm', f'{s} Hand', tujuan, siku)
        h, tengah, telunjuk, kelingking = (self.di(f'{s} {n}') for n in ('Hand', 'Finger2', 'Finger1', 'Finger4'))
        x = (tengah - h).normalized()
        z = x.cross(telunjuk - kelingking).normalized() * (1 if s == 'L' else -1)
        def sumbu(x, z):
            x = Vector(x).normalized()
            z = Vector(z)
            z = (z - x * z.dot(x)).normalized()
            return Matrix((x, z.cross(x), z)).transposed()
        self.putar(f'{s} Hand', (sumbu(jari, tapak) @ sumbu(x, z).transposed()).to_quaternion())

    def kaki(self, buka=.11, maju=.40, selisih=.05):
        for s, a in (('L', 1), ('R', -1)):
            self.raih(f'{s} Thigh', f'{s} Calf', f'{s} Foot', (a * buka, -maju - a * selisih, .098), (a * .12, -1, .6))
            self.arahkan(f'Bip01 {s} Foot', self.telapak[s])

    def duduk(self, condong, tunduk):
        self.r.location.z += DUDUKAN + .095 - self.di('Pelvis').z
        self.r.location.y += .015 - self.di('Pelvis').y
        self.r.location.x -= self.di('Pelvis').x
        segarkan()
        self.tunduk('Spine', condong)
        self.tunduk('Neck', tunduk * .4)
        self.tunduk('Head', tunduk * .6)
        self.kaki()

    def ketik(self):
        self.duduk(16 if self.wanita else 9, 14)
        for s, a in (('L', 1), ('R', -1)):
            self.tangan(s, (a * .105, -.415, .805), (a * .75, .35, -1), (-a * .16, -1, -.10))

    def baca(self):
        self.duduk(13 if self.wanita else 6, 12)
        self.tangan('L', (.17, -.40, .79), (.9, .2, -1), (-.45, -1, -.02))
        self.tangan('R', (-.15, -.42, .79), (-.9, .2, -1), (.35, -1, -.02))

    def barista(self):
        self.tunduk('Spine1', 7)
        self.tunduk('Neck', 8)
        self.tunduk('Head', 10)
        self.tangan('L', (.17, -.33, 1.115), (.8, .4, -1), (-.4, -1, -.05))
        self.tangan('R', (-.17, -.31, 1.115), (-.8, .4, -1), (.3, -1, -.05))

    def jadikan(self, celemek):
        """Membekukan sikap, meringankan tiap bagian, dan mengembalikan bagian per bahan."""
        bpy.context.view_layer.objects.active = self.b
        self.b.select_set(True)
        for m in list(self.b.modifiers):
            bpy.ops.object.modifier_apply(modifier=m.name)
        self.b.parent, dunia = None, self.b.matrix_world.copy()
        self.b.matrix_world = dunia
        bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
        bpy.ops.object.mode_set(mode='EDIT')
        bpy.ops.mesh.select_all(action='SELECT')
        bpy.ops.mesh.separate(type='MATERIAL')
        bpy.ops.object.mode_set(mode='OBJECT')
        hasil = []
        for o in [o for o in bpy.data.objects if o.type == 'MESH']:
            nama = o.data.materials[o.data.polygons[0].material_index].name
            if celemek and nama == 'body':
                hasil.append(('celemek', self.celemek(o)))
            n = sum(len(p.vertices) - 2 for p in o.data.polygons)
            if n > BATAS[nama]:
                bpy.context.view_layer.objects.active = o
                m = o.modifiers.new('ringan', 'DECIMATE')
                m.ratio = BATAS[nama] / n
                bpy.ops.object.modifier_apply(modifier='ringan')
            hasil.append((nama, o))
        return hasil

    def celemek(self, o):
        """Kain celemek: kisi-kisi yang menempel di sisi depan badan lalu menggantung lurus dari pinggang."""
        from mathutils.bvhtree import BVHTree
        pohon = BVHTree.FromPolygons([v.co[:] for v in o.data.vertices], [p.vertices[:] for p in o.data.polygons])
        zs, us = np.linspace(1.36, .50, 24), np.linspace(-1, 1, 15)
        lebar = np.interp(zs, [.5, 1.02, 1.14, 1.36], [.215, .205, .125, .105])
        y = np.full((24, 15), np.nan)
        for i, z in enumerate(zs):
            for j, u in enumerate(us):
                kena = pohon.ray_cast(Vector((u * lebar[i], .0, z)), Vector((0, -1, 0)), .22)[0]
                if kena:
                    y[i, j] = kena.y
        y = np.where(np.isnan(y), np.nanmax(y, axis=0, keepdims=True), y)
        pinggang = int(np.argmin(abs(zs - 1.0)))
        for i in range(pinggang, 24):
            y[i] = np.minimum(y[i], y[i - 1])
        for _ in range(3):
            halus = y.copy()
            halus[1:-1] = (y[:-2] + 2 * y[1:-1] + y[2:]) / 4
            halus[:, 1:-1] = (halus[:, :-2] + 2 * halus[:, 1:-1] + halus[:, 2:]) / 4
            y = np.minimum(halus, y + .004)
        lipat = np.clip((1.0 - zs) / .5, 0, 1)[:, None] * np.sin(us * 7)[None] * .006
        titik = [(u * lebar[i], y[i, j] - .014 + lipat[i, j], z) for i, z in enumerate(zs) for j, u in enumerate(us)]
        sisi = [(i * 15 + j, (i + 1) * 15 + j, (i + 1) * 15 + j + 1, i * 15 + j + 1) for i in range(23) for j in range(14)]
        me = bpy.data.meshes.new('celemek')
        me.from_pydata(titik, [], sisi)
        me.uv_layers.new()
        me.materials.append(bpy.data.materials.new('celemek'))
        me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
        k = bpy.data.objects.new('celemek', me)
        bpy.context.collection.objects.link(k)
        bpy.context.view_layer.objects.active = k
        m = k.modifiers.new('tebal', 'SOLIDIFY')
        m.thickness = .005
        bpy.ops.object.modifier_apply(modifier='tebal')
        return k


def ganti_baju(a, bagian):
    """Orang yang sama dengan kerudung merah muda dan baju biru, supaya tidak terlihat kembar. Kulit dibiarkan."""
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    terang = a[..., :3].mean(-1)
    if bagian == 'body':
        kain, warna = np.clip((.10 - (r - g)) / .05, 0, 1) * np.clip((terang - .04) / .05, 0, 1), np.array([.80, 1.0, 1.32])
    else:
        jenuh = a[..., :3].max(-1) - a[..., :3].min(-1)
        kain, warna = np.clip((.14 - jenuh) / .05, 0, 1) * np.clip((terang - .3) / .1, 0, 1), np.array([.86, .62, .60])
    a[..., :3] += (terang[..., None] * warna - a[..., :3]) * kain[..., None]


def isi_sudut(o):
    me = o.data
    me.calc_loop_triangles()
    vert = np.array([t.vertices[:] for t in me.loop_triangles]).ravel()
    loops = np.array([t.loops[:] for t in me.loop_triangles]).ravel()
    co = np.array([v.co[:] for v in me.vertices], 'f4')[vert]
    nor = np.array([l.vector[:] for l in me.corner_normals], 'f4')[loops]
    uv = np.array([d.uv[:] for d in me.uv_layers[0].data], 'f4')[loops]
    return ke_web(co), ke_web(nor), uv


def potret(nama, bagian, gambar):
    """Gambar pratinjau dari depan-samping dan dari samping, dengan dudukan dan meja sebagai patokan."""
    s = bpy.context.scene
    for n, o in bagian:
        m = bpy.data.materials.new('lihat_' + n)
        m.use_nodes = True
        t = m.node_tree
        b = next(x for x in t.nodes if x.type == 'BSDF_PRINCIPLED')
        b.inputs['Roughness'].default_value = .8
        if n in gambar:
            g = t.nodes.new('ShaderNodeTexImage')
            g.image = gambar[n]
            t.links.new(g.outputs[0], b.inputs['Base Color'])
            if n == 'opacity':
                t.links.new(g.outputs[1], b.inputs['Alpha'])
        else:
            b.inputs['Base Color'].default_value = (.025, .07, .06, 1)
        o.data.materials.clear()
        o.data.materials.append(m)
    duduk = nama != 'barista'
    for uk, letak in ([((.5, .46, .13), (0, -.01, .395)), ((1.2, .7, .04), (0, -.68, .73)), ((.32, .22, .014), (0, -.6, .757))] if duduk else [((1.2, .7, 1.07), (0, -.62, .535))]):
        bpy.ops.mesh.primitive_cube_add(size=1, location=letak)
        bpy.context.object.scale = uk
    bpy.ops.object.light_add(type='SUN', rotation=(.7, .3, -.4))
    bpy.context.object.data.energy = 2.5
    s.world = bpy.data.worlds.new('w')
    s.world.use_nodes = True
    s.world.node_tree.nodes['Background'].inputs[0].default_value = (.8, .85, .9, 1)
    s.view_settings.view_transform = 'Standard'
    s.render.engine = 'CYCLES'
    s.cycles.samples = 12
    s.render.resolution_x, s.render.resolution_y = 420, 520
    kam = bpy.data.objects.new('kam', bpy.data.cameras.new('kam'))
    bpy.context.collection.objects.link(kam)
    s.camera = kam
    kam.data.lens = 50
    t = .8 if duduk else 1.05
    for i, (x, y, z) in enumerate([(1.5, -1.9, 1.5), (2.4, -.2, 1), (-1.3, 1.9, 1.7)]):
        kam.location = (x * (1 if duduk else 1.2), y * (1 if duduk else 1.2), z)
        kam.rotation_euler = (Vector((0, -.15, t)) - kam.location).to_track_quat('-Z', 'Y').to_euler()
        s.render.filepath = f'{LIHAT}/{nama}_{i}.png'
        bpy.ops.render.render(write_still=True)


w = Wadah()
for nama, (avatar, sikap, frame) in DAFTAR.items():
    if HANYA and nama not in HANYA:
        continue
    b = Tubuh(avatar, sikap, frame)
    bagian = b.jadikan(sikap == 'barista')
    semua = np.concatenate([isi_sudut(o)[0] for _, o in bagian])
    print('BATAS', nama, semua.min(0).round(2), semua.max(0).round(2))
    for n, o in bagian:
        co, nor, uv = isi_sudut(o)
        kunci = f'{nama}-{n}'
        if n == 'celemek':
            a = np.ones((8, 8, 4), 'f4') * [.17, .29, .27, 1]
        else:
            a = piksel(b.gambar[n], 256 if n == 'opacity' else 512)
        tembus = n == 'opacity'
        if nama == 'baca3':
            ganti_baju(a, n)
        if not tembus:
            a[..., 3] = 1
        if not HANYA:
            w.gambar(kunci, a, tembus, 80)
        w.bentuk(kunci, nama, co, nor, uv, a, tembus)
    if LIHAT:
        potret(nama, bagian, b.gambar)
if not HANYA:
    w.simpan('orang')
