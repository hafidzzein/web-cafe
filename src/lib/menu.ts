import type { ItemMenu } from '../data/tipe';
import { esc } from './html';

export type SaringMenu = 'protein' | 'gula' | 'kafein' | 'vegetarian';
export const BATAS_PROTEIN = 20; // gram per porsi

// Data yang kosong tidak pernah dianggap cocok.
const COCOK: Record<SaringMenu, (m: ItemMenu) => boolean> = {
  protein: m => m.protein !== null && m.protein >= BATAS_PROTEIN,
  gula: m => m.tanpaGulaTambahan,
  kafein: m => m.jenis === 'minuman' && m.kafein === 0,
  vegetarian: m => m.vegetarian,
};

export function saringMenu(m: ItemMenu[], s: Set<SaringMenu>): ItemMenu[] {
  return m.filter(item => [...s].every(syarat => COCOK[syarat](item)));
}

/** false kalau data yang dipakai filter ini kosong di semua item. */
export function bisaDisaring(m: ItemMenu[], s: SaringMenu): boolean {
  if (s === 'protein') return m.some(item => item.protein !== null);
  if (s === 'kafein') return m.some(item => item.kafein !== null);
  return m.length > 0;
}

export function tampilGizi(n: number | null, satuan: 'g' | 'kkal' | 'mg'): string {
  return n === null ? 'Belum dihitung' : `±${n.toLocaleString('id-ID')} ${satuan}`;
}

export function tampilHarga(n: number | null): string {
  return n === null ? 'Belum ditentukan' : `Rp${n.toLocaleString('id-ID')}`;
}

/** Kata pertama tegak, sisanya miring berwarna aksen. */
export function duaWarna(nama: string): string {
  const [awal, ...sisa] = nama.split(' ');
  return esc(awal) + (sisa.length ? ` <em>${esc(sisa.join(' '))}</em>` : '');
}
