'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import Swal from 'sweetalert2';
import { Pencil, Trash2 } from 'lucide-react';
import type { ClosingReport, StatusClosing } from '@/types';
import { Card } from '@/components/ui/Card';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { formatSelisih, formatTanggalIndonesia } from '@/lib/formatters';
import { deleteClosingReport } from '@/lib/actions';
import { useRouter } from 'next/navigation';

interface RiwayatListProps {
  reports: ClosingReport[];
}

const FILTERS: { value: StatusClosing | 'semua'; label: string }[] = [
  { value: 'semua', label: 'Semua' },
  { value: 'aman', label: '🟢 Aman' },
  { value: 'plus', label: '🟡 Ngeplus' },
  { value: 'minus', label: '🔴 Minus' },
];

export function RiwayatList({ reports: initialReports }: RiwayatListProps) {
  const router = useRouter();
  const [filter, setFilter] = useState<StatusClosing | 'semua'>('semua');
  const [search, setSearch] = useState('');
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('desc');
  const [reports, setReports] = useState(initialReports);
  const [deleting, setDeleting] = useState<string | null>(null);

  const filtered = useMemo(() => {
    let result = reports;
    if (filter !== 'semua') result = result.filter((r) => r.status === filter);
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(
        (r) =>
          r.tanggal.includes(q) ||
          r.nama_kasir.toLowerCase().includes(q) ||
          String(r.selisih).includes(q) ||
          String(r.total_penjualan).includes(q)
      );
    }
    return [...result].sort((a, b) =>
      sortOrder === 'desc'
        ? b.tanggal.localeCompare(a.tanggal)
        : a.tanggal.localeCompare(b.tanggal)
    );
  }, [reports, filter, search, sortOrder]);

  async function handleDelete(id: string, e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();

    const confirm = await Swal.fire({
      title: 'Hapus closing ini?',
      text: 'Data akan masuk recycle bin dan bisa direstore.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Hapus',
      cancelButtonText: 'Batal',
      confirmButtonColor: '#dc2626',
    });
    if (!confirm.isConfirmed) return;

    setDeleting(id);
    const result = await deleteClosingReport(id);
    setDeleting(null);

    if (!result.success) {
      Swal.fire({ icon: 'error', title: 'Gagal menghapus', text: result.error || '', confirmButtonColor: '#0e1f3d' });
      return;
    }

    setReports((prev) => prev.filter((r) => r.id !== id));
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Search input */}
      <input
        type="search"
        placeholder="Cari tanggal, nama, nominal..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="w-full rounded-xl border border-navy-100 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-navy-600 bg-white"
      />

      {/* Filter + Sort row */}
      <div className="flex items-center gap-2">
        <div className="flex gap-2 overflow-x-auto thin-scrollbar pb-1 -mx-1 px-1 flex-1">
          {FILTERS.map((f) => (
            <button
              key={f.value}
              onClick={() => setFilter(f.value)}
              className={`shrink-0 text-sm font-medium px-3.5 py-2 rounded-full border transition-colors ${
                filter === f.value
                  ? 'bg-navy-900 text-white border-navy-900'
                  : 'bg-white text-navy-700 border-navy-100'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
        <button
          onClick={() => setSortOrder((s) => (s === 'desc' ? 'asc' : 'desc'))}
          className="shrink-0 text-xs font-medium px-3 py-2 rounded-full border border-navy-100 bg-white text-navy-700"
        >
          {sortOrder === 'desc' ? '↓ Terbaru' : '↑ Terlama'}
        </button>
      </div>

      {filtered.length === 0 ? (
        <Card className="text-center py-10">
          <p className="text-navy-500 text-sm">Tidak ada catatan ditemukan.</p>
        </Card>
      ) : (
        <div className="flex flex-col gap-2">
          {filtered.map((report) => (
            <Link key={report.id} href={`/closing/${report.id}`}>
              <Card padding="sm" className="flex items-center justify-between active:bg-navy-50">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-navy-950">
                    {formatTanggalIndonesia(report.tanggal)}
                  </p>
                  <p className="text-xs text-navy-500">{report.nama_kasir}</p>
                </div>
                <div className="flex items-center gap-2">
                  <div className="text-right">
                    <p className="font-display text-sm font-bold tabular text-navy-950">
                      {formatSelisih(report.selisih)}
                    </p>
                    <StatusBadge status={report.status} size="sm" />
                  </div>
                  <div className="flex gap-1 ml-1">
                    <Link
                      href={`/closing/${report.id}/edit`}
                      onClick={(e) => e.stopPropagation()}
                      className="p-1.5 rounded-lg text-navy-400 hover:text-navy-700 hover:bg-navy-50"
                    >
                      <Pencil size={15} />
                    </Link>
                    <button
                      onClick={(e) => handleDelete(report.id, e)}
                      disabled={deleting === report.id}
                      className="p-1.5 rounded-lg text-navy-400 hover:text-red-600 hover:bg-red-50 disabled:opacity-40"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}

      <Link
        href="/recycle-bin"
        className="text-center text-xs text-navy-400 underline underline-offset-2 mt-1"
      >
        🗑️ Lihat Recycle Bin
      </Link>
    </div>
  );
}
