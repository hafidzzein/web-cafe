/** Alamat dalam situs. Biasanya sama persis; pada bangunan dengan `--base ./` jadi alamat relatif ke folder situs, supaya bisa ditaruh di mana saja. */
export function alamat(tujuan: string, relatif = import.meta.env.BASE_URL === './', dasar = document.baseURI): string {
  if (!relatif) return tujuan;
  const akar = new URL(/\/(meja|menu|info)\/(index\.html)?$/.test(new URL(dasar).pathname) ? '../' : './', dasar);
  // Server berkas biasa belum tentu membuka index.html sendiri.
  return new URL(tujuan.replace(/^\//, '').replace(/^((?:[a-z]+\/)?)(?=$|[?#])/, '$1index.html'), akar).href;
}
