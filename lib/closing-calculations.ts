// ============================================================
// CLOSING CALCULATIONS — kalkulasi selisih & algoritma pencocokan nominal
// ============================================================

import type {
  ExpenseInput,
  ClosingCalculation,
  MatchSuggestion,
  KategoriPengeluaran,
} from '@/types';
import { KATEGORI_LABELS } from './formatters';

/** Toleransi pembulatan rupiah saat membandingkan nominal (anti floating point error) */
const EPSILON = 1; // 1 rupiah

/**
 * Hitung total pengeluaran, uang seharusnya, selisih, dan status closing.
 *
 * Rumus:
 *   Uang Seharusnya = Kas Awal + Total Penjualan - Total Pengeluaran
 *   Selisih = Uang Fisik - Uang Seharusnya
 */
export function calculateClosing(
  kasAwal: number,
  totalPenjualan: number,
  uangFisik: number,
  expenses: ExpenseInput[]
): ClosingCalculation {
  const totalPengeluaran = expenses.reduce((sum, e) => sum + (e.jumlah || 0), 0);
  const uangSeharusnya = kasAwal + totalPenjualan - totalPengeluaran;
  const selisih = uangFisik - uangSeharusnya;

  let status: ClosingCalculation['status'] = 'aman';
  if (Math.abs(selisih) > EPSILON) {
    status = selisih > 0 ? 'plus' : 'minus';
  }

  return {
    total_pengeluaran: totalPengeluaran,
    uang_seharusnya: uangSeharusnya,
    selisih,
    status,
  };
}

/**
 * ALGORITMA PENCOCOKAN NOMINAL
 * ----------------------------
 * Mencoba mencocokkan besar selisih dengan kombinasi item pengeluaran yang
 * "umum terjadi" (gas, batu es, makan, belanja, lainnya) untuk menebak item
 * mana yang kemungkinan lupa dicatat.
 *
 * Strategi: subset-sum terbatas. Karena jumlah kategori pengeluaran kecil
 * (maksimal sekitar 5-8 item per closing), kita bisa coba semua kombinasi
 * (2^n) tanpa masalah performa, lalu urutkan hasil berdasarkan:
 *   1. Kecocokan paling presisi (selisih nominal - total kombinasi = 0)
 *   2. Kombinasi dengan jumlah item paling sedikit (penjelasan paling sederhana)
 *
 * Catatan: pengeluaran yang dipakai sebagai kandidat adalah pengeluaran milik
 * closing yang SEDANG diinput. ini masuk akal karena pesan yang ditampilkan
 * ke kasir adalah "coba cek lagi, apakah salah satu dari pengeluaran yang
 * kamu input ini sebenarnya double/lupa dimasukkan ke pencatatan lain", atau
 * bisa juga dipakai dengan daftar "pengeluaran tipikal" yang sering terjadi
 * (lihat findCommonExpenseMatch untuk versi histori-based).
 */
export function findNominalMatch(
  selisihAbs: number,
  expenses: ExpenseInput[]
): MatchSuggestion[] {
  if (selisihAbs <= EPSILON || expenses.length === 0) return [];

  const n = expenses.length;
  const maxCombinations = Math.min(2 ** n, 512); // safety cap
  const suggestions: MatchSuggestion[] = [];

  for (let mask = 1; mask < maxCombinations; mask++) {
    const combo: ExpenseInput[] = [];
    let total = 0;
    for (let i = 0; i < n; i++) {
      if (mask & (1 << i)) {
        combo.push(expenses[i]);
        total += expenses[i].jumlah;
      }
    }

    const diff = Math.abs(total - selisihAbs);
    if (diff <= EPSILON) {
      suggestions.push({ combination: combo, total, confidence: 'exact' });
    } else if (diff <= selisihAbs * 0.05 && diff > EPSILON) {
      // toleransi 5% untuk kombinasi yang "mendekati" (misalnya beda kembalian kecil)
      suggestions.push({ combination: combo, total, confidence: 'close' });
    }
  }

  // urutkan: exact match dulu, lalu kombinasi dengan item paling sedikit
  suggestions.sort((a, b) => {
    if (a.confidence !== b.confidence) {
      return a.confidence === 'exact' ? -1 : 1;
    }
    return a.combination.length - b.combination.length;
  });

  // ambil maksimal 5 saran teratas agar tidak membanjiri UI
  return suggestions.slice(0, 5);
}

/**
 * Versi pencocokan berbasis "pengeluaran tipikal" — dipakai saat kasir belum
 * menginput rincian expenses sama sekali (misal baru isi total pengeluaran
 * gabungan), dengan asumsi nominal-nominal umum seperti pada contoh skenario:
 * gas Rp50.000, batu es Rp20.000, makan Rp90.000, dst.
 *
 * Fungsi ini menerima daftar nominal tipikal (bisa dari rata-rata histori
 * closing sebelumnya milik kasir yang sama) dan mencocokkan dengan selisih.
 */
export function findTypicalExpenseMatch(
  selisihAbs: number,
  typicalAmounts: { kategori: KategoriPengeluaran; jumlah: number }[]
): MatchSuggestion[] {
  const expenseInputs: ExpenseInput[] = typicalAmounts.map((t) => ({
    kategori: t.kategori,
    jumlah: t.jumlah,
  }));
  return findNominalMatch(selisihAbs, expenseInputs);
}

/**
 * Mengubah hasil MatchSuggestion menjadi teks yang siap ditampilkan ke kasir,
 * contoh: "Uang gas Rp50.000 belum dicatat." atau untuk kombinasi >1 item:
 * "Uang gas Rp50.000 belum dicatat. Uang batu es Rp20.000 belum dicatat."
 */
export function formatMatchSuggestionText(
  suggestion: MatchSuggestion,
  formatRupiahFn: (v: number) => string
): string {
  return suggestion.combination
    .map((item) => {
      const label = item.label || KATEGORI_LABELS[item.kategori] || item.kategori;
      return `Uang ${label.toLowerCase()} ${formatRupiahFn(item.jumlah)} kemungkinan belum dicatat.`;
    })
    .join(' ');
}
