import { alamat } from '../lib/alamat';
import { DataTexture, DoubleSide, FrontSide, LinearFilter, MeshStandardMaterial, RepeatWrapping, SRGBColorSpace, Vector2, type Material, type Texture } from 'three';
import { ambilBiner } from './biner';
import { buatMuatan, type Pantau } from '../lib/muatan';
import { PLAFON } from './bangunan';
import type { Benda } from './model';
import { cobaLagi, muatGambar } from './muat';
import { TANPA_CAHAYA, type Bahan, type Suasana } from './pahat';

type Nama = 'kayu' | 'kayu_n' | 'kayu_r' | 'lantai' | 'lantai_n' | 'lantai_r' | 'kulit' | 'kulit_n' | 'kulit_r' | 'kain' | 'kain_n' | 'plester' | 'plester_n' | 'paving' | 'paving_n' | 'batu' | 'ubin' | 'ubin_n' | 'daun' | 'pepaga' | 'pepaga_n' | 'gambar';
export type Tekstur = Record<Nama, Texture>;

/** Ukuran nyata satu ulangan gambar, dalam meter. */
const UKURAN: Record<Nama, number> = {
  kayu: 1.8, kayu_n: 1.8, kayu_r: 1.8, lantai: 1.7, lantai_n: 1.7, lantai_r: 1.7, kulit: 0.45, kulit_n: 0.45, kulit_r: 0.45,
  kain: 0.3, kain_n: 0.3, plester: 2, plester_n: 2, paving: 1.8, paving_n: 1.8, batu: 1.4, ubin: 1, ubin_n: 1, daun: 1, pepaga: 0.45, pepaga_n: 0.45, gambar: 1,
};

function petaDatar(): Texture {
  const t = new DataTexture(new Uint8Array([128, 128, 255, 255]), 1, 1);
  t.needsUpdate = true;
  return t;
}

/** Versi hemat tidak mengunduh peta tonjolan halus, yang nyaris tidak terlihat di layar kecil, dan mengecilkan gambar bahan. */
export async function muatTekstur(pantau: Pantau = buatMuatan(), ringan = false): Promise<Tekstur> {
  const isi = await Promise.all((Object.keys(UKURAN) as Nama[]).map(async nama => {
    const t = ringan && nama.endsWith('_n') ? petaDatar() : await pantau(muatGambar(alamat(`/ruang/${nama}.webp`), ringan ? (nama === 'gambar' ? 1024 : 512) : undefined), 65);
    t.wrapS = t.wrapT = RepeatWrapping;
    t.repeat.set(1 / UKURAN[nama], 1 / UKURAN[nama]);
    t.anisotropy = ringan ? 2 : 8;
    if (!/_[nr]$/.test(nama)) t.colorSpace = SRGBColorSpace;
    return [nama, t] as const;
  }));
  return Object.fromEntries(isi) as Tekstur;
}

/** Cahaya hasil hitungan Blender. Kalau tidak ada, dipakai lampu biasa. */
export interface Panggang { petaA: Texture; petaB: Texture; petaB2: Texture; petaC: Texture; tanah: Texture; titik: Uint8Array; jumlah: number[]; sidik: string; rentang: number }

/** Berkasnya menyimpan empat saluran berurutan; kartu grafis butuh keempatnya berdampingan. */
function susunTitik(isi: ArrayBuffer): Uint8Array {
  const a = new Uint8Array(isi), n = a.length / 4, b = new Uint8Array(a.length);
  for (let k = 0; k < 4; k++) for (let i = 0; i < n; i++) b[i * 4 + k] = a[k * n + i];
  return b;
}

export async function muatPanggang(pantau: Pantau = buatMuatan(), ringan = false): Promise<Panggang> {
  const ambil = (nama: string) => cobaLagi(async () => {
    const r = await fetch(alamat(`/ruang/${nama}`));
    if (!r.ok) throw new Error(`${nama}: ${r.status}`);
    return r;
  });
  const peta = async (nama: string) => { const t = await pantau(muatGambar(alamat(`/ruang/${nama}.webp`), ringan ? 1024 : undefined), 150); t.generateMipmaps = false; t.minFilter = LinearFilter; return t; };
  const [info, titik, petaA, petaB, petaB2, petaC, tanah] = await Promise.all([
    ambil('cahaya.json').then(r => r.json() as Promise<{ sidik: string; rentang: number; titik: number[] }>),
    pantau(ambilBiner('titik.dat'), 1160).then(susunTitik),
    peta('cahaya-1a'), peta('cahaya-1b'), peta('cahaya-2b'), peta('cahaya-2c'), peta('tanah'),
  ]);
  return { petaA, petaB, petaB2, petaC, tanah, titik, jumlah: info.titik, sidik: info.sidik, rentang: info.rentang };
}

const u = <T>(value: T) => ({ value });
/** Nilai bersama semua bahan. Diubah oleh panggung di tiap gambar. */
export const kendali = {
  uPolos: u(0),                    // 1 = semua benda berwarna tanah liat
  uCampur1: u(1), uCampur2: u(0),  // perpindahan dari satu keadaan cahaya ke berikutnya
  uMalam: u(0),                    // 0 = siang, 1 = malam
};
export interface KendaliDinding { uGambar: { value: number }; uBangkit: { value: number }; uPotong: { value: number } }

export const kendaliDinding = (): KendaliDinding => ({ uGambar: u(1), uBangkit: u(1), uPotong: u(0) });

const POTONG_DINDING = `
  float batas = max(.012, mix(${PLAFON.toFixed(3)}, aMaks, uPotong) * uBangkit);
  float g = clamp((uGambar - aUrut) / .4, 0., 1.);
  transformed.xz = mix(aAwal.xz, transformed.xz, g);
  transformed.y = min(transformed.y, batas);
  if (g <= 0. || aAwal.y >= batas) transformed = vec3(aAwal.x, aAwal.y, aAwal.z);`;

export function pabrikBahan(t: Tekstur | undefined, p: Panggang | undefined, dindingKe: Record<Suasana, KendaliDinding>, benda?: Benda) {
  const pindaian = new Map(Object.values(benda ?? {}).flat().map(b => [`m:${b.kunci}`, b]));
  const jadi = new Map<string, Material>();
  const dasar = (b: Bahan): ConstructorParameters<typeof MeshStandardMaterial>[0] => {
    const s = pindaian.get(b);
    if (s) return { map: s.peta, vertexColors: false, roughness: /^(ketik|baca|barista)/.test(s.kunci) ? 0.85 : 0.7, alphaTest: s.tembus ? 0.5 : 0, side: s.tembus ? DoubleSide : FrontSide };
    switch (b) {
      // Peta kekasaran dinormalkan ke rata-rata 0,5, jadi angka di sini dua kali kekasaran yang dimaksud.
      case 'kayu': return { map: t?.kayu, normalMap: t?.kayu_n, normalScale: new Vector2(0.45, 0.45), roughnessMap: t?.kayu_r, roughness: t ? 0.9 : 0.55 };
      case 'lantai': return { map: t?.lantai, normalMap: t?.lantai_n, normalScale: new Vector2(0.55, 0.55), roughnessMap: t?.lantai_r, roughness: t ? 0.7 : 0.42 };
      case 'kulit': return { map: t?.kulit, normalMap: t?.kulit_n, normalScale: new Vector2(0.8, 0.8), roughnessMap: t?.kulit_r, roughness: t ? 0.92 : 0.55 };
      case 'paving': return { map: t?.paving, normalMap: t?.paving_n, roughness: 0.85 };
      case 'batu': return { map: t?.batu, roughness: 0.35 };
      case 'ubin': return { map: t?.ubin, normalMap: t?.ubin_n, normalScale: new Vector2(0.7, 0.7), roughness: 0.16 };
      case 'kain': return { map: t?.kain, normalMap: t?.kain_n, normalScale: new Vector2(0.6, 0.6), roughness: 0.95 };
      case 'plester': return { map: t?.plester, normalMap: t?.plester_n, normalScale: new Vector2(0.6, 0.6), roughness: 0.92 };
      case 'logam': return { roughness: 0.38, metalness: 0.35 };
      case 'baja': return { roughness: 0.3, metalness: 0.72 };
      case 'gambar': return { map: t?.gambar, roughness: 0.75 };
      case 'layar': return { color: '#0c0e10', emissive: '#fff', emissiveMap: t?.gambar, emissiveIntensity: t ? 0.8 : 0, roughness: 0.25 };
      case 'daun': return { map: t?.daun, alphaTest: t ? 0.4 : 0, roughness: 0.55, side: DoubleSide };
      case 'pepaga': return { map: t?.pepaga, normalMap: t?.pepaga_n, roughness: 0.95 };
      case 'nyala': return { emissive: '#ffe2ae', emissiveIntensity: 1.1 };
      default: return { roughness: 0.6 };
    }
  };
  return (b: Bahan, s: Suasana, peta: boolean, dinding: boolean): Material => {
    const kunci = `${b} ${s} ${peta} ${dinding}`;
    const ada = jadi.get(kunci);
    if (ada) return ada;
    const isi = Object.fromEntries(Object.entries(dasar(b)!).filter(([, v]) => v !== undefined));
    const m = b === 'gelas'
      ? new MeshStandardMaterial({ color: '#eef6f6', transparent: true, opacity: 0.16, roughness: 0.05, metalness: 0.1, side: DoubleSide, depthWrite: false })
      : b === 'kaca'
      ? new MeshStandardMaterial({ color: '#8fa9b0', transparent: true, opacity: 0.07, roughness: 0.04, side: DoubleSide, depthWrite: false })
      : new MeshStandardMaterial({ vertexColors: true, ...isi });
    const terpanggang = !!p && !TANPA_CAHAYA.has(b);
    m.customProgramCacheKey = () => `${terpanggang ? (peta ? 'peta' : 'titik') : 'lampu'} ${dinding}`;
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, { uPolos: kendali.uPolos, uMalam: kendali.uMalam, uCampur: s === '2' ? kendali.uCampur2 : kendali.uCampur1 });
      let v = sh.vertexShader, f = sh.fragmentShader;
      f = f.replace('#include <common>', '#include <common>\nuniform float uPolos, uMalam, uCampur;')
        .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(.62, .64, .63), uPolos);');
      if (dinding) {
        Object.assign(sh.uniforms, dindingKe[s]);
        v = v.replace('#include <common>', '#include <common>\nattribute vec3 aAwal; attribute float aUrut, aMaks; uniform float uGambar, uBangkit, uPotong;')
          .replace('#include <begin_vertex>', '#include <begin_vertex>' + POTONG_DINDING);
      }
      if (terpanggang) {
        let baca: string;
        if (peta) {
          Object.assign(sh.uniforms, { uPetaA: u(s === '2' ? p.petaB2 : p.petaA), uPetaB: u(s === '2' ? p.petaC : p.petaB), uRentang: u(p.rentang) });
          v = v.replace('#include <common>', '#include <common>\nattribute vec2 uv1; varying vec2 vPeta;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPeta = uv1;');
          f = f.replace('#include <common>', '#include <common>\nvarying vec2 vPeta; uniform sampler2D uPetaA, uPetaB; uniform float uRentang;');
          baca = 'vec3 akar = mix(texture2D(uPetaA, vPeta).rgb, texture2D(uPetaB, vPeta).rgb, uCampur); vec3 cahaya = akar * akar * uRentang;';
        } else {
          Object.assign(sh.uniforms, { uRentang: u(p.rentang) });
          v = v.replace('#include <common>', '#include <common>\nattribute vec4 aCahaya; varying vec3 vCahaya; uniform float uCampur, uRentang;\nvec3 bukaSandi(vec2 s) { float r = s.y * 2. - 1.; return s.x * s.x * uRentang * vec3(1. + r, 1., 1. - r); }')
            .replace('#include <begin_vertex>', '#include <begin_vertex>\nvCahaya = mix(bukaSandi(aCahaya.xy), bukaSandi(aCahaya.zw), uCampur);');
          f = f.replace('#include <common>', '#include <common>\nvarying vec3 vCahaya;');
          baca = 'vec3 cahaya = vCahaya;';
        }
        f = f.replace('#include <lights_fragment_maps>', `
          ${baca}
          // Malam: bercak matahari diratakan, lalu diredupkan kebiruan. Hangatnya datang dari lampu.
          cahaya = mix(cahaya, cahaya / (1. + 2.5 * dot(cahaya, vec3(.3, .6, .1))) * vec3(.26, .30, .44), uMalam);
          irradiance += cahaya * PI;
          #if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
            radiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness ) * clamp(dot(cahaya, vec3(.3, .6, .1)) * 1.6, 0., 1.5);
          #endif`);
      }
      sh.vertexShader = v;
      sh.fragmentShader = f;
    };
    jadi.set(kunci, m);
    return m;
  };
}
