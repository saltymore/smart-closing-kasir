import { getClosingReports } from '@/lib/queries';
import { calculateMonthlyStats, getDiscrepancyPatternAnalysis } from '@/lib/statistics';
import { TopBar } from '@/components/layout/TopBar';
import { Card } from '@/components/ui/Card';
import { DailyDiscrepancyChart } from '@/components/stats/DailyDiscrepancyChart';
import { PatternAnalysisCard } from '@/components/stats/PatternAnalysisCard';
import { formatRupiah, formatSelisih } from '@/lib/formatters';

export default async function StatistikPage() {
  const reports = await getClosingReports(200);
  const stats = calculateMonthlyStats(reports);
  const patterns = await getDiscrepancyPatternAnalysis();

  const namaBulan = new Date().toLocaleDateString('id-ID', {
    month: 'long',
    year: 'numeric',
  });

  return (
    <>
      <TopBar title="Statistik" subtitle={namaBulan} />

      <div className="max-w-md mx-auto px-4 pt-5 flex flex-col gap-4">
        {/* Ringkasan angka */}
        <div className="grid grid-cols-2 gap-3">
          <Card padding="sm">
            <p className="text-xs text-navy-500 mb-1">Total Closing</p>
            <p className="font-display text-2xl font-bold text-navy-950">
              {stats.total_closing}
            </p>
          </Card>
          <Card padding="sm">
            <p className="text-xs text-navy-500 mb-1">Rata-rata Selisih</p>
            <p className="font-display text-2xl font-bold tabular text-navy-950">
              {formatSelisih(Math.round(stats.rata_rata_selisih))}
            </p>
          </Card>
          <Card padding="sm" className="bg-status-aman-bg border-status-aman/20">
            <p className="text-xs text-status-aman mb-1">🟢 Aman</p>
            <p className="font-display text-xl font-bold text-status-aman">
              {stats.jumlah_aman}
            </p>
          </Card>
          <Card padding="sm" className="bg-status-plus-bg border-status-plus/20">
            <p className="text-xs text-status-plus mb-1">🟡 Ngeplus</p>
            <p className="font-display text-xl font-bold text-status-plus">
              {stats.jumlah_plus}
            </p>
          </Card>
        </div>

        <Card padding="sm" className="bg-status-minus-bg border-status-minus/20">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-status-minus mb-1">🔴 Closing Minus</p>
              <p className="font-display text-xl font-bold text-status-minus">
                {stats.jumlah_minus} kali
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs text-status-minus mb-1">Total uang minus</p>
              <p className="font-display font-semibold tabular text-status-minus">
                {formatRupiah(stats.total_uang_minus)}
              </p>
            </div>
          </div>
        </Card>

        {/* Grafik harian */}
        <Card>
          <p className="font-display font-semibold text-navy-950 mb-2">
            Grafik Selisih Harian
          </p>
          <DailyDiscrepancyChart dailyData={stats.daily_data} />
          <div className="flex items-center gap-4 justify-center mt-2 text-xs text-navy-500">
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-status-aman" /> Aman
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-status-plus" /> Plus
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-status-minus" /> Minus
            </span>
          </div>
        </Card>

        {/* Analisis pola */}
        <PatternAnalysisCard patterns={patterns} />
      </div>
    </>
  );
}
