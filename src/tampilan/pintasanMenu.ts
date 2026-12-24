/**
 * Tombol "Daftar menu" yang menempel di bawah layar HP. Disembunyikan selama daftar menu,
 * atau tombol lain yang menuju ke sana, sedang tampak, supaya tidak ada dua tombol yang sama.
 */
export function pasangPintasan(main: HTMLElement): void {
  if (typeof IntersectionObserver !== 'function') return;
  const a = document.createElement('a');
  a.className = 'tombol pintasan';
  a.href = '#daftar-menu';
  a.textContent = 'Daftar menu';
  a.hidden = true; // sampai pengamatan pertama selesai
  main.after(a);

  const tampak = new Set<Element>();
  const pengamat = new IntersectionObserver(catatan => {
    for (const c of catatan) { if (c.isIntersecting) tampak.add(c.target); else tampak.delete(c.target); }
    a.hidden = tampak.size > 0;
  });
  for (const e of main.querySelectorAll('#daftar-menu, a[href="#daftar-menu"]')) pengamat.observe(e);
}
