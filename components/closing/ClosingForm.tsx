'use client';

import { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Swal from 'sweetalert2';
import { Camera } from 'lucide-react';
import type { ExpenseInput, SumberInput, DiscrepancyReason } from '@/types';
import { calculateClosing } from '@/lib/closing-calculations';
import { formatRupiah, getTodayIso } from '@/lib/formatters';
import { submitClosingReport, submitDiscrepancyReasons } from '@/lib/actions';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { BalanceScale } from '@/components/closing/BalanceScale';
import { ExpenseListInput } from '@/components/closing/ExpenseListInput';
import { SmartReminderChecklist } from '@/components/closing/SmartReminderChecklist';
import { NominalMatchSuggestion } from '@/components/closing/NominalMatchSuggestion';
import { DiscrepancyReasonPicker } from '@/components/closing/DiscrepancyReasonPicker';
import { OcrUploadModal } from '@/components/closing/OcrUploadModal';
import type { OcrExtractionResult } from '@/types';

interface ClosingFormProps {
  namaKasirDefault: string;
  discrepancyReasons: DiscrepancyReason[];
}

const CHECKLIST_PLUS = [
  'Uang gas sudah dihitung?',
  'Uang batu es sudah dihitung?',
  'Semua nota sudah tercatat?',
  'Ada uang titipan?',
  'Ada pemasukan lain yang belum dicatat?',
];

const CHECKLIST_MINUS = [
  'Ada pengeluaran belum dicatat?',
  'Ada nota yang belum masuk?',
  'Ada uang kembalian yang salah?',
  'Ada transaksi batal?',
  'Sudah hitung ulang kas fisik?',
];

export function ClosingForm({ namaKasirDefault, discrepancyReasons }: ClosingFormProps) {
  const router = useRouter();

  const [tanggal, setTanggal] = useState(getTodayIso());
  const [namaKasir, setNamaKasir] = useState(namaKasirDefault);
  const [kasAwal, setKasAwal] = useState<number>(0);
  const [totalPenjualan, setTotalPenjualan] = useState<number>(0);
  const [uangFisik, setUangFisik] = useState<number>(0);
  const [expenses, setExpenses] = useState<ExpenseInput[]>([]);
  const [catatan, setCatatan] = useState('');
  const [sumberInput, setSumberInput] = useState<SumberInput>('manual');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const [showOcrModal, setShowOcrModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [savedReportId, setSavedReportId] = useState<string | null>(null);

  const calculation = useMemo(
    () => calculateClosing(kasAwal, totalPenjualan, uangFisik, expenses),
    [kasAwal, totalPenjualan, uangFisik, expenses]
  );

  const absSelisih = Math.abs(calculation.selisih);

  function handleOcrResult(result: OcrExtractionResult) {
    if (result.kas_awal !== undefined) setKasAwal(result.kas_awal);
    if (result.total_penjualan !== undefined) setTotalPenjualan(result.total_penjualan);

    const ocrExpenses: ExpenseInput[] = [];
    if (result.belanja) ocrExpenses.push({ kategori: 'belanja', jumlah: result.belanja });
    if (result.gas) ocrExpenses.push({ kategori: 'gas', jumlah: result.gas });
    if (result.batu_es) ocrExpenses.push({ kategori: 'batu_es', jumlah: result.batu_es });
    if (result.makan) ocrExpenses.push({ kategori: 'makan', jumlah: result.makan });
    if (ocrExpenses.length > 0) setExpenses((prev) => [...prev, ...ocrExpenses]);

    setSumberInput('ocr');
    setShowOcrModal(false);

    Swal.fire({
      icon: 'info',
      title: 'Data berhasil dibaca',
      text: 'Cek lagi semua angka sebelum disimpan ya, hasil OCR kadang kurang presisi.',
      confirmButtonColor: '#0e1f3d',
    });
  }

  function validate(): boolean {
    const newErrors: Record<string, string> = {};
    if (!namaKasir.trim()) newErrors.namaKasir = 'Nama kasir wajib diisi.';
    if (!tanggal) newErrors.tanggal = 'Tanggal wajib diisi.';
    if (totalPenjualan <= 0) newErrors.totalPenjualan = 'Total penjualan harus lebih dari 0.';
    if (uangFisik < 0) newErrors.uangFisik = 'Uang fisik tidak boleh negatif.';
    if (kasAwal < 0) newErrors.kasAwal = 'Kas awal tidak boleh negatif.';
    const negativeExpense = expenses.find((e) => e.jumlah < 0);
    if (negativeExpense) newErrors.expenses = 'Nominal pengeluaran tidak boleh negatif.';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }

  async function showChecklistModal(status: 'plus' | 'minus'): Promise<boolean> {
    const checklist = status === 'plus' ? CHECKLIST_PLUS : CHECKLIST_MINUS;
    const title = status === 'plus' ? '⚠️ Selisih Plus — Cek Dulu!' : '⚠️ Selisih Minus — Cek Dulu!';

    const checkboxHtml = checklist
      .map(
        (item, i) =>
          `<label style="display:flex;align-items:flex-start;gap:8px;margin:8px 0;text-align:left;font-size:14px;cursor:pointer;">
            <input type="checkbox" id="cl_${i}" style="margin-top:2px;flex-shrink:0;" />
            <span>${item}</span>
          </label>`
      )
      .join('');

    const result = await Swal.fire({
      title,
      html: `<div style="text-align:left">${checkboxHtml}</div>`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Lanjut Submit',
      cancelButtonText: 'Cek Ulang',
      confirmButtonColor: '#0e1f3d',
      preConfirm: () => {
        const unchecked = checklist.filter((_, i) => {
          const el = document.getElementById(`cl_${i}`) as HTMLInputElement;
          return !el?.checked;
        });
        if (unchecked.length > 0) {
          Swal.showValidationMessage(`Wajib centang semua item checklist dulu!`);
          return false;
        }
        return true;
      },
    });

    return result.isConfirmed;
  }

  async function handleSubmit() {
    if (!validate()) {
      Swal.fire({
        icon: 'warning',
        title: 'Data belum lengkap',
        text: 'Periksa kembali isian form.',
        confirmButtonColor: '#0e1f3d',
      });
      return;
    }

    if (isSubmitting) return;

    // Notifikasi cerdas selisih besar
    if (absSelisih > 100000) {
      const cont = await Swal.fire({
        icon: 'error',
        title: '🚨 Selisih sangat besar!',
        text: `Selisih ${formatRupiah(absSelisih)} melebihi Rp100.000. Pastikan data sudah benar sebelum submit.`,
        showCancelButton: true,
        confirmButtonText: 'Ya, tetap submit',
        cancelButtonText: 'Cek ulang',
        confirmButtonColor: '#dc2626',
      });
      if (!cont.isConfirmed) return;
    } else if (absSelisih > 50000) {
      const cont = await Swal.fire({
        icon: 'warning',
        title: '⚠️ Selisih cukup besar',
        text: `Selisih ${formatRupiah(absSelisih)} melebihi Rp50.000. Sudah yakin?`,
        showCancelButton: true,
        confirmButtonText: 'Lanjut',
        cancelButtonText: 'Cek ulang',
        confirmButtonColor: '#0e1f3d',
      });
      if (!cont.isConfirmed) return;
    }

    // Checklist wajib jika ada selisih
    if (calculation.status === 'plus') {
      const passed = await showChecklistModal('plus');
      if (!passed) return;
    } else if (calculation.status === 'minus') {
      const passed = await showChecklistModal('minus');
      if (!passed) return;
    }

    setIsSubmitting(true);

    const result = await submitClosingReport({
      tanggal,
      nama_kasir: namaKasir,
      kas_awal: kasAwal,
      total_penjualan: totalPenjualan,
      uang_fisik: uangFisik,
      expenses,
      catatan,
      sumber_input: sumberInput,
    });

    setIsSubmitting(false);

    if (!result.success || !result.reportId) {
      Swal.fire({
        icon: 'error',
        title: 'Gagal menyimpan',
        text: result.error || 'Terjadi kesalahan, coba lagi.',
        confirmButtonColor: '#0e1f3d',
      });
      return;
    }

    if (calculation.status === 'aman') {
      await Swal.fire({
        icon: 'success',
        title: 'Closing tersimpan!',
        text: 'Aman, nggak ada selisih. Kerja bagus!',
        confirmButtonColor: '#0e1f3d',
      });
      router.push('/dashboard');
      return;
    }

    setSavedReportId(result.reportId);
  }

  async function handleSaveReasons(reasonIds: string[], keterangan?: string) {
    if (!savedReportId) return;
    await submitDiscrepancyReasons(savedReportId, reasonIds, keterangan);
    router.push(`/closing/${savedReportId}`);
  }

  function handleSkipReasons() {
    if (!savedReportId) return;
    router.push(`/closing/${savedReportId}`);
  }

  if (savedReportId) {
    return (
      <div className="max-w-md mx-auto px-4 pt-5">
        <Card>
          <p className="font-display font-semibold text-navy-950 mb-1">
            Closing tersimpan ✅
          </p>
          <p className="text-sm text-navy-500 mb-4">
            Ada selisih nih. Mau catat penyebabnya sekarang?
          </p>
          <DiscrepancyReasonPicker
            reasons={discrepancyReasons}
            onSubmit={handleSaveReasons}
            onSkip={handleSkipReasons}
          />
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto px-4 pt-5 flex flex-col gap-4 pb-8">
      <button
        type="button"
        onClick={() => setShowOcrModal(true)}
        className="flex items-center justify-center gap-2 rounded-xl border-2 border-dashed border-navy-200 text-navy-600 py-3 text-sm font-medium active:bg-navy-50"
      >
        <Camera size={18} /> Upload foto catatan closing (opsional)
      </button>

      <Card className="flex flex-col gap-4">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Input
              label="Tanggal"
              type="date"
              value={tanggal}
              onChange={(e) => { setTanggal(e.target.value); setErrors((p) => ({ ...p, tanggal: '' })); }}
            />
            {errors.tanggal && <p className="text-xs text-red-500 mt-1">{errors.tanggal}</p>}
          </div>
          <div>
            <Input
              label="Nama Kasir"
              value={namaKasir}
              onChange={(e) => { setNamaKasir(e.target.value); setErrors((p) => ({ ...p, namaKasir: '' })); }}
            />
            {errors.namaKasir && <p className="text-xs text-red-500 mt-1">{errors.namaKasir}</p>}
          </div>
        </div>

        <div>
          <Input
            label="Kas Awal"
            type="number"
            inputMode="numeric"
            prefix="Rp"
            placeholder="0"
            value={kasAwal || ''}
            onChange={(e) => { setKasAwal(Math.max(0, Number(e.target.value) || 0)); setErrors((p) => ({ ...p, kasAwal: '' })); }}
          />
          {errors.kasAwal && <p className="text-xs text-red-500 mt-1">{errors.kasAwal}</p>}
        </div>

        <div>
          <Input
            label="Total Penjualan"
            type="number"
            inputMode="numeric"
            prefix="Rp"
            placeholder="0"
            value={totalPenjualan || ''}
            onChange={(e) => { setTotalPenjualan(Math.max(0, Number(e.target.value) || 0)); setErrors((p) => ({ ...p, totalPenjualan: '' })); }}
          />
          {errors.totalPenjualan && <p className="text-xs text-red-500 mt-1">{errors.totalPenjualan}</p>}
        </div>
      </Card>

      <Card>
        <p className="font-display font-semibold text-navy-950 mb-3">Pengeluaran</p>
        <ExpenseListInput expenses={expenses} onChange={setExpenses} />
        {errors.expenses && <p className="text-xs text-red-500 mt-1">{errors.expenses}</p>}
      </Card>

      <Card>
        <div>
          <Input
            label="Uang Fisik Saat Closing"
            type="number"
            inputMode="numeric"
            prefix="Rp"
            placeholder="0"
            value={uangFisik || ''}
            onChange={(e) => { setUangFisik(Math.max(0, Number(e.target.value) || 0)); setErrors((p) => ({ ...p, uangFisik: '' })); }}
            hint="Hasil hitung uang tunai di laci kasir"
          />
          {errors.uangFisik && <p className="text-xs text-red-500 mt-1">{errors.uangFisik}</p>}
        </div>
      </Card>

      {(totalPenjualan > 0 || uangFisik > 0) && (
        <Card>
          <BalanceScale selisih={calculation.selisih} status={calculation.status} />
          {absSelisih > 50000 && (
            <div className={`mt-2 rounded-lg px-3 py-2 text-sm font-medium ${absSelisih > 100000 ? 'bg-red-50 text-red-700' : 'bg-amber-50 text-amber-700'}`}>
              {absSelisih > 100000 ? '🚨 Selisih sangat besar! Cek ulang data.' : '⚠️ Selisih cukup besar. Pastikan sudah benar.'}
            </div>
          )}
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

      {calculation.status !== 'aman' && uangFisik > 0 && (
        <NominalMatchSuggestion selisih={calculation.selisih} expenses={expenses} />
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
        Simpan Closing
      </Button>

      {showOcrModal && (
        <OcrUploadModal
          onClose={() => setShowOcrModal(false)}
          onConfirm={handleOcrResult}
        />
      )}
    </div>
  );
}
