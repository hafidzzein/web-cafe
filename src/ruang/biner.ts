import { alamat } from '../lib/alamat';

/** Mengambil berkas biner yang dipadatkan gzip. Versi link (`npm run link`) menyimpannya sebagai teks base64, karena tempatnya tidak menyajikan .dat ke umum. */
export async function ambilBiner(nama: string): Promise<ArrayBuffer> {
  const teks = import.meta.env.BASE_URL === './';
  const r = await fetch(alamat(`/ruang/${teks ? nama.replace('.dat', '.txt') : nama}`));
  if (!r.ok) throw new Error(`${nama}: ${r.status}`);
  const isi = teks ? new Blob([Uint8Array.from(atob((await r.text()).trim()), c => c.charCodeAt(0))]).stream() : r.body!;
  return new Response(isi.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}
