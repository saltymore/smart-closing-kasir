'use client';

import { Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import Swal from 'sweetalert2';
import { deleteClosingReport } from '@/lib/actions';

export function DeleteClosingButton({ id }: { id: string }) {
  const router = useRouter();

  async function handleDelete() {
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

    const result = await deleteClosingReport(id);

    if (!result.success) {
      Swal.fire({ icon: 'error', title: 'Gagal menghapus', text: result.error || '', confirmButtonColor: '#0e1f3d' });
      return;
    }

    router.push('/riwayat');
    router.refresh();
  }

  return (
    <button
      onClick={handleDelete}
      aria-label="Hapus"
      className="flex items-center justify-center w-9 h-9 rounded-full active:bg-white/10 text-white/70 hover:text-red-400"
    >
      <Trash2 size={18} />
    </button>
  );
}
