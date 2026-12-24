import { alamat } from '../lib/alamat';
import { cobaLagi } from './muat';

/** Mengambil berkas biner yang dipadatkan gzip. Versi link (`npm run link`) menyimpannya sebagai teks base64, karena tempatnya tidak menyajikan .dat ke umum. */
export const ambilBiner = (nama: string): Promise<ArrayBuffer> => cobaLagi(async () => {
  const teks = import.meta.env.BASE_URL === './';
  const r = await fetch(alamat(`/ruang/${teks ? nama.replace('.dat', '.txt') : nama}`));
  if (!r.ok) throw new Error(`${nama}: ${r.status}`);
  const isi = teks ? new Blob([Uint8Array.from(atob((await r.text()).trim()), c => c.charCodeAt(0))]).stream() : r.body!;
  return new Response(isi.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
});
