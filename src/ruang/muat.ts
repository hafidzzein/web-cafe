import { CanvasTexture, TextureLoader, type Texture } from 'three';

/** Sinyal lemah sering menggagalkan satu dua berkas. Dicoba lagi sebelum menyerah, supaya ruangnya tampil lengkap. */
export async function cobaLagi<T>(kerja: () => Promise<T>, kali = 3, jeda = 500): Promise<T> {
  for (let i = 1; ; i++) {
    try { return await kerja(); } catch (e) {
      if (i >= kali) throw e;
      await new Promise(r => setTimeout(r, jeda * i));
    }
  }
}

/** Ukuran baru gambar supaya sisi terpanjangnya tidak lebih dari `maks`. */
export function ukuranMuat(w: number, h: number, maks: number): [number, number] {
  const s = Math.min(1, maks / Math.max(w, h));
  return [Math.max(1, Math.round(w * s)), Math.max(1, Math.round(h * s))];
}

const pemuat = new TextureLoader();
/** Memuat gambar. Dengan `maks`, gambarnya dikecilkan dulu: setengah ukuran berarti seperempat memori kartu grafis. */
export async function muatGambar(alamat: string, maks = Infinity): Promise<Texture> {
  const t = await cobaLagi(() => pemuat.loadAsync(alamat)), asli = t.image as HTMLImageElement;
  const [w, h] = ukuranMuat(asli.width, asli.height, maks);
  if (w === asli.width) return t;
  const kanvas = document.createElement('canvas');
  kanvas.width = w; kanvas.height = h;
  const c = kanvas.getContext('2d');
  if (!c) return t;
  c.imageSmoothingQuality = 'high';
  c.drawImage(asli, 0, 0, w, h);
  return new CanvasTexture(kanvas);
}
