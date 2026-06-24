import { notFound } from 'next/navigation';
import Link from 'next/link';
import { Pencil } from 'lucide-react';
import { getClosingReportById } from '@/lib/queries';
import { TopBar } from '@/components/layout/TopBar';
import { Card } from '@/components/ui/Card';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { BalanceScale } from '@/components/closing/BalanceScale';
import { DeleteClosingButton } from '@/components/closing/DeleteClosingButton';
import {
  formatRupiah,
  formatTanggalIndonesia,
  KATEGORI_LABELS,
} from '@/lib/formatters';

export default async function ClosingDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const report = await getClosingReportById(id);

  if (!report) notFound();

  return (
    <>
      <TopBar
        title={formatTanggalIndonesia(report.tanggal)}
        subtitle={report.nama_kasir}
        showBack
        action={
          <div className="flex items-center gap-1">
            <Link
              href={`/closing/${id}/edit`}
              className="flex items-center justify-center w-9 h-9 rounded-full active:bg-white/10 text-white/70 hover:text-white"
            >
              <Pencil size={18} />
            </Link>
            <DeleteClosingButton id={id} />
          </div>
        }
      />

      <div className="max-w-md mx-auto px-4 pt-5 flex flex-col gap-4 pb-8">
        <Card>
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm text-navy-500">Status Closing</p>
            <StatusBadge status={report.status} />
          </div>
          <BalanceScale selisih={report.selisih} status={report.status} />
        </Card>

        <Card>
          <p className="font-display font-semibold text-navy-950 mb-3">Ringkasan</p>
          <div className="flex flex-col gap-2.5 text-sm">
            <div className="flex justify-between">
              <span className="text-navy-500">Kas Awal</span>
              <span className="font-medium tabular text-navy-950">{formatRupiah(report.kas_awal)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-navy-500">Total Penjualan</span>
              <span className="font-medium tabular text-navy-950">{formatRupiah(report.total_penjualan)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-navy-500">Total Pengeluaran</span>
              <span className="font-medium tabular text-navy-950">{formatRupiah(report.total_pengeluaran)}</span>
            </div>
            <div className="flex justify-between border-t border-navy-100 pt-2.5">
              <span className="text-navy-500">Uang Seharusnya</span>
              <span className="font-semibold tabular text-navy-950">{formatRupiah(report.uang_seharusnya)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-navy-500">Uang Fisik</span>
              <span className="font-semibold tabular text-navy-950">{formatRupiah(report.uang_fisik)}</span>
            </div>
          </div>
        </Card>

        {report.expenses && report.expenses.length > 0 && (
          <Card>
            <p className="font-display font-semibold text-navy-950 mb-3">Rincian Pengeluaran</p>
            <div className="flex flex-col gap-2 text-sm">
              {report.expenses.map((expense) => (
                <div key={expense.id} className="flex justify-between">
                  <span className="text-navy-600">
                    {expense.label || KATEGORI_LABELS[expense.kategori]}
                  </span>
                  <span className="font-medium tabular text-navy-950">{formatRupiah(expense.jumlah)}</span>
                </div>
              ))}
            </div>
          </Card>
        )}

        {report.catatan && (
          <Card>
            <p className="font-display font-semibold text-navy-950 mb-2">Catatan</p>
            <p className="text-sm text-navy-700">{report.catatan}</p>
          </Card>
        )}

        {report.edited_at && (
          <p className="text-xs text-navy-400 text-center">
            ✏️ Terakhir diedit: {new Date(report.edited_at).toLocaleString('id-ID')}
          </p>
        )}

        {report.sumber_input === 'ocr' && (
          <p className="text-xs text-navy-400 text-center">
            📷 Data closing ini dimasukkan melalui pembacaan foto (OCR)
          </p>
        )}
      </div>
    </>
  );
}
