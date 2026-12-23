// npm run cahaya: menghitung ulang cahaya ruang 3D setelah denah.json berubah.
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';

const KERJA = '.superpowers/cahaya';
const folder = 'C:/Program Files/Blender Foundation';
const blender = process.env.BLENDER
  ?? (existsSync(folder) ? readdirSync(folder).sort().reverse().map(f => `${folder}/${f}/blender.exe`).find(existsSync) : undefined);
if (!blender) {
  console.error('Blender tidak ditemukan. Pasang Blender, atau isi alamatnya di variabel BLENDER.');
  process.exit(1);
}
function jalankan(nama, perintah, isi) {
  console.log(`\n${nama}`);
  const r = spawnSync(perintah, isi, { stdio: 'inherit' });
  if (r.status !== 0) { console.error(`Gagal: ${nama}`); process.exit(1); }
}
jalankan('Menyiapkan bentuk ruang', process.execPath, ['node_modules/vite/bin/vite.js', 'build', '--config', 'alat/vite.ekspor.config.ts', '--logLevel', 'warn']);
jalankan('Menulis bentuk ruang', process.execPath, [`${KERJA}/alat/ekspor.js`, KERJA]);
for (const k of ['B', 'A', 'C']) jalankan(`Menghitung cahaya ${k}`, blender, ['-b', '--factory-startup', '--python-exit-code', '1', '--python', 'alat/cahaya.py', '--', KERJA, k, k === 'B' ? '56' : '40', '2048']);
jalankan('Mengemas hasil', 'python', ['alat/kemas.py', KERJA]);
console.log('\nSelesai. Hasilnya ada di public/ruang.');
