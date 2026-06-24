import Link from 'next/link';
import { Plus, ArrowRight, TrendingUp, BarChart3, History, Activity } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { getClosingReports } from '@/lib/queries';
import { TopBar } from '@/components/layout/TopBar';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { BackupRestore } from '@/components/closing/BackupRestore';
import { formatSelisih, formatRupiah, formatTanggalIndonesia, getTodayIso } from '@/lib/formatters';
import { LogoutButton } from '@/components/layout/LogoutButton';

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const { data: profile } = await supabase
    .from('users')
    .select('nama_kasir, nama_toko')
    .eq('id', user?.id)
    .single();

  const reports = await getClosingReports(200);
  const today = getTodayIso();
  const todayReport = reports.find((r) => r.tanggal === today);

  const todayReports = reports.filter((r) => r.tanggal === today);
  const totalPenjualanHariIni = todayReports.reduce((s, r) => s + r.total_penjualan, 0);
  const totalPengeluaranHariIni = todayReports.reduce((s, r) => s + r.total_pengeluaran, 0);
  const totalSelisihHariIni = todayReports.reduce((s, r) => s + r.selisih, 0);

  const currentMonth = new Date().getMonth();
  const currentYear = new Date().getFullYear();
  const bulanIni = reports.filter((r) => {
    const d = new Date(r.tanggal);
    return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
  });
  const totalSelisihBulanIni = bulanIni.reduce((sum, r) => sum + r.selisih, 0);
  const recentReports = reports.slice(0, 5);

  return (
    <>
      <TopBar
        title={`Halo, ${profile?.nama_kasir || 'Kasir'} 👋`}
        subtitle={profile?.nama_toko || 'Smart Closing Kasir'}
        action={<LogoutButton />}
      />

      <div className="max-w-md mx-auto px-4 pt-5 flex flex-col gap-5 pb-8">
        {/* Status closing hari ini */}
        {todayReport ? (
          <Card className="border-l-4" style={{ borderLeftColor: 'var(--color-navy-900)' }}>
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm text-navy-500">Closing hari ini</p>
              <StatusBadge status={todayReport.status} size="sm" />
            </div>
            <p className="font-display text-2xl font-bold tabular text-navy-950">
              {formatSelisih(todayReport.selisih)}
            </p>
            <Link
              href={`/closing/${todayReport.id}`}
              className="inline-flex items-center gap-1 text-sm text-navy-600 font-medium mt-2"
            >
              Lihat detail <ArrowRight size={14} />
            </Link>
          </Card>
        ) : (
          <Card className="bg-navy-900 text-white">
            <p className="text-sm text-navy-100/70 mb-1">Belum ada closing hari ini</p>
            <p className="font-display font-semibold mb-4">
              Yuk mulai closing biar nggak numpuk besok.
            </p>
            <Link href="/closing/baru">
              <Button variant="secondary" fullWidth className="bg-white text-navy-900 hover:bg-navy-50">
                <Plus size={18} /> Mulai Closing Sekarang
              </Button>
            </Link>
          </Card>
        )}

        {/* Summary harian */}
        <div>
          <p className="font-display font-semibold text-navy-950 mb-3">Ringkasan Hari Ini</p>
          <div className="grid grid-cols-2 gap-3">
            <Card padding="sm">
              <p className="text-xs text-navy-500 mb-1">Total Closing</p>
              <p className="font-display text-xl font-bold text-navy-950">{todayReports.length}</p>
            </Card>
            <Card padding="sm">
              <p className="text-xs text-navy-500 mb-1">Total Penjualan</p>
              <p className="font-display text-base font-bold tabular text-navy-950">{formatRupiah(totalPenjualanHariIni)}</p>
            </Card>
            <Card padding="sm">
              <p className="text-xs text-navy-500 mb-1">Total Pengeluaran</p>
              <p className="font-display text-base font-bold tabular text-navy-950">{formatRupiah(totalPengeluaranHariIni)}</p>
            </Card>
            <Card padding="sm">
              <p className="text-xs text-navy-500 mb-1">Total Selisih</p>
              <p className={`font-display text-base font-bold tabular ${totalSelisihHariIni === 0 ? 'text-navy-950' : totalSelisihHariIni > 0 ? 'text-status-plus' : 'text-status-minus'}`}>
                {formatSelisih(totalSelisihHariIni)}
              </p>
            </Card>
          </div>
        </div>

        {/* Ringkasan bulan ini */}
        <Card>
          <div className="flex items-center gap-2 mb-3">
            <TrendingUp size={18} className="text-navy-600" />
            <p className="font-display font-semibold text-navy-950">Bulan Ini</p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <p className="text-xs text-navy-500 mb-1">Total closing</p>
              <p className="font-display text-xl font-bold text-navy-950">{bulanIni.length}</p>
            </div>
            <div>
              <p className="text-xs text-navy-500 mb-1">Total selisih</p>
              <p className={`font-display text-xl font-bold tabular ${totalSelisihBulanIni === 0 ? 'text-navy-950' : totalSelisihBulanIni > 0 ? 'text-status-plus' : 'text-status-minus'}`}>
                {formatSelisih(totalSelisihBulanIni)}
              </p>
            </div>
          </div>
          <Link href="/statistik" className="inline-flex items-center gap-1 text-sm text-navy-600 font-medium mt-3">
            <BarChart3 size={14} /> Lihat statistik lengkap <ArrowRight size={14} />
          </Link>
        </Card>

        {/* Riwayat terbaru */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <p className="font-display font-semibold text-navy-950">Riwayat Terbaru</p>
            <Link href="/riwayat" className="text-sm text-navy-600 font-medium flex items-center gap-1">
              <History size={13} /> Lihat semua
            </Link>
          </div>

          {recentReports.length === 0 ? (
            <Card className="text-center py-8">
              <p className="text-navy-500 text-sm">Belum ada riwayat closing.</p>
            </Card>
          ) : (
            <div className="flex flex-col gap-2">
              {recentReports.map((report) => (
                <Link key={report.id} href={`/closing/${report.id}`}>
                  <Card padding="sm" className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-navy-950">
                        {formatTanggalIndonesia(report.tanggal)}
                      </p>
                      <p className="text-xs text-navy-500">{report.nama_kasir}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-display text-sm font-bold tabular text-navy-950">
                        {formatSelisih(report.selisih)}
                      </p>
                      <StatusBadge status={report.status} size="sm" />
                    </div>
                  </Card>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Backup & Activity */}
        <Card>
          <div className="flex items-center gap-2 mb-3">
            <p className="font-display font-semibold text-navy-950 flex-1">Backup & Tools</p>
            <Link href="/activity-log" className="text-xs text-navy-500 flex items-center gap-1">
              <Activity size={12} /> Activity Log
            </Link>
          </div>
          <BackupRestore reports={reports} />
        </Card>
      </div>
    </>
  );
}
