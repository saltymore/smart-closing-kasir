import { notFound } from 'next/navigation';
import { getClosingReportById, getDiscrepancyReasons } from '@/lib/queries';
import { createClient } from '@/lib/supabase/server';
import { TopBar } from '@/components/layout/TopBar';
import { EditClosingForm } from '@/components/closing/EditClosingForm';

export default async function EditClosingPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const report = await getClosingReportById(id);

  if (!report) notFound();

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const { data: profile } = await supabase
    .from('users')
    .select('nama_kasir')
    .eq('id', user?.id)
    .single();

  const discrepancyReasons = await getDiscrepancyReasons();

  return (
    <>
      <TopBar title="Edit Closing" subtitle={report.tanggal} showBack />
      <EditClosingForm
        report={report}
        namaKasirDefault={profile?.nama_kasir || ''}
        discrepancyReasons={discrepancyReasons}
      />
    </>
  );
}
