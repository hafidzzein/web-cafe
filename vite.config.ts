import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';
import cafe from './src/data/cafe.json' with { type: 'json' };

/** Alamat web yang sudah terbit. Pratinjau link di WhatsApp dan media sosial butuh alamat lengkap. */
const SITUS = 'https://hafidzzein.github.io/web-cafe/';

const aman = (s: string) => s.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);

/** Judul, ikon, dan pratinjau link untuk semua halaman. */
export function kepalaHalaman(html: string, jalur: string): string {
  const halaman = /<title>(.*?)<\/title>/.exec(html)![1], isi = /name="description" content="(.*?)"/.exec(html)![1];
  const judul = halaman === 'Beranda' ? aman(cafe.nama) : `${halaman} | ${aman(cafe.nama)}`;
  const og: [string, string][] = [
    ['type', 'website'], ['locale', 'id_ID'], ['site_name', aman(cafe.nama)], ['title', judul], ['description', isi],
    ['url', SITUS + jalur.replace(/^\//, '').replace(/index\.html$/, '')],
    ['image', `${SITUS}pratinjau.jpg`], ['image:width', '1200'], ['image:height', '630'], ['image:alt', `Ruang dalam ${aman(cafe.nama)}`],
  ];
  return html.replace(/<title>.*?<\/title>/, `<title>${judul}</title>
    <link rel="icon" href="/ikon.svg" type="image/svg+xml">
    <link rel="apple-touch-icon" href="/ikon-180.png">
    ${og.map(([n, v]) => `<meta property="og:${n}" content="${v}">`).join('\n    ')}
    <meta name="twitter:card" content="summary_large_image">`);
}

const kepala: Plugin = {
  name: 'kepala-halaman',
  transformIndexHtml: { order: 'pre', handler: (html, ctx) => kepalaHalaman(html, ctx.path) },
};

export default defineConfig({
  plugins: [kepala],
  build: {
    rolldownOptions: {
      input: ['index.html', 'meja/index.html', 'menu/index.html', 'info/index.html'],
    },
  },
  test: { environment: 'jsdom', setupFiles: ['tests/siapkan.ts'] },
});
