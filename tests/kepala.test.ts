import { expect, test } from 'vitest';
import { kepalaHalaman } from '../vite.config';

const html = (judul: string) => `<meta name="description" content="Isi."><title>${judul}</title>`;

test('pratinjau link memakai alamat lengkap dan nama cafe', () => {
  const menu = kepalaHalaman(html('Menu'), '/menu/index.html');
  expect(menu).toContain('<title>Menu | Janji Manis</title>');
  expect(menu).toContain('property="og:url" content="https://hafidzzein.github.io/web-cafe/menu/"');
  expect(menu).toMatch(/og:image" content="https:\/\/.*\.jpg"/);
  expect(menu).toContain('og:description" content="Isi."');
  expect(kepalaHalaman(html('Beranda'), '/index.html')).toContain('<title>Janji Manis</title>');
});
