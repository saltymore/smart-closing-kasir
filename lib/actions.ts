'use server';

import { revalidatePath } from 'next/cache';
import {
  createClosingReport,
  saveDiscrepancyHistory,
  updateClosingReport,
  softDeleteClosingReport,
  restoreClosingReport,
} from '@/lib/queries';
import { createClient } from '@/lib/supabase/server';
import type { ClosingFormInput } from '@/types';

export async function submitClosingReport(input: ClosingFormInput) {
  const result = await createClosingReport(input);
  if (result.error || !result.data) {
    return { success: false, error: result.error, reportId: null };
  }
  revalidatePath('/dashboard');
  revalidatePath('/riwayat');
  revalidatePath('/statistik');
  return { success: true, error: null, reportId: result.data.id };
}

export async function editClosingReport(id: string, input: ClosingFormInput) {
  const result = await updateClosingReport(id, input);
  if (result.error || !result.data) {
    return { success: false, error: result.error };
  }
  revalidatePath('/dashboard');
  revalidatePath('/riwayat');
  revalidatePath('/statistik');
  revalidatePath(`/closing/${id}`);
  return { success: true, error: null };
}

export async function deleteClosingReport(id: string) {
  const result = await softDeleteClosingReport(id);
  if (result.error) {
    return { success: false, error: result.error };
  }
  revalidatePath('/dashboard');
  revalidatePath('/riwayat');
  revalidatePath('/statistik');
  return { success: true, error: null };
}

export async function restoreClosingReportAction(id: string) {
  const result = await restoreClosingReport(id);
  if (result.error) {
    return { success: false, error: result.error };
  }
  revalidatePath('/riwayat');
  revalidatePath('/recycle-bin');
  return { success: true, error: null };
}

export async function submitDiscrepancyReasons(
  closingReportId: string,
  reasonIds: string[],
  keteranganTambahan?: string
) {
  const result = await saveDiscrepancyHistory(closingReportId, reasonIds, keteranganTambahan);
  if (result.error) {
    return { success: false, error: result.error };
  }
  revalidatePath('/riwayat');
  revalidatePath('/statistik');
  return { success: true, error: null };
}

export async function logoutAction() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath('/');
}
