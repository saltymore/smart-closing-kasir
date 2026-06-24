import { getClosingReports } from '@/lib/queries';
import { TopBar } from '@/components/layout/TopBar';
import { RiwayatList } from '@/components/closing/RiwayatList';
import { ExportButton } from '@/components/closing/ExportButton';

export default async function RiwayatPage() {
  const reports = await getClosingReports(200);

  return (
    <>
      <TopBar
        title="Riwayat Closing"
        subtitle={`${reports.length} catatan`}
        action={<ExportButton reports={reports} />}
      />
      <div className="max-w-md mx-auto px-4 pt-5">
        <RiwayatList reports={reports} />
      </div>
    </>
  );
}
