import { alamat } from '../lib/alamat';
import {
  ACESFilmicToneMapping, DirectionalLight, HemisphereLight, Mesh, PCFShadowMap, PerspectiveCamera, PlaneGeometry, PMREMGenerator,
  PointLight, Scene, ShaderMaterial, ShadowMaterial, SphereGeometry, SRGBColorSpace, Vector3, WebGLRenderer,
  BackSide, MeshBasicMaterial,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { Denah, Kotak, Meja } from '../data/tipe';
import { buatMuatan } from '../lib/muatan';
import { kendali, muatPanggang, muatTekstur, type Panggang, type Tekstur } from './bahan';
import { bangunRuang, type Ruang } from './benda';
import { muatBenda, type Benda } from './model';
import { muatGambar } from './muat';
import { dindingPenuh, jarakKeGaris, terhalang, TINGGI } from './bangunan';
import { labelRuang, type LabelRuang } from './label';
import { arahKini, batasiTunduk, kursiKena, kursiMeja, pandangKe, putarTerdekat, titikLihat, type Arah, type Duduk, type Pandang } from './duduk';
import { bingkaiAwal, lantaiTitik, pandanganTur, type Pandangan } from './jalur';
import { kosongkanKursi, tempatOrang } from './orang';

export interface Tanda { meja: Meja; x: number; y: number }
export interface OpsiPanggung {
  /** Dipanggil tiap gambar baru dengan titik meja yang terlihat. */
  onTanda: (tanda: Tanda[]) => void;
  /** Nama area dan titiknya di layar. Kosong kecuali di pandangan atas. */
  onLabel?: (label: LabelRuang[]) => void;
  /** Arah yang sedang dilihat dari kursi, dipanggil saat berubah. */
  onArah?: (arah: Arah) => void;
  onGagal: () => void;
  /** Dipanggil sekali kalau gambar tetap tersendat di mutu paling rendah. */
  onLambat?: () => void;
  /** Tepi kanan teks halaman awal, dalam piksel dari kiri layar. */
  tepiTeks?: () => number;
  /** HP, tablet, dan laptop lemah: gambar lebih kecil, lampu malam lebih sedikit, mutu awal lebih rendah. */
  hemat?: boolean;
}

/** Adegan pembuka disusun dalam 7 detik, lalu diputar lebih cepat. */
const LAMA_PEMBUKA = 7, LAMA_PUTAR = 4.5;
/** Letak lampu malam tiap lantai: di atas meja panjang, bar, ruang hening, taman, dan meeting. */
const LAMPU_MALAM: Record<1 | 2, [number, number][]> = {
  1: [[13.1, 11.2], [14.9, 5.4], [5.4, 10.8], [3.2, 2.2], [9, 6.1], [12.4, 1.6]],
  2: [[9, 11.2], [3.6, 2], [3.4, 5], [13.6, 5.4], [14.6, 1.8], [8.6, 1.6]],
};
const jepit = (v: number) => Math.max(0, Math.min(1, v));
const halus = (v: number) => { const t = jepit(v); return t * t * (3 - 2 * t); };
const campur = (a: number, b: number, t: number) => a + (b - a) * t;

export class Panggung {
  private readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly kamera = new PerspectiveCamera(45, 1, 0.06, 140);
  private ruang!: Ruang;
  private terpanggang = false;
  private readonly bayangTanah = { value: new Vector3(1, 0, 0) };
  private readonly matahari = new DirectionalLight('#fff0d8', 3);
  private readonly langit = new HemisphereLight('#e6f0f6', '#c9b592', 1.1);
  private readonly lampu: PointLight[] = [];
  private readonly dinding;
  /** Foto taman di luar jendela, hanya tampak saat kamera ada di dalam. */
  private readonly luar = new Mesh(new SphereGeometry(60, 48, 24), new MeshBasicMaterial({ side: BackSide, transparent: true, opacity: 0, depthWrite: false, toneMapped: false }));

  private target = 0;
  private s = 0;
  private meja: Meja | null = null;
  private dekat = 0;                       // 0 = jalur tur, 1 = duduk di kursi
  private duduk: Duduk | null = null;
  private pandang: Pandang = { putar: 0, tunduk: 0 };
  private tujuPandang: Pandang = { putar: 0, tunduk: 0 };
  private readonly titikDuduk = new Vector3();
  private arah: Arah | null = null;
  private pembuka: { mulai: number; selesai: () => void } | null = null;
  private diam: boolean;
  private bingkai = 0;
  private waktu = 0;
  private mati = false;
  private terlihat = true;
  private mutu = 0;
  private lambat: number[] = [];
  private susunan = '';
  private tepiTeks = 0;
  private malam = 0;
  private tujuMalam = 0;
  private readonly lampuMalam: PointLight[] = [];
  private readonly label;
  private readonly kini: Pandangan = { mata: new Vector3(), lihat: new Vector3() };

  /** Memuat bahan dan cahaya. Kalau cahaya hasil hitungan tidak ada atau tidak cocok, dipakai lampu biasa. */
  static async buat(kanvas: HTMLCanvasElement, denah: Denah, opsi: OpsiPanggung, lapor?: (bagian: number) => void): Promise<Panggung> {
    const pantau = buatMuatan(lapor);
    const [tekstur, panggang, benda] = await Promise.all([
      muatTekstur(pantau, opsi.hemat),
      muatPanggang(pantau, opsi.hemat).catch(e => { console.warn('Cahaya hasil hitungan tidak bisa dimuat.', e); return undefined; }),
      pantau(muatBenda(opsi.hemat), 800).catch(e => { console.warn('Benda pindaian tidak bisa dimuat.', e); return undefined; }),
    ]);
    await new Promise(r => setTimeout(r, 60)); // memberi layar muat waktu menggambar sebelum ruang dirakit
    return new Panggung(kanvas, denah, opsi, tekstur, panggang, benda);
  }

  private constructor(private readonly kanvas: HTMLCanvasElement, private readonly denah: Denah, private readonly opsi: OpsiPanggung, tekstur: Tekstur, panggang?: Panggang, benda?: Benda) {
    this.diam = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (opsi.hemat) this.mutu = 1;
    this.renderer = new WebGLRenderer({ canvas: kanvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.renderer.toneMapping = ACESFilmicToneMapping;
    try { this.ruang = bangunRuang(denah, tekstur, panggang, benda); this.terpanggang = !!panggang; }
    catch (e) { console.warn(e); this.ruang = bangunRuang(denah, tekstur, undefined, benda); }
    this.scene.add(this.ruang.akar);
    this.luar.position.set(9, 1.6, 6.5);
    this.luar.renderOrder = -1;
    this.luar.visible = false;
    this.scene.add(this.luar);
    muatGambar(alamat('/ruang/langit.webp'), opsi.hemat ? 1024 : undefined).then(peta => {
      if (this.mati) return;
      peta.colorSpace = SRGBColorSpace;
      this.luar.material.map = peta;
      this.luar.material.needsUpdate = true;
      this.minta();
    }).catch(e => console.warn('Pemandangan luar tidak bisa dimuat.', e));
    const pmrem = new PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.42;
    pmrem.dispose();
    if (this.terpanggang) this.pasangTanah(panggang!); else this.pasangLampu();

    // Tidak terlihat di siang hari, jadi tidak membebani gambar.
    for (let i = 0; i < (opsi.hemat ? 3 : 6); i++) { const l = new PointLight('#ffb468', 0, opsi.hemat ? 11 : 8, 1.7); l.visible = false; this.lampuMalam.push(l); this.scene.add(l); }
    this.label = { 1: labelRuang(denah, 1), 2: labelRuang(denah, 2) };
    this.dinding = { 1: dindingPenuh(denah, 1), 2: dindingPenuh(denah, 2) };
    kanvas.addEventListener('webglcontextlost', this.hilang);
    this.ukur();
  }

  private pasangTanah(p: Panggang): void {
    const tanah = new Mesh(new PlaneGeometry(50, 50), new ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { peta: { value: p.tanah }, bobot: this.bayangTanah },
      vertexShader: 'varying vec2 v; void main() { v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `varying vec2 v; uniform sampler2D peta; uniform vec3 bobot;
        void main() { float g = 1. - dot(texture2D(peta, v).rgb, bobot); vec2 t = abs(v - .5) * 2.; float tepi = 1. - smoothstep(.7, 1., max(t.x, t.y));
          gl_FragColor = vec4(.10, .15, .18, clamp(g - .07, 0., 1.) * .62 * tepi); }`,
    }));
    tanah.rotation.x = -Math.PI / 2;
    tanah.position.set(9, -0.325, 6);
    this.scene.add(tanah);
  }

  /** Cadangan kalau denah berubah dan cahayanya belum dihitung ulang. */
  private pasangLampu(): void {
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = PCFShadowMap;
    this.renderer.shadowMap.autoUpdate = false;
    const m = this.matahari;
    m.position.set(23, 19, 17);
    m.target.position.set(9, 1, 6.5);
    m.castShadow = true;
    m.shadow.mapSize.set(2048, 2048);
    Object.assign(m.shadow.camera, { left: -15, right: 15, top: 13, bottom: -13, near: 2, far: 55 });
    m.shadow.bias = -0.0004;
    m.shadow.normalBias = 0.03;
    this.scene.add(this.langit, m, m.target);
    for (let i = 0; i < 3; i++) { const l = new PointLight('#ffd9a0', 0, 9, 1.6); this.lampu.push(l); this.scene.add(l); }
    const tanah = new Mesh(new PlaneGeometry(90, 90), new ShadowMaterial({ opacity: 0.16 }));
    tanah.rotation.x = -Math.PI / 2;
    tanah.position.set(9, -0.33, 6.5);
    tanah.receiveShadow = true;
    this.scene.add(tanah);
  }

  private hilang = (e: Event) => { e.preventDefault(); this.tutup(); this.opsi.onGagal(); };

  ukur(): void {
    const w = this.kanvas.clientWidth, h = this.kanvas.clientHeight;
    if (!w || !h) return;
    const batas = [2, 1.5, 1, 0.75][Math.min(3, this.mutu)];
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, batas));
    this.renderer.setSize(w, h, false);
    this.kamera.aspect = w / h;
    this.tepiTeks = this.opsi.tepiTeks?.() ?? 0;
    this.minta();
  }

  /** Di luar layar tidak ada yang digambar. */
  tampil(ya: boolean): void { this.terlihat = ya; if (ya) this.minta(); }

  keTitik(s: number, langsung = false): void {
    this.target = s;
    if (langsung) this.s = this.diam ? Math.round(s) : s;
    this.minta();
  }

  /** Duduk di satu kursi, menghadap mejanya. `null` = kembali ke jalur tur. */
  keMeja(m: Meja | null, kursi = 0, langsung = false): void {
    this.meja = m;
    if (langsung || this.diam) this.dekat = m ? 1 : 0;
    if (m) {
      this.duduk = kursiMeja(m, this.denah)[kursi];
      this.pandang = pandangKe('depan', this.duduk.putar);
      this.tujuPandang = { ...this.pandang };
      this.arah = null;
      kosongkanKursi(this.ruang.orang[m.lantai], this.denah, m.lantai, this.duduk);
      kosongkanKursi(this.ruang.orang[m.lantai === 1 ? 2 : 1], this.denah, m.lantai === 1 ? 2 : 1, null);
    }
    this.minta();
  }

  /** Tempat duduk di titik layar itu, dalam piksel dari sudut kiri atas gambar. */
  kursiDi(x: number, y: number): ReturnType<typeof kursiKena> {
    const lantai = this.meja ? this.meja.lantai : lantaiTitik(this.s);
    if (this.pembuka || !lantai || (this.dekat > 0 && this.dekat < 1)) return null;
    const arah = new Vector3(x / this.kanvas.clientWidth * 2 - 1, 1 - y / this.kanvas.clientHeight * 2, 0.5).unproject(this.kamera).sub(this.kamera.position);
    return kursiKena(this.kamera.position, arah, this.denah, lantai);
  }

  /** Menoleh ke salah satu arah, dihitung dari hadap kursinya. Menunduk tidak mengubah arah badan. */
  lihatKe(a: Arah): void {
    if (!this.meja || !this.duduk) return;
    const p = pandangKe(a, this.duduk.putar);
    this.tujuPandang = { putar: a === 'bawah' ? this.tujuPandang.putar : putarTerdekat(this.pandang.putar, p.putar), tunduk: p.tunduk };
    if (this.diam) this.pandang = { ...this.tujuPandang };
    this.minta();
  }

  /** Menoleh sejauh sekian radian. langsung: mengikuti jari atau tetikus tanpa jeda. */
  menoleh(putar: number, tunduk: number, langsung = false): void {
    if (!this.meja) return;
    this.tujuPandang = { putar: this.tujuPandang.putar + putar, tunduk: batasiTunduk(this.tujuPandang.tunduk + tunduk) };
    if (langsung || this.diam) this.pandang = { ...this.tujuPandang };
    this.minta();
  }

  aturMalam(ya: boolean): void {
    this.tujuMalam = ya ? 1 : 0;
    if (this.diam) this.malam = this.tujuMalam;
    this.minta();
  }

  /** Berjalan lurus antara jalur tur dan kursi itu akan menembus sesuatu, jadi harus dipindah langsung. */
  perluPindah(m: Meja, kursi: number): boolean {
    if (this.meja ? this.meja !== m : this.dekat > 0) return true;
    const a = pandanganTur(this.meja ? this.target : this.s).mata, k = kursiMeja(m, this.denah)[kursi], b = k.mata;
    if (Math.abs(a.y - b.y) > 1) return true;
    const p = { x: a.x, y: a.z }, q = { x: b.x, y: b.z }, garis = { x1: p.x, y1: p.y, x2: q.x, y2: q.y };
    const bar = this.denah.lantai.find(l => l.nomor === m.lantai)!.bar;
    const orang = tempatOrang(this.denah).some(o => o.lantai === m.lantai && (o.x !== k.x || o.y !== k.y) && jarakKeGaris(o, garis) < 0.4);
    return orang || terhalang(p, q, this.dinding[m.lantai]) || this.lewat(this.denah.taman, p, q) || (!!bar && this.lewat(bar, p, q));
  }

  private lewat({ x, y, w, h }: Kotak, p: { x: number; y: number }, q: { x: number; y: number }): boolean {
    return terhalang(p, q, [{ x1: x, y1: y, x2: x + w, y2: y + h }, { x1: x + w, y1: y, x2: x, y2: y + h }]);
  }

  putarPembuka(selesai: () => void): void {
    this.s = this.target = 0;
    this.pembuka = { mulai: -1, selesai };
    this.minta();
  }

  lewati(): void {
    const p = this.pembuka;
    this.pembuka = null;
    p?.selesai();
    this.minta();
  }

  tutup(): void {
    this.mati = true;
    cancelAnimationFrame(this.bingkai);
    this.kanvas.removeEventListener('webglcontextlost', this.hilang);
    this.renderer.dispose();
  }

  private minta(): void {
    if (this.bingkai || this.mati || !this.terlihat) return;
    this.bingkai = requestAnimationFrame(this.gambar);
  }

  private gambar = (t: number): void => {
    this.bingkai = 0;
    if (this.mati) return;
    const jeda = this.waktu ? t - this.waktu : 16, dt = Math.min(0.05, jeda / 1000);
    this.waktu = t;
    let lagi = false;

    let p = 1;
    if (this.pembuka) {
      if (this.pembuka.mulai < 0) this.pembuka.mulai = t;
      p = (t - this.pembuka.mulai) / 1000 / LAMA_PUTAR;
      if (p >= 1) { p = 1; const s = this.pembuka.selesai; this.pembuka = null; s(); }
      lagi = true;
    }

    const tuju = this.diam ? Math.round(this.target) : this.target;
    if (this.diam) this.s = tuju;
    if (Math.abs(tuju - this.s) > 0.0004) { this.s += (tuju - this.s) * (1 - Math.exp(-dt * 5.5)); lagi = true; } else this.s = tuju;
    const dekat = this.meja ? 1 : 0;
    if (this.dekat !== dekat) {
      this.dekat = dekat ? Math.min(1, this.dekat + dt / 1.1) : Math.max(0, this.dekat - dt / 0.9);
      lagi = true;
      // Orangnya baru muncul lagi setelah kamera pergi dari kursinya.
      if (!this.dekat) for (const n of [1, 2] as const) kosongkanKursi(this.ruang.orang[n], this.denah, n, null);
    }
    if (this.meja && this.duduk) {
      const dp = this.tujuPandang.putar - this.pandang.putar, dt2 = this.tujuPandang.tunduk - this.pandang.tunduk;
      if (Math.abs(dp) + Math.abs(dt2) > 0.002) {
        const f = 1 - Math.exp(-dt * 7);
        this.pandang.putar += dp * f;
        this.pandang.tunduk += dt2 * f;
        lagi = true;
      } else this.pandang = { ...this.tujuPandang };
      const arah = arahKini(this.pandang, this.duduk.putar);
      if (arah !== this.arah) { this.arah = arah; this.opsi.onArah?.(arah); }
    }

    if (this.malam !== this.tujuMalam) {
      this.malam = this.tujuMalam ? Math.min(1, this.malam + dt / 0.9) : Math.max(0, this.malam - dt / 0.9);
      lagi = true;
    }

    this.aturRuang(p);
    this.aturKamera(p);
    this.renderer.render(this.scene, this.kamera);
    this.opsi.onTanda(this.cariTanda(p < 1));
    this.opsi.onLabel?.(this.cariLabel(p < 1));
    this.ukurKecepatan(jeda, lagi);
    if (lagi) this.minta(); else this.waktu = 0;
  };

  private aturRuang(p: number): void {
    const r = this.ruang, d = p * LAMA_PEMBUKA;
    // Detik 0-2 garis denah, 2-4 bangkit, 4-5,5 warna dan tanaman.
    const gambar = p < 1 ? jepit(d / 1.7) : 1, bangkit = p < 1 ? halus((d - 1.9) / 2) : 1, tumbuh = p < 1 ? halus((d - 4.1) / 1.6) : 1;
    kendali.uPolos.value = p < 1 ? 1 - halus((d - 3.9) / 1.4) : 0;
    const diRuang = this.meja || this.dekat > 0;
    const s = diRuang ? (this.duduk!.mata.y > TINGGI ? 8 : 3) : this.s;
    const turun = halus((s - 0.12) / 0.42), lepas = halus((s - 8.66) / 0.24);
    r.lantai2.visible = s > 0.12;
    r.lantai2.position.y = TINGGI + (1 - turun) * 17;
    r.atap.visible = s > 0.12 && lepas < 1;
    r.atap.position.y = TINGGI + (1 - halus((s - 0.18) / 0.44)) * 22 + lepas * 20;
    // Lantai satu kelompok dengan perabot, jadi tidak boleh disembunyikan: tanpa lantai yang terlihat bidang alas yang hitam.
    r.perabot1.scale.y = Math.max(0.004, bangkit);
    r.taman.forEach((g, i) => { g.scale.setScalar(p < 1 ? Math.max(0.001, halus(tumbuh * 1.5 - i * 0.1)) : 1); g.visible = tumbuh > 0; });
    // Rumpun semak berpangkal di lantai, bukan di titik asal, jadi cukup diregangkan ke atas.
    r.taman[0].scale.set(1, Math.max(0.001, tumbuh), 1);
    r.dinding1.atur(gambar, bangkit, 1 - halus((s - 0.1) / 0.4));
    r.dinding2.atur(1, 1, halus((s - 8.7) / 0.25));

    // Halaman depan, tirai, dan fasad tumbuh saat kamera turun.
    const luar = halus((s - 0.2) / 0.25);
    r.luar.visible = luar > 0;
    r.luar.scale.y = Math.max(0.001, luar);
    const utuh = halus((s - 0.15) / 0.4);
    for (const [g, ada] of [[r.tinggi1, utuh], [r.tinggi2, 1 - lepas]] as const) { g.visible = ada > 0; g.scale.y = Math.max(0.001, ada); }
    kendali.uCampur1.value = utuh;
    kendali.uCampur2.value = lepas;
    this.bayangTanah.value.set(1 - utuh, utuh * (1 - lepas), lepas);
    const interior = halus((s - 0.55) / 0.35) * (1 - halus((s - 8.3) / 0.4));
    this.luar.material.opacity = interior;
    this.luar.visible = interior > 0.01 && !!this.luar.material.map;
    this.renderer.toneMappingExposure = this.terpanggang ? campur(1.0, 1.12, interior) : 1.15;
    const malam = halus(this.malam), siang = 1 - malam, atas = s > 6.55;
    kendali.uMalam.value = malam;
    this.luar.material.color.setRGB(campur(1, 0.07, malam), campur(1, 0.1, malam), campur(1, 0.2, malam));
    this.lampuMalam.forEach((l, i) => {
      const [x, z] = LAMPU_MALAM[atas ? 2 : 1][i];
      l.visible = malam > 0;
      l.position.set(x, (atas ? TINGGI : 0) + 1.9, z);
      l.intensity = (this.opsi.hemat ? 8 : 5) * malam;
    });
    this.scene.environmentIntensity = campur(0.42, 0.12, malam);
    if (this.terpanggang) return;
    this.langit.intensity = campur(1.1, 1.9, interior) * campur(1, 0.2, malam);
    this.matahari.intensity = campur(0.12, 3, siang);
    this.scene.environmentIntensity = campur(campur(0.42, 0.62, interior), 0.12, malam);
    const dua = lantaiTitik(s) === 2, letak = dua ? [[3.5, 3.5], [9, 10.8], [14.6, 4]] : [[4.4, 7], [12.6, 8.6], [14.5, 4]];
    this.lampu.forEach((l, i) => { l.position.set(letak[i][0], (dua ? TINGGI : 0) + 2.3, letak[i][1]); l.intensity = 5 * interior; });
    const kunci = [gambar, bangkit, tumbuh, turun, lepas, utuh].map(v => v.toFixed(3)).join();
    if (kunci !== this.susunan) { this.susunan = kunci; this.renderer.shadowMap.needsUpdate = true; }
  }

  private aturKamera(p: number): void {
    const { mata, lihat } = pandanganTur(this.s, this.kini);
    const tegak = this.kamera.aspect < 0.85, lebar = this.kanvas.clientWidth;
    // Pandangan utuh (awal dan akhir) menjauh di layar sempit supaya seluruh lantai muat.
    const utuh = Math.max(1 - halus(this.s / 0.5), halus((this.s - 8.6) / 0.4));
    const jauh = Math.max(1, (tegak ? 1.12 : 1.5) / this.kamera.aspect);
    // Di laptop, halaman awal dikecilkan dan digeser supaya ruang tidak menimpa teks.
    const h = this.kanvas.clientHeight, laptop = lebar >= 900, masuk = p < 1 ? halus((p * LAMA_PEMBUKA - 2) / 3) : 1;
    const bingkai = laptop && this.tepiTeks ? bingkaiAwal(lebar, h, this.tepiTeks) : null;
    const diAwal = bingkai ? (1 - halus(this.s / 0.5)) * masuk : 0;
    const skala = campur(1, jauh, utuh);
    mata.sub(lihat).multiplyScalar(campur(skala, Math.max(skala, bingkai?.jauh ?? 1), diAwal)).add(lihat);
    let fov = campur(tegak ? 66 : 54, 34, utuh);

    if (p < 1) {
      const e = halus((p * LAMA_PEMBUKA - 1.8) / 3.2);
      const arah = mata.clone().sub(lihat), jarak = arah.length();
      const condong = Math.acos(arah.y / jarak), putar = Math.atan2(arah.x, arah.z);
      const c = campur(0.0005, condong, e), a = campur(0, putar, e), j = campur(jarak * 0.92, jarak, e);
      mata.set(Math.sin(c) * Math.sin(a), Math.cos(c), Math.sin(c) * Math.cos(a)).multiplyScalar(j).add(lihat);
    }
    const e = this.duduk ? halus(this.dekat) : 0;
    if (e > 0) {
      mata.lerp(this.duduk!.mata, e);
      lihat.lerp(titikLihat(this.duduk!.mata, this.pandang, this.titikDuduk), e);
      // Dari kursi pandangannya lebar, supaya sekelilingnya terasa.
      fov = campur(fov, tegak ? 76 : 62, e);
    }
    this.kamera.position.copy(mata);
    this.kamera.fov = fov;
    // Selama pembuka perabot masih gepeng dan sisi-sisinya berimpit; bidang dekat yang lebih jauh menambah ketelitian kedalaman.
    this.kamera.near = p < 1 ? 1 : 0.06;
    // Ruang digeser menjauh dari teks: ke kanan di laptop, ke atas atau bawah di HP.
    const awal = 1 - halus((this.s - 0.35) / 0.4);
    const geserLama = laptop ? lebar * campur(0.13, 0.17, awal) * masuk : 0;
    const dx = campur(geserLama, Math.max(geserLama, bingkai?.geser ?? 0), diAwal);
    const dy = laptop ? h * 0.03 * awal : h * campur(campur(-0.16, 0.17, awal) * masuk, -0.11, e);
    this.kamera.setViewOffset(lebar, h, -dx, -dy, lebar, h);
    this.kamera.lookAt(lihat);
    this.kamera.updateMatrixWorld();
  }

  private cariLabel(sembunyi: boolean): LabelRuang[] {
    const lantai = this.s < 0.12 ? 1 : this.s > 8.92 ? 2 : 0;
    if (sembunyi || !lantai || this.meja || this.dekat > 0) return [];
    const w = this.kanvas.clientWidth, h = this.kanvas.clientHeight, v = new Vector3();
    return this.label[lantai].map(l => {
      v.set(l.x, (lantai === 2 ? TINGGI : 0) + 0.9, l.y).project(this.kamera);
      return { teks: l.teks, x: (v.x + 1) / 2 * w, y: (1 - v.y) / 2 * h };
    });
  }

  private cariTanda(sembunyi: boolean): Tanda[] {
    const lantai = lantaiTitik(this.s);
    if (sembunyi || lantai === 0 || this.meja || this.dekat > 0) return [];
    const mata = this.kamera.position, w = this.kanvas.clientWidth, h = this.kanvas.clientHeight, v = new Vector3(), arah = new Vector3();
    this.kamera.getWorldDirection(arah);
    return this.denah.meja.filter(m => m.lantai === lantai)
      .map(m => ({ m, x: m.x + m.w / 2, y: m.y + m.h / 2 }))
      .map(c => ({ ...c, jauh: Math.hypot(c.x - mata.x, c.y - mata.z) }))
      .filter(c => c.jauh > 1.2 && c.jauh < 9 && !terhalang({ x: mata.x, y: mata.z }, c, this.dinding[lantai]))
      .sort((a, b) => a.jauh - b.jauh)
      .flatMap(c => {
        v.set(c.x, (lantai === 2 ? TINGGI : 0) + 1.08, c.y);
        if (v.clone().sub(mata).dot(arah) <= 0) return [];
        v.project(this.kamera);
        return Math.abs(v.x) < 0.96 && Math.abs(v.y) < 0.9 ? [{ meja: c.m, x: (v.x + 1) / 2 * w, y: (1 - v.y) / 2 * h }] : [];
      });
  }

  private ukurKecepatan(jeda: number, bergerak: boolean): void {
    // Jeda sangat panjang berarti tab ditinggal, bukan perangkat yang lambat.
    if (!bergerak || jeda > 400 || document.hidden) { this.lambat = []; return; }
    this.lambat.push(jeda);
    if (this.lambat.length < 45) return;
    const tengah = [...this.lambat].sort((a, b) => a - b)[22];
    this.lambat = [];
    if (tengah < 26 || this.mutu >= 4) return;
    // Sangat tersendat: langsung turun dua tingkat, tidak menunggu satu per satu.
    this.mutu = Math.min(4, this.mutu + (tengah > 55 ? 2 : 1));
    if (this.mutu === 4) this.opsi.onLambat?.();
    if (this.mutu === 4) { this.matahari.castShadow = false; this.lampu.forEach(l => { l.visible = false; }); }
    this.ukur();
  }

  /** Untuk pemeriksaan di browser. */
  get keadaan() { return { s: this.s, mutu: this.mutu, gambar: this.renderer.info.render.calls, segitiga: this.renderer.info.render.triangles }; }
}
