'use client';

import { useState } from 'react';
import Swal from 'sweetalert2';
import { RotateCcw } from 'lucide-react';
import type { ClosingReport } from '@/types';
import { Card } from '@/components/ui/Card';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { formatTanggalIndonesia, formatSelisih } from '@/lib/formatters';
import { restoreClosingReportAction } from '@/lib/actions';
import { useRouter } from 'next/navigation';

interface RecycleBinListProps {
  reports: ClosingReport[];
}

export function RecycleBinList({ reports: initialReports }: RecycleBinListProps) {
  const router = useRouter();
  const [reports, setReports] = useState(initialReports);
  const [restoring, setRestoring] = useState<string | null>(null);

  async function handleRestore(id: string) {
    const confirm = await Swal.fire({
      title: 'Restore data ini?',
      text: 'Data akan kembali ke riwayat closing.',
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Ya, restore',
      cancelButtonText: 'Batal',
      confirmButtonColor: '#0e1f3d',
    });
    if (!confirm.isConfirmed) return;

    setRestoring(id);
    const result = await restoreClosingReportAction(id);
    setRestoring(null);

    if (!result.success) {
      Swal.fire({ icon: 'error', title: 'Gagal restore', text: result.error || '', confirmButtonColor: '#0e1f3d' });
      return;
    }

    setReports((prev) => prev.filter((r) => r.id !== id));
    router.refresh();
    Swal.fire({ icon: 'success', title: 'Berhasil direstore!', timer: 1200, showConfirmButton: false });
  }

  if (reports.length === 0) {
    return (
      <Card className="text-center py-12">
        <p className="text-4xl mb-3">🗑️</p>
        <p className="text-navy-500 text-sm">Recycle bin kosong.</p>
      </Card>
    );
  }

  return (
    <div className="flex flex-col gap-2 pb-6">
      <p className="text-xs text-navy-400 mb-1">
        Data di sini bisa direstore kapan saja.
      </p>
      {reports.map((report) => (
        <Card key={report.id} padding="sm" className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-navy-950">
              {formatTanggalIndonesia(report.tanggal)}
            </p>
            <p className="text-xs text-navy-500">{report.nama_kasir}</p>
            <StatusBadge status={report.status} size="sm" />
          </div>
          <div className="flex items-center gap-3">
            <div className="text-right">
              <p className="font-display text-sm font-bold tabular text-navy-950">
                {formatSelisih(report.selisih)}
              </p>
            </div>
            <button
              onClick={() => handleRestore(report.id)}
              disabled={restoring === report.id}
              className="flex items-center gap-1 text-xs font-medium text-navy-600 border border-navy-200 rounded-lg px-2.5 py-1.5 active:bg-navy-50 disabled:opacity-40"
            >
              <RotateCcw size={13} />
              {restoring === report.id ? '...' : 'Restore'}
            </button>
          </div>
        </Card>
      ))}
    </div>
  );
}
