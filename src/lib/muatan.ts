/** Mencatat seberapa banyak bahan yang sudah selesai dimuat, dari 0 sampai 1. Bobot kira-kira ukuran berkas dalam KB. */
export function buatMuatan(lapor: (bagian: number) => void = () => {}) {
  let total = 0, selesai = 0, tertinggi = 0;
  return function pantau<T>(kerja: Promise<T>, bobot = 1): Promise<T> {
    total += bobot;
    const catat = () => { selesai += bobot; tertinggi = Math.max(tertinggi, selesai / total); lapor(tertinggi); };
    kerja.then(catat, catat);
    return kerja;
  };
}
export type Pantau = ReturnType<typeof buatMuatan>;
