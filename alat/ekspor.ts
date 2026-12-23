// Menulis bentuk ruang ke berkas biner untuk dihitung cahayanya di Blender.
import { mkdirSync, writeFileSync } from 'node:fs';
import { Matrix3, Vector3 } from 'three';
import denahJson from '../src/data/denah.json';
import type { Denah } from '../src/data/tipe';
import { sidikDenah } from '../src/ruang/bangunan';
import { bangunRuang } from '../src/ruang/benda';
import { bacaBenda } from './bacaBenda';

const tujuan = process.argv[2];
mkdirSync(tujuan, { recursive: true });
const r = bangunRuang(denahJson as Denah, undefined, undefined, bacaBenda());
r.akar.updateMatrixWorld(true);
const potongan: Float32Array[] = [], daftar: object[] = [];
let geser = 0;
for (const c of r.catatan) {
  const g = c.mesh.geometry, n = g.attributes.position.count, isi = new Float32Array(n * 14), v = new Vector3(), nm = new Matrix3().getNormalMatrix(c.mesh.matrixWorld);
  const dasar = c.suasana === '2' && c.dinding ? r.lantai2.position.y : 0;
  for (let i = 0; i < n; i++) {
    v.fromBufferAttribute(g.attributes.position, i).applyMatrix4(c.mesh.matrixWorld);
    // Kolom ke-14: tinggi titik saat dinding dipotong rendah untuk pandangan atas.
    let potong = v.y;
    if (c.dinding) {
      const maks = g.attributes.aMaks.getX(i) + dasar, bawah = g.attributes.aAwal.getY(i) + dasar;
      potong = bawah >= maks ? -50 : Math.min(v.y, maks);
    }
    isi.set([v.x, v.y, v.z], i * 14);
    v.fromBufferAttribute(g.attributes.normal, i).applyMatrix3(nm).normalize();
    isi.set([v.x, v.y, v.z, g.attributes.uv.getX(i), g.attributes.uv.getY(i), g.attributes.color.getX(i), g.attributes.color.getY(i), g.attributes.color.getZ(i),
      c.peta ? g.attributes.uv1.getX(i) : 0, c.peta ? g.attributes.uv1.getY(i) : 0, potong], i * 14 + 3);
  }
  potongan.push(isi);
  daftar.push({ bahan: c.bahan, suasana: c.suasana, peta: c.peta, dinding: c.dinding, atap: c.atap, n, geser });
  geser += n;
}
const semua = Buffer.concat(potongan.map(p => Buffer.from(p.buffer)));
writeFileSync(`${tujuan}/bentuk.bin`, semua);
writeFileSync(`${tujuan}/bentuk.json`, JSON.stringify({ sidik: sidikDenah(denahJson as Denah), daftar }));
const jumlah = (f: (c: { peta: boolean; bahan: string }) => boolean) => r.catatan.filter(f).reduce((a, c) => a + c.mesh.geometry.attributes.position.count, 0);
console.log('titik peta', jumlah(c => c.peta), 'titik kecil', jumlah(c => !c.peta), 'daun', jumlah(c => c.bahan === 'daun'));
