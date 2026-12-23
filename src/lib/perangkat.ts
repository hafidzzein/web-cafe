/** Yang diketahui tentang perangkat pengunjung. Peramban tertentu tidak memberi tahu sebagian isinya. */
export interface Perangkat {
  hematData?: boolean;
  jaringan?: string;       // slow-2g, 2g, 3g, 4g
  memori?: number;         // GB
  inti?: number;           // jumlah inti prosesor
  grafis?: string;         // nama kartu grafis
  pernahLambat?: boolean;  // ruang 3D pernah tersendat di perangkat ini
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

const KUNCI = 'perangkat-lambat';
export function ingatLambat(): void { try { localStorage.setItem(KUNCI, '1'); } catch { /* penyimpanan diblokir */ } }

export function bacaPerangkat(grafis?: string): Perangkat {
  const n = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean; effectiveType?: string } };
  let pernahLambat = false;
  try { pernahLambat = localStorage.getItem(KUNCI) === '1'; } catch { /* penyimpanan diblokir */ }
  return {
    hematData: n.connection?.saveData, jaringan: n.connection?.effectiveType,
    memori: n.deviceMemory, inti: n.hardwareConcurrency, grafis, pernahLambat,
  };
}

/** Pilihan pengunjung di alamat selalu menang: `?3d=0` ringan, `?3d=1` atau `?meja=` 3D. */
export function pilihMode(alamat: string, bisa3d: boolean, perangkatLemah: boolean): '3d' | 'ringan' {
  const q = new URLSearchParams(alamat);
  if (!bisa3d || q.get('3d') === '0') return 'ringan';
  if (q.get('3d') === '1' || q.has('meja')) return '3d';
  return perangkatLemah ? 'ringan' : '3d';
}
