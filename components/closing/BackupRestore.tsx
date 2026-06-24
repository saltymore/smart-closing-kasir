'use client';

import { useState, useRef } from 'react';
import { Download, Upload } from 'lucide-react';
import Swal from 'sweetalert2';
import type { ClosingReport } from '@/types';

interface BackupRestoreProps {
  reports: ClosingReport[];
}

export function BackupRestore({ reports }: BackupRestoreProps) {
  const [importing, setImporting] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  function handleExportJSON() {
    const backup = {
      version: '1.0',
      exported_at: new Date().toISOString(),
      total: reports.length,
      data: reports,
    };
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `backup-closing-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
    Swal.fire({ icon: 'success', title: 'Backup berhasil!', text: `${reports.length} data diexport.`, timer: 1500, showConfirmButton: false });
  }

  async function handleImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setImporting(true);
    try {
      const text = await file.text();
      const json = JSON.parse(text);

      if (!json.version || !Array.isArray(json.data)) {
        throw new Error('Format file tidak valid.');
      }

      const hasRequired = json.data.every(
        (r: Record<string, unknown>) => r.id && r.tanggal && r.nama_kasir && typeof r.selisih === 'number'
      );

      if (!hasRequired) throw new Error('Struktur data tidak valid.');

      await Swal.fire({
        icon: 'success',
        title: 'File valid!',
        html: `<p>Berisi <b>${json.data.length}</b> data closing.</p><p class="text-sm text-gray-500 mt-1">Catatan: Import hanya memvalidasi file. Untuk restore data, gunakan fitur Recycle Bin atau hubungi admin.</p>`,
        confirmButtonColor: '#0e1f3d',
      });
    } catch (err) {
      Swal.fire({
        icon: 'error',
        title: 'Gagal import',
        text: err instanceof Error ? err.message : 'File tidak valid.',
        confirmButtonColor: '#0e1f3d',
      });
    } finally {
      setImporting(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  }

  return (
    <div className="flex gap-2">
      <button
        onClick={handleExportJSON}
        className="flex items-center gap-1.5 text-sm font-medium px-3 py-2 rounded-xl border border-navy-200 bg-white text-navy-700 active:bg-navy-50"
      >
        <Download size={14} /> Backup JSON
      </button>
      <button
        onClick={() => fileRef.current?.click()}
        disabled={importing}
        className="flex items-center gap-1.5 text-sm font-medium px-3 py-2 rounded-xl border border-navy-200 bg-white text-navy-700 active:bg-navy-50 disabled:opacity-40"
      >
        <Upload size={14} /> {importing ? 'Memproses...' : 'Import JSON'}
      </button>
      <input ref={fileRef} type="file" accept=".json" className="hidden" onChange={handleImport} />
    </div>
  );
}
