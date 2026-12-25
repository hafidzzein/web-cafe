// Membaca benda pindaian dari disk, untuk ekspor Blender dan tes.
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { uraiBenda, type Benda } from '../src/ruang/model';

const baca = (nama: string): Benda => {
  const isi = gunzipSync(readFileSync(`public/ruang/${nama}.dat`));
  return uraiBenda(JSON.parse(readFileSync(`public/ruang/${nama}.json`, 'utf8')), isi.buffer.slice(isi.byteOffset, isi.byteOffset + isi.byteLength));
};
export const bacaBenda = (): Benda => ({ ...baca('benda'), ...baca('orang') });
