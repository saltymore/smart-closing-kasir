// ============================================================
// STATISTICS — kalkulasi statistik bulanan & analisis pola penyebab
// ============================================================

import { createClient } from '@/lib/supabase/server';
import type { ClosingReport, MonthlyStats, PatternAnalysis, DiscrepancyHistory } from '@/types';

/**
 * Hitung statistik bulanan dari daftar closing report.
 * Jika `month`/`year` tidak diberikan, default ke bulan & tahun saat ini.
 */
export function calculateMonthlyStats(
  reports: ClosingReport[],
  month?: number,
  year?: number
): MonthlyStats {
  const now = new Date();
  const targetMonth = month ?? now.getMonth();
  const targetYear = year ?? now.getFullYear();

  const filtered = reports.filter((r) => {
    const d = new Date(r.tanggal + 'T00:00:00');
    return d.getMonth() === targetMonth && d.getFullYear() === targetYear;
  });

  const jumlahPlus = filtered.filter((r) => r.status === 'plus').length;
  const jumlahMinus = filtered.filter((r) => r.status === 'minus').length;
  const jumlahAman = filtered.filter((r) => r.status === 'aman').length;

  const totalUangPlus = filtered
    .filter((r) => r.status === 'plus')
    .reduce((sum, r) => sum + r.selisih, 0);

  const totalUangMinus = filtered
    .filter((r) => r.status === 'minus')
    .reduce((sum, r) => sum + r.selisih, 0);

  const rataRataSelisih =
    filtered.length > 0
      ? filtered.reduce((sum, r) => sum + r.selisih, 0) / filtered.length
      : 0;

  const dailyData = filtered
    .map((r) => ({ tanggal: r.tanggal, selisih: r.selisih, status: r.status }))
    .sort((a, b) => a.tanggal.localeCompare(b.tanggal));

  return {
    total_closing: filtered.length,
    jumlah_plus: jumlahPlus,
    jumlah_minus: jumlahMinus,
    jumlah_aman: jumlahAman,
    total_uang_plus: totalUangPlus,
    total_uang_minus: totalUangMinus,
    rata_rata_selisih: rataRataSelisih,
    daily_data: dailyData,
  };
}

/**
 * Analisis pola penyebab selisih dari histori (discrepancy_history) milik user.
 * Mengembalikan daftar penyebab yang diurutkan dari yang paling sering terjadi.
 */
export async function getDiscrepancyPatternAnalysis(): Promise<PatternAnalysis[]> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return [];

  const { data, error } = await supabase
    .from('discrepancy_history')
    .select('*, discrepancy_reasons(*)')
    .eq('user_id', user.id);

  if (error || !data) {
    console.error('getDiscrepancyPatternAnalysis error:', error?.message);
    return [];
  }

  const history = data as DiscrepancyHistory[];
  const total = history.length;
  if (total === 0) return [];

  const countByReason = new Map<string, { reason: PatternAnalysis['reason']; count: number }>();

  for (const h of history) {
    if (!h.discrepancy_reasons) continue;
    const existing = countByReason.get(h.discrepancy_reason_id);
    if (existing) {
      existing.count++;
    } else {
      countByReason.set(h.discrepancy_reason_id, {
        reason: h.discrepancy_reasons,
        count: 1,
      });
    }
  }

  const results: PatternAnalysis[] = Array.from(countByReason.values()).map(
    ({ reason, count }) => ({
      reason,
      count,
      percentage: Math.round((count / total) * 100),
    })
  );

  results.sort((a, b) => b.count - a.count);
  return results;
}

/**
 * Mencari penyebab yang paling mungkin berdasarkan histori, untuk nominal
 * selisih tertentu. Dipakai untuk menampilkan pesan seperti:
 * "Berdasarkan histori sebelumnya, penyebab paling sering adalah uang gas
 * belum dicatat."
 *
 * Catatan: fungsi ini mengembalikan penyebab paling sering SECARA UMUM
 * (tidak difilter berdasarkan kategori_terkait vs nominal spesifik) karena
 * data histori tidak selalu menyimpan nominal — kombinasi dengan
 * findNominalMatch di closing-calculations.ts memberi konteks nominal,
 * sementara fungsi ini memberi konteks "kebiasaan" kasir.
 */
export function getMostLikelyReasonText(patterns: PatternAnalysis[]): string | null {
  if (patterns.length === 0) return null;
  const top = patterns[0];
  return `Berdasarkan histori sebelumnya, penyebab paling sering adalah ${top.reason.label.toLowerCase()} (${top.percentage}% dari semua kejadian selisih).`;
}
