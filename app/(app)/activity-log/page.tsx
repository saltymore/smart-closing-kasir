import { getActivityLogs } from '@/lib/queries';
import { TopBar } from '@/components/layout/TopBar';
import { Card } from '@/components/ui/Card';
import { formatTanggalIndonesia } from '@/lib/formatters';

export default async function ActivityLogPage() {
  const logs = await getActivityLogs(100);

  const aktifLabel: Record<string, { emoji: string; color: string }> = {
    'Login': { emoji: '🔐', color: 'text-blue-600' },
    'Logout': { emoji: '🚪', color: 'text-gray-600' },
    'Tambah closing': { emoji: '✅', color: 'text-emerald-600' },
    'Edit closing': { emoji: '✏️', color: 'text-amber-600' },
    'Hapus closing': { emoji: '🗑️', color: 'text-red-600' },
    'Restore closing': { emoji: '♻️', color: 'text-purple-600' },
  };

  return (
    <>
      <TopBar title="Activity Log" subtitle={`${logs.length} aktivitas`} showBack />
      <div className="max-w-md mx-auto px-4 pt-5 flex flex-col gap-3 pb-6">
        {logs.length === 0 ? (
          <Card className="text-center py-10">
            <p className="text-navy-500 text-sm">Belum ada aktivitas tercatat.</p>
          </Card>
        ) : (
          logs.map((log) => {
            const config = aktifLabel[log.aktivitas] || { emoji: '📝', color: 'text-navy-600' };
            const date = new Date(log.created_at);
            return (
              <Card key={log.id} padding="sm">
                <div className="flex items-start gap-3">
                  <span className="text-lg mt-0.5">{config.emoji}</span>
                  <div className="flex-1 min-w-0">
                    <p className={`text-sm font-medium ${config.color}`}>{log.aktivitas}</p>
                    <p className="text-xs text-navy-400 mt-0.5">
                      {formatTanggalIndonesia(date.toISOString().split('T')[0])} •{' '}
                      {date.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
                    </p>
                    {log.data && (
                      <p className="text-xs text-navy-500 mt-1 truncate">
                        {Object.entries(log.data).map(([k, v]) => `${k}: ${v}`).join(' | ')}
                      </p>
                    )}
                  </div>
                </div>
              </Card>
            );
          })
        )}
      </div>
    </>
  );
}
