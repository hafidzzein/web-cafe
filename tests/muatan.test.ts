import { cobaLagi, ukuranMuat } from '../src/ruang/muat';
import { expect, test, vi } from 'vitest';
import { buatMuatan } from '../src/lib/muatan';
import { pasangLayarMuat } from '../src/tampilan/layarMuat';

test('muatan dihitung menurut bobot dan berkas gagal tetap dihitung selesai', async () => {
  const catatan: number[] = [], pantau = buatMuatan(b => catatan.push(b));
  const satu = pantau(Promise.resolve('a'), 3), dua = pantau(Promise.reject(new Error('putus')), 1).catch(() => 'gagal');
  expect(await Promise.all([satu, dua])).toEqual(['a', 'gagal']);
  expect(catatan).toEqual([0.75, 1]);
});

test('persen naik pelan-pelan, menunggu ruang dirakit, lalu melepas kunci gulir', async () => {
  vi.useFakeTimers();
  const layar = pasangLayarMuat(2000), nilai = () => Number(document.querySelector('.layar-muat [role=progressbar]')!.getAttribute('aria-valuenow'));
  layar.maju(1);
  await vi.advanceTimersByTimeAsync(600);
  expect(nilai()).toBeGreaterThan(20);
  expect(nilai()).toBeLessThan(40);
  await vi.advanceTimersByTimeAsync(3000);
  expect(nilai()).toBe(90);
  const penuh = layar.penuhi();
  await vi.advanceTimersByTimeAsync(1000);
  await penuh;
  expect(nilai()).toBe(100);
  expect(document.documentElement.classList.contains('memuat')).toBe(true);
  layar.tutup();
  expect(document.documentElement.classList.contains('memuat')).toBe(false);
  vi.useRealTimers();
});

test('berkas yang gagal dicoba lagi, lalu menyerah', async () => {
  let n = 0;
  expect(await cobaLagi(async () => { if (++n < 3) throw new Error('putus'); return n; }, 3, 0)).toBe(3);
  await expect(cobaLagi(async () => { throw new Error('putus'); }, 2, 0)).rejects.toThrow('putus');
});
test('gambar dikecilkan tanpa mengubah bentuknya', () => {
  expect(ukuranMuat(2048, 1024, 1024)).toEqual([1024, 512]);
  expect(ukuranMuat(512, 512, 1024)).toEqual([512, 512]);
});
