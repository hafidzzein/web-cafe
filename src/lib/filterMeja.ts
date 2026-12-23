import type { Denah, Meja, Zona } from '../data/tipe';
import { NAMA_ZONA, bolehMeeting, jumlahKursi, tanpaTangga } from './meja';

export type Syarat =
  | { kunci: 'orang'; nilai: '1' | '2' | '3-4' | '5-6' }
  | { kunci: 'zona'; nilai: Zona }
  | { kunci: 'meeting' | 'taman' | 'tanpatangga' | 'colokan'; nilai: '1' };
export type Filter = Syarat[]; // urutan = urutan dipasang
export interface Keadaan { filter: Filter; lantai: 1 | 2; meja: number | null }

const BATAS_ATAS = { '1': 1, '2': 2, '3-4': 4, '5-6': 6 } as const;

export function pasang(f: Filter, s: Syarat): Filter {
  return [...lepas(f, s.kunci), s];
}

export function lepas(f: Filter, kunci: Syarat['kunci']): Filter {
  return f.filter(s => s.kunci !== kunci);
}

function memenuhi(m: Meja, s: Syarat): boolean {
  switch (s.kunci) {
    case 'orang':
      // ruang meeting tidak ditawarkan untuk satu orang
      if (s.nilai === '1' && m.zona === 'meeting') return false;
      return jumlahKursi(m) >= BATAS_ATAS[s.nilai];
    case 'zona': return m.zona === s.nilai;
    case 'meeting': return bolehMeeting(m);
    case 'taman': return m.tepiTaman;
    case 'tanpatangga': return tanpaTangga(m);
    case 'colokan': return m.colokan > 0;
  }
}

export function cocok(m: Meja, f: Filter): boolean {
  return f.every(s => memenuhi(m, s));
}

function bacaSyarat(kunci: string, nilai: string): Syarat | null {
  switch (kunci) {
    case 'orang':
      return Object.hasOwn(BATAS_ATAS, nilai) ? { kunci, nilai: nilai as keyof typeof BATAS_ATAS } : null;
    case 'zona':
      return Object.hasOwn(NAMA_ZONA, nilai) ? { kunci, nilai: nilai as Zona } : null;
    case 'meeting':
    case 'taman':
    case 'tanpatangga':
    case 'colokan':
      return nilai === '1' ? { kunci, nilai } : null;
    default:
      return null;
  }
}

export function bacaAlamat(search: string, d: Denah): Keadaan {
  let filter: Filter = [];
  let lantai: 1 | 2 = 1;
  let meja: Meja | undefined;
  for (const [kunci, nilai] of new URLSearchParams(search)) {
    if (kunci === 'lantai') {
      if (nilai === '1') lantai = 1;
      else if (nilai === '2') lantai = 2;
    } else if (kunci === 'meja') {
      meja = d.meja.find(m => String(m.id) === nilai) ?? meja;
    } else {
      const s = bacaSyarat(kunci, nilai);
      if (s) filter = pasang(filter, s);
    }
  }
  return { filter, lantai: meja?.lantai ?? lantai, meja: meja?.id ?? null };
}

export function tulisAlamat(k: Keadaan): string {
  const p = new URLSearchParams(k.filter.map(s => [s.kunci, s.nilai]));
  if (k.lantai !== 1) p.set('lantai', String(k.lantai));
  if (k.meja !== null) p.set('meja', String(k.meja));
  const isi = p.toString();
  return isi ? `?${isi}` : '';
}
