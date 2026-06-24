// ============================================================
// DATA ACCESS — closing_reports (server-side queries)
// ============================================================

import { createClient } from '@/lib/supabase/server';
import type { ClosingReport, ClosingFormInput, DiscrepancyReason, ActivityLog } from '@/types';
import { calculateClosing } from './closing-calculations';

export async function getClosingReports(limit = 50): Promise<ClosingReport[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('closing_reports')
    .select('*, expenses(*)')
    .is('deleted_at', null)
    .order('tanggal', { ascending: false })
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) {
    console.error('getClosingReports error:', error.message);
    return [];
  }
  return data as ClosingReport[];
}

export async function getDeletedClosingReports(): Promise<ClosingReport[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('closing_reports')
    .select('*, expenses(*)')
    .not('deleted_at', 'is', null)
    .order('deleted_at', { ascending: false });

  if (error) {
    console.error('getDeletedClosingReports error:', error.message);
    return [];
  }
  return data as ClosingReport[];
}

export async function getClosingReportById(id: string): Promise<ClosingReport | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('closing_reports')
    .select('*, expenses(*)')
    .eq('id', id)
    .single();

  if (error) {
    console.error('getClosingReportById error:', error.message);
    return null;
  }
  return data as ClosingReport;
}

export async function getClosingReportByDate(tanggal: string): Promise<ClosingReport | null> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data } = await supabase
    .from('closing_reports')
    .select('*, expenses(*)')
    .eq('user_id', user.id)
    .eq('tanggal', tanggal)
    .is('deleted_at', null)
    .maybeSingle();

  return data as ClosingReport | null;
}

export async function getClosingReportsFiltered(params: {
  status?: string;
  startDate?: string;
  endDate?: string;
  sortOrder?: 'asc' | 'desc';
  limit?: number;
}): Promise<ClosingReport[]> {
  const supabase = await createClient();
  let query = supabase
    .from('closing_reports')
    .select('*, expenses(*)')
    .is('deleted_at', null);

  if (params.status && params.status !== 'semua') {
    query = query.eq('status', params.status);
  }
  if (params.startDate) {
    query = query.gte('tanggal', params.startDate);
  }
  if (params.endDate) {
    query = query.lte('tanggal', params.endDate);
  }

  query = query
    .order('tanggal', { ascending: params.sortOrder === 'asc' })
    .order('created_at', { ascending: false });

  if (params.limit) {
    query = query.limit(params.limit);
  }

  const { data, error } = await query;
  if (error) {
    console.error('getClosingReportsFiltered error:', error.message);
    return [];
  }
  return data as ClosingReport[];
}

export async function createClosingReport(
  input: ClosingFormInput
): Promise<{ data: ClosingReport | null; error: string | null }> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return { data: null, error: 'Sesi login sudah habis, silakan masuk lagi.' };
  }

  const calc = calculateClosing(
    input.kas_awal,
    input.total_penjualan,
    input.uang_fisik,
    input.expenses
  );

  const { data: report, error: reportError } = await supabase
    .from('closing_reports')
    .insert({
      user_id: user.id,
      tanggal: input.tanggal,
      nama_kasir: input.nama_kasir,
      kas_awal: input.kas_awal,
      total_penjualan: input.total_penjualan,
      uang_fisik: input.uang_fisik,
      total_pengeluaran: calc.total_pengeluaran,
      uang_seharusnya: calc.uang_seharusnya,
      selisih: calc.selisih,
      status: calc.status,
      sumber_input: input.sumber_input,
      foto_url: input.foto_url || null,
      catatan: input.catatan || null,
    })
    .select()
    .single();

  if (reportError || !report) {
    console.error('createClosingReport error:', reportError?.message);
    const isDuplicate = reportError?.message.includes('duplicate');
    return {
      data: null,
      error: isDuplicate
        ? 'Closing untuk tanggal ini sudah pernah disimpan.'
        : 'Gagal menyimpan closing. Coba lagi ya.',
    };
  }

  if (input.expenses.length > 0) {
    const expensesToInsert = input.expenses
      .filter((e) => e.jumlah > 0)
      .map((e) => ({
        closing_report_id: report.id,
        kategori: e.kategori,
        label: e.label || null,
        jumlah: e.jumlah,
      }));

    if (expensesToInsert.length > 0) {
      await supabase.from('expenses').insert(expensesToInsert);
    }
  }

  // Log activity
  await logActivity(supabase, user.id, 'Tambah closing', {
    closing_id: report.id,
    tanggal: input.tanggal,
    status: calc.status,
  });

  return { data: report as ClosingReport, error: null };
}

export async function updateClosingReport(
  id: string,
  input: ClosingFormInput
): Promise<{ data: ClosingReport | null; error: string | null }> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return { data: null, error: 'Sesi login sudah habis.' };
  }

  const calc = calculateClosing(
    input.kas_awal,
    input.total_penjualan,
    input.uang_fisik,
    input.expenses
  );

  const { data: report, error: reportError } = await supabase
    .from('closing_reports')
    .update({
      tanggal: input.tanggal,
      nama_kasir: input.nama_kasir,
      kas_awal: input.kas_awal,
      total_penjualan: input.total_penjualan,
      uang_fisik: input.uang_fisik,
      total_pengeluaran: calc.total_pengeluaran,
      uang_seharusnya: calc.uang_seharusnya,
      selisih: calc.selisih,
      status: calc.status,
      catatan: input.catatan || null,
      edited_by: user.id,
      edited_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq('id', id)
    .select()
    .single();

  if (reportError || !report) {
    return { data: null, error: 'Gagal mengupdate closing.' };
  }

  // Update expenses: delete then reinsert
  await supabase.from('expenses').delete().eq('closing_report_id', id);

  if (input.expenses.length > 0) {
    const expensesToInsert = input.expenses
      .filter((e) => e.jumlah > 0)
      .map((e) => ({
        closing_report_id: id,
        kategori: e.kategori,
        label: e.label || null,
        jumlah: e.jumlah,
      }));

    if (expensesToInsert.length > 0) {
      await supabase.from('expenses').insert(expensesToInsert);
    }
  }

  await logActivity(supabase, user.id, 'Edit closing', {
    closing_id: id,
    tanggal: input.tanggal,
  });

  return { data: report as ClosingReport, error: null };
}

export async function softDeleteClosingReport(
  id: string
): Promise<{ error: string | null }> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: 'Sesi login sudah habis.' };

  const { error } = await supabase
    .from('closing_reports')
    .update({ deleted_at: new Date().toISOString() })
    .eq('id', id);

  if (error) return { error: 'Gagal menghapus closing.' };

  await logActivity(supabase, user.id, 'Hapus closing', { closing_id: id });
  return { error: null };
}

export async function restoreClosingReport(
  id: string
): Promise<{ error: string | null }> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: 'Sesi login sudah habis.' };

  const { error } = await supabase
    .from('closing_reports')
    .update({ deleted_at: null })
    .eq('id', id);

  if (error) return { error: 'Gagal merestore closing.' };

  await logActivity(supabase, user.id, 'Restore closing', { closing_id: id });
  return { error: null };
}

export async function saveDiscrepancyHistory(
  closingReportId: string,
  reasonIds: string[],
  keteranganTambahan?: string
): Promise<{ error: string | null }> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) return { error: 'Sesi login sudah habis.' };
  if (reasonIds.length === 0) return { error: null };

  const rows = reasonIds.map((reasonId) => ({
    closing_report_id: closingReportId,
    discrepancy_reason_id: reasonId,
    user_id: user.id,
    keterangan_tambahan: keteranganTambahan || null,
  }));

  const { error } = await supabase.from('discrepancy_history').insert(rows);

  if (error) {
    return { error: 'Gagal menyimpan catatan penyebab selisih.' };
  }
  return { error: null };
}

export async function getDiscrepancyReasons(): Promise<DiscrepancyReason[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('discrepancy_reasons')
    .select('*')
    .eq('is_active', true)
    .order('label');

  if (error) {
    console.error('getDiscrepancyReasons error:', error.message);
    return [];
  }
  return data as DiscrepancyReason[];
}

export async function getActivityLogs(limit = 50): Promise<ActivityLog[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('activity_logs')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) {
    console.error('getActivityLogs error:', error.message);
    return [];
  }
  return data as ActivityLog[];
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function logActivity(supabase: any, userId: string, aktivitas: string, data?: Record<string, unknown>) {
  await supabase.from('activity_logs').insert({
    user_id: userId,
    aktivitas,
    data: data || null,
  }).then(() => {});
}
