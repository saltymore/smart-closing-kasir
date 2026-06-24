// ============================================================
// FORMATTERS — format Rupiah, tanggal, dan teks bantu lainnya
// ============================================================

/**
 * Format angka menjadi format Rupiah, contoh: 1500000 -> "Rp1.500.000"
 */
export function formatRupiah(value: number): string {
  const rounded = Math.round(value);
  const isNegative = rounded < 0;
  const abs = Math.abs(rounded);
  const formatted = abs.toLocaleString('id-ID');
  return `${isNegative ? '-' : ''}Rp${formatted}`;
}

/**
 * Format angka menjadi format Rupiah dengan tanda + untuk nilai positif,
 * dipakai khusus untuk menampilkan selisih.
 * Contoh: 50000 -> "+Rp50.000", -20000 -> "-Rp20.000", 0 -> "Rp0"
 */
export function formatSelisih(value: number): string {
  if (value === 0) return formatRupiah(0);
  const sign = value > 0 ? '+' : '';
  return `${sign}${formatRupiah(value)}`;
}

/**
 * Parse string input rupiah (yang mungkin ada titik/koma) menjadi number murni.
 * Contoh: "1.500.000" -> 1500000, "50000" -> 50000
 */
export function parseRupiahInput(value: string): number {
  const cleaned = value.replace(/[^0-9-]/g, '');
  const parsed = parseInt(cleaned, 10);
  return isNaN(parsed) ? 0 : parsed;
}

/**
 * Format tanggal ISO (YYYY-MM-DD) menjadi format Indonesia, contoh:
 * "2026-06-22" -> "22 Juni 2026"
 */
export function formatTanggalIndonesia(isoDate: string): string {
  const bulan = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
  ];
  const date = new Date(isoDate + 'T00:00:00');
  return `${date.getDate()} ${bulan[date.getMonth()]} ${date.getFullYear()}`;
}

/**
 * Format tanggal singkat untuk tabel/grafik, contoh: "2026-06-22" -> "22 Jun"
 */
export function formatTanggalSingkat(isoDate: string): string {
  const bulan = [
    'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
    'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des',
  ];
  const date = new Date(isoDate + 'T00:00:00');
  return `${date.getDate()} ${bulan[date.getMonth()]}`;
}

/**
 * Mendapatkan tanggal hari ini dalam format ISO (YYYY-MM-DD), zona waktu lokal.
 */
export function getTodayIso(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Label kategori pengeluaran dalam Bahasa Indonesia yang rapi.
 */
export const KATEGORI_LABELS: Record<string, string> = {
  belanja: 'Belanja',
  gas: 'Gas',
  batu_es: 'Batu Es',
  makan: 'Makan',
  lainnya: 'Lainnya',
};

/**
 * Label & warna status closing.
 */
export const STATUS_CONFIG: Record<
  string,
  { label: string; emoji: string; color: string; bg: string }
> = {
  aman: { label: 'Aman', emoji: '🟢', color: 'text-emerald-700', bg: 'bg-emerald-50' },
  plus: { label: 'Ngeplus', emoji: '🟡', color: 'text-amber-700', bg: 'bg-amber-50' },
  minus: { label: 'Minus', emoji: '🔴', color: 'text-red-700', bg: 'bg-red-50' },
};
