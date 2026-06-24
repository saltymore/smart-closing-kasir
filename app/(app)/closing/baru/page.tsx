import { createClient } from '@/lib/supabase/server';
import { getDiscrepancyReasons } from '@/lib/queries';
import { TopBar } from '@/components/layout/TopBar';
import { ClosingForm } from '@/components/closing/ClosingForm';

export default async function ClosingBaruPage() {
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
      <TopBar title="Closing Baru" subtitle="Isi data closing hari ini" showBack />
      <ClosingForm
        namaKasirDefault={profile?.nama_kasir || ''}
        discrepancyReasons={discrepancyReasons}
      />
    </>
  );
}
