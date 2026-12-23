import {
  ACESFilmicToneMapping, CanvasTexture, DirectionalLight, HemisphereLight, Mesh, PCFSoftShadowMap, PerspectiveCamera, PlaneGeometry, PMREMGenerator,
  PointLight, RepeatWrapping, Scene, ShadowMaterial, SRGBColorSpace, Vector3, WebGLRenderer,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { Denah, Meja } from '../data/tipe';
import { bangunRuang, polos, type Tekstur } from './benda';
import { dindingPenuh, terhalang, TINGGI } from './bangunan';
import { lantaiTitik, pandanganMeja, pandanganTur, type Pandangan } from './jalur';

export interface Tanda { meja: Meja; x: number; y: number }
export interface OpsiPanggung {
  /** Dipanggil tiap gambar baru dengan titik meja yang terlihat. */
  onTanda: (tanda: Tanda[]) => void;
  onGagal: () => void;
}

const LAMA_PEMBUKA = 7;
const jepit = (v: number) => Math.max(0, Math.min(1, v));
const halus = (v: number) => { const t = jepit(v); return t * t * (3 - 2 * t); };
const campur = (a: number, b: number, t: number) => a + (b - a) * t;

function kanvas(n: number, isi: (c: CanvasRenderingContext2D) => void, ukuran: number): CanvasTexture {
  const k = document.createElement('canvas');
  k.width = k.height = n;
  isi(k.getContext('2d')!);
  const t = new CanvasTexture(k);
  t.wrapS = t.wrapT = RepeatWrapping;
  t.colorSpace = SRGBColorSpace;
  t.repeat.set(1 / ukuran, 1 / ukuran);
  t.anisotropy = 8;
  return t;
}

/** Serat kayu dan papan lantai digambar sendiri, jadi tidak ada berkas gambar yang dimuat. */
function buatTekstur(): Tekstur {
  let b = 7;
  const r = () => { b = (b * 16807) % 2147483647; return b / 2147483647; };
  const serat = (c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, n: number) => {
    c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
    for (let i = 0; i < n; i++) {
      const yy = y + r() * h, g = 90 + r() * 90;
      c.strokeStyle = `rgba(${g},${g * 0.85},${g * 0.7},${0.05 + r() * 0.12})`;
      c.lineWidth = 0.6 + r() * 2;
      c.beginPath(); c.moveTo(x - 5, yy);
      c.bezierCurveTo(x + w * 0.3, yy + (r() - 0.5) * 9, x + w * 0.7, yy + (r() - 0.5) * 9, x + w + 5, yy);
      c.stroke();
    }
    c.restore();
  };
  return {
    kayu: kanvas(512, c => { c.fillStyle = '#fff'; c.fillRect(0, 0, 512, 512); serat(c, 0, 0, 512, 512, 240); }, 1.1),
    lantai: kanvas(1024, c => {
      const baris = 12, t = 1024 / baris;
      for (let i = 0; i < baris; i++) {
        const geser = (i * 377) % 1024;
        for (let j = 0; j < 2; j++) for (const lipat of [0, -1024]) {
          const x = geser + j * 512 + lipat, v = 232 + ((i * 7 + j * 13) % 5) * 5;
          c.fillStyle = `rgb(${v},${v - 3},${v - 7})`; c.fillRect(x, i * t, 512, t);
          serat(c, x, i * t, 512, t, 16);
          c.fillStyle = 'rgba(70,60,45,.4)'; c.fillRect(x, i * t, 1.6, t); c.fillRect(x, i * t, 512, 1.6);
        }
      }
    }, 2.2),
  };
}

export class Panggung {
  private readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly kamera = new PerspectiveCamera(45, 1, 0.06, 140);
  private readonly ruang;
  private readonly matahari: DirectionalLight;
  private readonly langit: HemisphereLight;
  private readonly lampu: PointLight[] = [];
  private readonly dinding;

  private target = 0;
  private s = 0;
  private meja: Meja | null = null;
  private dekat = 0;                       // 0 = jalur tur, 1 = di dekat meja
  private pandangMeja: Pandangan | null = null;
  private pembuka: { mulai: number; selesai: () => void } | null = null;
  private diam: boolean;
  private bingkai = 0;
  private waktu = 0;
  private mati = false;
  private terlihat = true;
  private mutu = 0;
  private lambat: number[] = [];
  private susunan = '';
  private readonly kini: Pandangan = { mata: new Vector3(), lihat: new Vector3() };

  constructor(private readonly kanvas: HTMLCanvasElement, private readonly denah: Denah, private readonly opsi: OpsiPanggung) {
    this.diam = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.renderer = new WebGLRenderer({ canvas: kanvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.renderer.toneMapping = ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.02;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = PCFSoftShadowMap;
    this.renderer.shadowMap.autoUpdate = false;

    this.ruang = bangunRuang(denah, buatTekstur());
    this.scene.add(this.ruang.akar);
    const pmrem = new PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.42;
    pmrem.dispose();

    this.langit = new HemisphereLight('#e6f0f6', '#c9b592', 1.1);
    this.matahari = new DirectionalLight('#fff0d8', 3);
    this.matahari.position.set(23, 19, 17);
    this.matahari.target.position.set(9, 1, 6.5);
    this.matahari.castShadow = true;
    this.matahari.shadow.mapSize.set(2048, 2048);
    Object.assign(this.matahari.shadow.camera, { left: -15, right: 15, top: 13, bottom: -13, near: 2, far: 55 });
    this.matahari.shadow.bias = -0.0004;
    this.matahari.shadow.normalBias = 0.03;
    this.matahari.shadow.radius = 4;
    this.scene.add(this.langit, this.matahari, this.matahari.target);
    for (let i = 0; i < 3; i++) { const l = new PointLight('#ffd9a0', 0, 9, 1.6); this.lampu.push(l); this.scene.add(l); }

    const tanah = new Mesh(new PlaneGeometry(90, 90), new ShadowMaterial({ opacity: 0.16 }));
    tanah.rotation.x = -Math.PI / 2;
    tanah.position.set(9, -0.33, 6.5);
    tanah.receiveShadow = true;
    this.scene.add(tanah);

    this.dinding = { 1: dindingPenuh(denah, 1), 2: dindingPenuh(denah, 2) };
    kanvas.addEventListener('webglcontextlost', this.hilang);
    this.ukur();
  }

  private hilang = (e: Event) => { e.preventDefault(); this.tutup(); this.opsi.onGagal(); };

  ukur(): void {
    const w = this.kanvas.clientWidth, h = this.kanvas.clientHeight;
    if (!w || !h) return;
    const batas = [2, 1.5, 1, 0.75][Math.min(3, this.mutu)];
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, batas));
    this.renderer.setSize(w, h, false);
    this.kamera.aspect = w / h;
    this.minta();
  }

  /** Di luar layar tidak ada yang digambar. */
  tampil(ya: boolean): void { this.terlihat = ya; if (ya) this.minta(); }

  keTitik(s: number, langsung = false): void {
    this.target = s;
    if (langsung) this.s = this.diam ? Math.round(s) : s;
    this.minta();
  }

  keMeja(m: Meja | null, langsung = false): void {
    if (m) this.pandangMeja = pandanganMeja(m, this.denah);
    this.meja = m;
    if (langsung || this.diam) this.dekat = m ? 1 : 0;
    this.minta();
  }

  /** Berjalan lurus ke meja itu akan menembus dinding, jadi harus dipindah langsung. */
  perluPindah(m: Meja): boolean {
    const a = this.kini.mata, b = pandanganMeja(m, this.denah).mata;
    if (Math.abs(a.y - b.y) > 1 || this.dekat > 0) return true;
    const p = { x: a.x, y: a.z }, q = { x: b.x, y: b.z };
    return terhalang(p, q, this.dinding[m.lantai]) || this.lewatTaman(p, q);
  }

  private lewatTaman(p: { x: number; y: number }, q: { x: number; y: number }): boolean {
    const { x, y, w, h } = this.denah.taman;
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
      p = (t - this.pembuka.mulai) / 1000 / LAMA_PEMBUKA;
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
    }

    this.aturRuang(p);
    this.aturKamera(p);
    this.renderer.render(this.scene, this.kamera);
    this.opsi.onTanda(this.cariTanda(p < 1));
    this.ukurKecepatan(jeda, lagi);
    if (lagi) this.minta(); else this.waktu = 0;
  };

  private aturRuang(p: number): void {
    const r = this.ruang, d = p * LAMA_PEMBUKA;
    // Detik 0-2 garis denah, 2-4 bangkit, 4-5,5 warna dan tanaman.
    const gambar = p < 1 ? jepit(d / 1.7) : 1, bangkit = p < 1 ? halus((d - 1.9) / 2) : 1, tumbuh = p < 1 ? halus((d - 4.1) / 1.6) : 1;
    polos.value = p < 1 ? 1 - halus((d - 3.9) / 1.4) : 0;
    const diRuang = this.meja || this.dekat > 0;
    const s = diRuang ? (this.pandangMeja!.mata.y > TINGGI ? 8 : 3) : this.s;
    const turun = halus((s - 0.12) / 0.42), lepas = halus((s - 8.66) / 0.24);
    r.lantai2.visible = s > 0.12;
    r.lantai2.position.y = TINGGI + (1 - turun) * 17;
    r.atap.visible = s > 0.12 && lepas < 1;
    r.atap.position.y = TINGGI + (1 - halus((s - 0.18) / 0.44)) * 22 + lepas * 20;
    const dalam = halus((d - 0.9) / 0.8);
    r.perabot1.scale.y = Math.max(0.004, bangkit);
    r.perabot1.visible = p >= 1 || dalam > 0;
    r.taman.forEach((g, i) => { g.scale.setScalar(p < 1 ? Math.max(0.001, halus(tumbuh * 1.5 - i * 0.1)) : 1); g.visible = tumbuh > 0; });
    // Rumpun semak berpangkal di lantai, bukan di titik asal, jadi cukup diregangkan ke atas.
    r.taman[0].scale.set(1, Math.max(0.001, tumbuh), 1);
    r.dinding1.atur(gambar, bangkit, 1 - halus((s - 0.1) / 0.4));
    r.dinding2.atur(1, 1, halus((s - 8.7) / 0.25));

    const lantai = lantaiTitik(s);
    const interior = halus((s - 0.55) / 0.35) * (1 - halus((s - 8.3) / 0.4));
    this.langit.intensity = campur(1.1, 1.9, interior);
    this.scene.environmentIntensity = campur(0.42, 0.62, interior);
    const letak = lantai === 2 ? [[3.5, 3.5], [9, 10.8], [14.6, 4]] : [[4.4, 7], [12.6, 8.6], [14.5, 4]];
    this.lampu.forEach((l, i) => { l.position.set(letak[i][0], (lantai === 2 ? TINGGI : 0) + 2.3, letak[i][1]); l.intensity = 5 * interior; });

    const kunci = [gambar, bangkit, tumbuh, turun, lepas, halus((s - 0.1) / 0.4), halus((s - 8.7) / 0.25)].map(v => v.toFixed(3)).join();
    if (kunci !== this.susunan) { this.susunan = kunci; this.renderer.shadowMap.needsUpdate = true; }
  }

  private aturKamera(p: number): void {
    const { mata, lihat } = pandanganTur(this.s, this.kini);
    const tegak = this.kamera.aspect < 0.85, lebar = this.kanvas.clientWidth;
    // Pandangan utuh (awal dan akhir) menjauh di layar sempit supaya seluruh lantai muat.
    const utuh = Math.max(1 - halus(this.s / 0.5), halus((this.s - 8.6) / 0.4));
    const jauh = Math.max(1, (tegak ? 1.12 : 1.5) / this.kamera.aspect);
    mata.sub(lihat).multiplyScalar(campur(1, jauh, utuh)).add(lihat);
    let fov = campur(tegak ? 66 : 54, 34, utuh);

    if (p < 1) {
      const e = halus((p * LAMA_PEMBUKA - 1.8) / 3.2);
      const arah = mata.clone().sub(lihat), jarak = arah.length();
      const condong = Math.acos(arah.y / jarak), putar = Math.atan2(arah.x, arah.z);
      const c = campur(0.0005, condong, e), a = campur(0, putar, e), j = campur(jarak * 0.92, jarak, e);
      mata.set(Math.sin(c) * Math.sin(a), Math.cos(c), Math.sin(c) * Math.cos(a)).multiplyScalar(j).add(lihat);
    }
    if (this.dekat > 0 && this.pandangMeja) {
      const e = halus(this.dekat);
      mata.lerp(this.pandangMeja.mata, e);
      lihat.lerp(this.pandangMeja.lihat, e);
      fov = campur(fov, tegak ? 62 : 48, e);
    }
    this.kamera.position.copy(mata);
    this.kamera.fov = fov;
    // Ruang digeser menjauh dari teks: ke kanan di laptop, ke atas atau bawah di HP.
    const h = this.kanvas.clientHeight, laptop = lebar >= 900;
    const awal = 1 - halus((this.s - 0.35) / 0.4), masuk = p < 1 ? halus((p * LAMA_PEMBUKA - 2) / 3) : 1;
    const dx = laptop ? lebar * campur(0.13, 0.17, awal) * masuk : 0;
    const dy = laptop ? h * 0.03 * awal : h * campur(-0.16, 0.17, awal) * masuk;
    this.kamera.setViewOffset(lebar, h, -dx, -dy, lebar, h);
    this.kamera.lookAt(lihat);
    this.kamera.updateMatrixWorld();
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
    this.mutu++;
    if (this.mutu === 4) { this.matahari.castShadow = false; this.lampu.forEach(l => { l.visible = false; }); }
    this.ukur();
  }

  /** Untuk pemeriksaan di browser. */
  get keadaan() { return { s: this.s, mutu: this.mutu, gambar: this.renderer.info.render.calls, segitiga: this.renderer.info.render.triangles }; }
}
