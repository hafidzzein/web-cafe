// npm run link: membangun salinan situs yang bisa ditaruh di folder atau alamat mana saja, di .superpowers/link.
import { execSync } from 'node:child_process';
import { readFileSync, rmSync, writeFileSync } from 'node:fs';

const K = '.superpowers/link';
execSync(`npx vite build --base ./ --outDir ${K} --emptyOutDir --logLevel warn`, { stdio: 'inherit' });
for (const n of ['titik', 'benda']) {
  writeFileSync(`${K}/ruang/${n}.txt`, readFileSync(`${K}/ruang/${n}.dat`).toString('base64'));
  rmSync(`${K}/ruang/${n}.dat`);
}
const h = `${K}/index.html`;
writeFileSync(h, readFileSync(h, 'utf8').replace('<title>Beranda</title>', '<title>Denah dan web cafe</title>\n    <meta name="claude:search" content="Situs konsep cafe dua lantai untuk nugas dan kerja. Pengunjung mengikuti tur 3D, mencari meja di denah, dan melihat menu makanan dan minuman. Bagian dalamnya kayu terang dengan taman kaca di tengah.">'));
console.log(`Selesai: ${K}`);
