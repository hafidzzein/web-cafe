/** Yang diketahui tentang perangkat pengunjung. Peramban tertentu tidak memberi tahu sebagian isinya. */
export interface Perangkat {
  hematData?: boolean;
  jaringan?: string;       // slow-2g, 2g, 3g, 4g
  memori?: number;         // GB
  inti?: number;           // jumlah inti prosesor
  grafis?: string;         // nama kartu grafis
  pernahTersendat?: boolean; // ruang 3D penuh pernah tersendat di perangkat ini
  pernahLambat?: boolean;  // versi hematnya pun pernah tersendat
}

// Digambar prosesor, atau kartu grafis lama di HP dan laptop.
const GRAFIS_LEMAH = /swiftshader|llvmpipe|softpipe|basic render|intel.*\bhd graphics|\bgma\b|mali-(4|t)|adreno.*\b[2-5]\d\d\b|powervr|videocore/i;

/** Berlaku untuk HP, tablet, dan laptop. Yang tidak diketahui tidak dianggap lemah. */
export function lemah(p: Perangkat): boolean {
  return !!p.hematData || !!p.pernahLambat
    || /^(slow-2g|2g|3g)$/.test(p.jaringan ?? '')
    || (p.memori ?? 99) <= 4
    || (p.inti ?? 99) <= 4
    || GRAFIS_LEMAH.test(p.grafis ?? '');
}

/** Ruang 3D versi hemat: semua HP dan tablet, laptop yang pernah tersendat, serta laptop lemah yang tetap memilih 3D. */
export const perluHemat = (p: Perangkat, layarSentuh: boolean): boolean => layarSentuh || !!p.pernahTersendat || lemah(p);

const KUNCI = 'perangkat-lambat';
/** Tersendat sekali bisa karena laptop sedang sibuk, jadi catatannya tidak berlaku selamanya. */
const BERLAKU = 30 * 24 * 3600 * 1000;
export function ingatLambat(hemat: boolean, kini = Date.now()): void {
  try { localStorage.setItem(KUNCI, JSON.stringify({ hemat, kini })); } catch { /* penyimpanan diblokir */ }
}
function bacaLambat(kini: number): Pick<Perangkat, 'pernahTersendat' | 'pernahLambat'> {
  try {
    const c = JSON.parse(localStorage.getItem(KUNCI) ?? 'null') as { hemat?: boolean; kini?: number } | null;
    if (c?.kini && kini - c.kini < BERLAKU) return c.hemat ? { pernahLambat: true } : { pernahTersendat: true };
  } catch { /* penyimpanan diblokir atau isinya rusak */ }
  return {};
}

export function bacaPerangkat(grafis?: string, kini = Date.now()): Perangkat {
  const n = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean; effectiveType?: string } };
  return {
    hematData: n.connection?.saveData, jaringan: n.connection?.effectiveType,
    memori: n.deviceMemory, inti: n.hardwareConcurrency, grafis, ...bacaLambat(kini),
  };
}

/** Pilihan pengunjung di alamat selalu menang: `?3d=0` ringan, `?3d=1` atau `?meja=` 3D. */
export function pilihMode(alamat: string, bisa3d: boolean, perangkatLemah: boolean): '3d' | 'ringan' {
  const q = new URLSearchParams(alamat);
  if (!bisa3d || q.get('3d') === '0') return 'ringan';
  if (q.get('3d') === '1' || q.has('meja')) return '3d';
  return perangkatLemah ? 'ringan' : '3d';
}
