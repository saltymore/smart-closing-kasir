// ============================================================
// SMART REMINDER SYSTEM
// ============================================================
// Checklist saran yang ditampilkan ke kasir berdasarkan status selisih,
// sesuai spesifikasi: pesan santai + daftar hal yang perlu dicek ulang.

import type { StatusClosing } from '@/types';

export interface ReminderChecklistItem {
  id: string;
  text: string;
}

export interface ReminderContent {
  title: string;
  emoji: string;
  checklist: ReminderChecklistItem[];
}

const PLUS_CHECKLIST: ReminderChecklistItem[] = [
  { id: 'gas', text: 'Uang gas udah diinput belum?' },
  { id: 'batu_es', text: 'Uang batu es udah dicatat?' },
  { id: 'nota_belanja', text: 'Semua nota belanja udah masuk?' },
  { id: 'pengeluaran_kecil', text: 'Ada pengeluaran kecil yang lupa ditulis?' },
  { id: 'uang_kantong', text: 'Ada uang yang masih di kantong kasir?' },
  { id: 'transaksi_tunai', text: 'Semua transaksi tunai udah dihitung?' },
];

const MINUS_CHECKLIST: ReminderChecklistItem[] = [
  { id: 'kembalian_salah', text: 'Ada kembalian yang salah?' },
  { id: 'belum_diterima', text: 'Ada uang yang belum diterima?' },
  { id: 'belum_dibayar', text: 'Ada transaksi yang belum dibayar customer?' },
  { id: 'tercecer', text: 'Ada uang yang tercecer atau tertinggal?' },
  { id: 'hitung_fisik', text: 'Perhitungan uang fisik sudah benar?' },
];

/**
 * Mengambil konten reminder (judul + checklist) berdasarkan status closing.
 * Mengembalikan null jika status 'aman' (tidak perlu reminder).
 */
export function getReminderContent(status: StatusClosing): ReminderContent | null {
  if (status === 'plus') {
    return {
      title: 'Ngeplus nih bray.',
      emoji: '⚠️',
      checklist: PLUS_CHECKLIST,
    };
  }

  if (status === 'minus') {
    return {
      title: 'Minus nih bray.',
      emoji: '⚠️',
      checklist: MINUS_CHECKLIST,
    };
  }

  return null;
}
