'use client';

import { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Swal from 'sweetalert2';
import type { ClosingReport, ExpenseInput, DiscrepancyReason } from '@/types';
import { calculateClosing } from '@/lib/closing-calculations';
import { formatRupiah } from '@/lib/formatters';
import { editClosingReport } from '@/lib/actions';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { BalanceScale } from '@/components/closing/BalanceScale';
import { ExpenseListInput } from '@/components/closing/ExpenseListInput';
import { SmartReminderChecklist } from '@/components/closing/SmartReminderChecklist';

interface EditClosingFormProps {
  report: ClosingReport;
  namaKasirDefault: string;
  discrepancyReasons: DiscrepancyReason[];
}

export function EditClosingForm({ report }: EditClosingFormProps) {
  const router = useRouter();

  const [tanggal, setTanggal] = useState(report.tanggal);
  const [namaKasir, setNamaKasir] = useState(report.nama_kasir);
  const [kasAwal, setKasAwal] = useState<number>(report.kas_awal);
  const [totalPenjualan, setTotalPenjualan] = useState<number>(report.total_penjualan);
  const [uangFisik, setUangFisik] = useState<number>(report.uang_fisik);
  const [expenses, setExpenses] = useState<ExpenseInput[]>(
    (report.expenses || []).map((e) => ({
      kategori: e.kategori,
      label: e.label || undefined,
      jumlah: e.jumlah,
    }))
  );
  const [catatan, setCatatan] = useState(report.catatan || '');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const calculation = useMemo(
    () => calculateClosing(kasAwal, totalPenjualan, uangFisik, expenses),
    [kasAwal, totalPenjualan, uangFisik, expenses]
  );

  async function handleSubmit() {
    if (!namaKasir || totalPenjualan <= 0) {
      Swal.fire({
        icon: 'warning',
        title: 'Data belum lengkap',
        text: 'Pastikan nama kasir dan total penjualan sudah diisi.',
        confirmButtonColor: '#0e1f3d',
      });
      return;
    }

    const confirm = await Swal.fire({
      title: 'Simpan perubahan?',
      text: 'Data closing akan diperbarui.',
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Ya, simpan',
      cancelButtonText: 'Batal',
      confirmButtonColor: '#0e1f3d',
    });

    if (!confirm.isConfirmed) return;

    setIsSubmitting(true);

    const result = await editClosingReport(report.id, {
      tanggal,
      nama_kasir: namaKasir,
      kas_awal: kasAwal,
      total_penjualan: totalPenjualan,
      uang_fisik: uangFisik,
      expenses,
      catatan,
      sumber_input: report.sumber_input,
    });

    setIsSubmitting(false);

    if (!result.success) {
      Swal.fire({
        icon: 'error',
        title: 'Gagal menyimpan',
        text: result.error || 'Terjadi kesalahan, coba lagi.',
        confirmButtonColor: '#0e1f3d',
      });
      return;
    }

    await Swal.fire({
      icon: 'success',
      title: 'Berhasil diperbarui!',
      text: 'Data closing sudah diupdate.',
      confirmButtonColor: '#0e1f3d',
      timer: 1500,
      showConfirmButton: false,
    });

    router.push(`/closing/${report.id}`);
  }

  return (
    <div className="max-w-md mx-auto px-4 pt-5 flex flex-col gap-4 pb-8">
      <Card className="flex flex-col gap-4">
        <div className="grid grid-cols-2 gap-3">
          <Input
            label="Tanggal"
            type="date"
            value={tanggal}
            onChange={(e) => setTanggal(e.target.value)}
          />
          <Input
            label="Nama Kasir"
            value={namaKasir}
            onChange={(e) => setNamaKasir(e.target.value)}
          />
        </div>
        <Input
          label="Kas Awal"
          type="number"
          inputMode="numeric"
          prefix="Rp"
          placeholder="0"
          value={kasAwal || ''}
          onChange={(e) => setKasAwal(Number(e.target.value) || 0)}
        />
        <Input
          label="Total Penjualan"
          type="number"
          inputMode="numeric"
          prefix="Rp"
          placeholder="0"
          value={totalPenjualan || ''}
          onChange={(e) => setTotalPenjualan(Number(e.target.value) || 0)}
        />
      </Card>

      <Card>
        <p className="font-display font-semibold text-navy-950 mb-3">Pengeluaran</p>
        <ExpenseListInput expenses={expenses} onChange={setExpenses} />
      </Card>

      <Card>
        <Input
          label="Uang Fisik Saat Closing"
          type="number"
          inputMode="numeric"
          prefix="Rp"
          placeholder="0"
          value={uangFisik || ''}
          onChange={(e) => setUangFisik(Number(e.target.value) || 0)}
          hint="Hasil hitung uang tunai di laci kasir"
        />
      </Card>

      {(totalPenjualan > 0 || uangFisik > 0) && (
        <Card>
          <BalanceScale selisih={calculation.selisih} status={calculation.status} />
          <div className="grid grid-cols-2 gap-2 text-center border-t border-navy-100 pt-3 mt-1">
            <div>
              <p className="text-xs text-navy-500">Total Pengeluaran</p>
              <p className="font-display font-semibold tabular text-navy-900">
                {formatRupiah(calculation.total_pengeluaran)}
              </p>
            </div>
            <div>
              <p className="text-xs text-navy-500">Uang Seharusnya</p>
              <p className="font-display font-semibold tabular text-navy-900">
                {formatRupiah(calculation.uang_seharusnya)}
              </p>
            </div>
          </div>
        </Card>
      )}

      {calculation.status !== 'aman' && uangFisik > 0 && (
        <SmartReminderChecklist status={calculation.status} />
      )}

      <Card>
        <label className="block text-sm font-medium text-navy-800 mb-1.5">
          Catatan (opsional)
        </label>
        <textarea
          value={catatan}
          onChange={(e) => setCatatan(e.target.value)}
          rows={2}
          placeholder="Catatan tambahan untuk closing ini..."
          className="w-full rounded-xl border border-navy-100 px-3.5 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-navy-600"
        />
      </Card>

      <Button size="lg" fullWidth isLoading={isSubmitting} onClick={handleSubmit}>
        Simpan Perubahan
      </Button>
    </div>
  );
}
