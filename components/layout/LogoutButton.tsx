'use client';

import { LogOut } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';
import Swal from 'sweetalert2';

export function LogoutButton() {
  const supabase = createClient();
  const router = useRouter();

  async function handleLogout() {
    const result = await Swal.fire({
      title: 'Yakin mau keluar?',
      text: 'Sesi kamu akan diakhiri.',
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Ya, keluar',
      cancelButtonText: 'Batal',
      confirmButtonColor: '#0e1f3d',
    });

    if (!result.isConfirmed) return;

    await supabase.auth.signOut();
    router.push('/login');
    router.refresh();
  }

  return (
    <button
      onClick={handleLogout}
      aria-label="Keluar"
      className="flex items-center justify-center w-9 h-9 rounded-full active:bg-white/10 text-white/70 hover:text-white"
    >
      <LogOut size={20} />
    </button>
  );
}
