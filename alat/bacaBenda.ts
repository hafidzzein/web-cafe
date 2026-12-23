// Membaca benda pindaian dari disk, untuk ekspor Blender dan tes.
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { uraiBenda, type Benda } from '../src/ruang/model';

export function bacaBenda(): Benda {
  const isi = gunzipSync(readFileSync('public/ruang/benda.dat'));
  return uraiBenda(JSON.parse(readFileSync('public/ruang/benda.json', 'utf8')), isi.buffer.slice(isi.byteOffset, isi.byteOffset + isi.byteLength));
}
