'use client';

import { useState } from 'react';
import { Download } from 'lucide-react';
import Swal from 'sweetalert2';
import type { ClosingReport } from '@/types';
import { formatRupiah, formatTanggalIndonesia } from '@/lib/formatters';

interface ExportButtonProps {
  reports: ClosingReport[];
}

export function ExportButton({ reports }: ExportButtonProps) {
  const [isExporting, setIsExporting] = useState(false);

  async function handleExportExcel() {
    setIsExporting(true);
    try {
      const XLSX = await import('xlsx');
      const rows = reports.map((r) => ({
        'Tanggal': r.tanggal,
        'Nama Kasir': r.nama_kasir,
        'Kas Awal': r.kas_awal,
        'Total Penjualan': r.total_penjualan,
        'Total Pengeluaran': r.total_pengeluaran,
        'Uang Seharusnya': r.uang_seharusnya,
        'Uang Fisik': r.uang_fisik,
        'Selisih': r.selisih,
        'Status': r.status,
        'Catatan': r.catatan || '',
      }));

      const ws = XLSX.utils.json_to_sheet(rows);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Closing Report');
      XLSX.writeFile(wb, `laporan-closing-${new Date().toISOString().split('T')[0]}.xlsx`);
    } catch {
      Swal.fire({ icon: 'error', title: 'Gagal export', text: 'Terjadi kesalahan saat export Excel.', confirmButtonColor: '#0e1f3d' });
    } finally {
      setIsExporting(false);
    }
  }

  async function handleExportPDF() {
    setIsExporting(true);
    try {
      const { default: jsPDF } = await import('jspdf');
      const { default: autoTable } = await import('jspdf-autotable');

      const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(16);
      doc.text('Laporan Closing Kasir', 14, 18);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      doc.text(`Dicetak: ${new Date().toLocaleDateString('id-ID', { dateStyle: 'long' })}`, 14, 26);
      doc.text(`Total data: ${reports.length} closing`, 14, 32);

      autoTable(doc, {
        startY: 38,
        head: [['Tanggal', 'Kasir', 'Penjualan', 'Pengeluaran', 'Selisih', 'Status']],
        body: reports.map((r) => [
          formatTanggalIndonesia(r.tanggal),
          r.nama_kasir,
          formatRupiah(r.total_penjualan),
          formatRupiah(r.total_pengeluaran),
          formatRupiah(r.selisih),
          r.status.toUpperCase(),
        ]),
        styles: { fontSize: 8, cellPadding: 2 },
        headStyles: { fillColor: [14, 31, 61] },
        alternateRowStyles: { fillColor: [245, 247, 250] },
      });

      doc.save(`laporan-closing-${new Date().toISOString().split('T')[0]}.pdf`);
    } catch (err) {
      console.error(err);
      Swal.fire({ icon: 'error', title: 'Gagal export', text: 'Terjadi kesalahan saat export PDF.', confirmButtonColor: '#0e1f3d' });
    } finally {
      setIsExporting(false);
    }
  }

  async function handleExport() {
    const result = await Swal.fire({
      title: 'Export Laporan',
      text: `Export ${reports.length} data closing`,
      icon: 'question',
      showCancelButton: true,
      showDenyButton: true,
      confirmButtonText: '📊 Excel',
      denyButtonText: '📄 PDF',
      cancelButtonText: 'Batal',
      confirmButtonColor: '#0e1f3d',
      denyButtonColor: '#dc2626',
    });

    if (result.isConfirmed) await handleExportExcel();
    else if (result.isDenied) await handleExportPDF();
  }

  return (
    <button
      onClick={handleExport}
      disabled={isExporting || reports.length === 0}
      className="flex items-center gap-1.5 text-sm font-medium px-3.5 py-2 rounded-xl border border-navy-200 bg-white text-navy-700 active:bg-navy-50 disabled:opacity-40"
    >
      <Download size={15} />
      {isExporting ? 'Mengekspor...' : 'Export'}
    </button>
  );
}
