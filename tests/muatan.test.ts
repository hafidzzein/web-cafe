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
