import { getDeletedClosingReports } from '@/lib/queries';
import { TopBar } from '@/components/layout/TopBar';
import { RecycleBinList } from '@/components/closing/RecycleBinList';

export default async function RecycleBinPage() {
  const reports = await getDeletedClosingReports();

  return (
    <>
      <TopBar title="Recycle Bin" subtitle={`${reports.length} data terhapus`} showBack />
      <div className="max-w-md mx-auto px-4 pt-5">
        <RecycleBinList reports={reports} />
      </div>
    </>
  );
}
