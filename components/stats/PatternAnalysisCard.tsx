import type { PatternAnalysis } from '@/types';
import { Card } from '@/components/ui/Card';

interface PatternAnalysisCardProps {
  patterns: PatternAnalysis[];
}

export function PatternAnalysisCard({ patterns }: PatternAnalysisCardProps) {
  if (patterns.length === 0) {
    return (
      <Card>
        <p className="font-display font-semibold text-navy-950 mb-1">Analisis Pola</p>
        <p className="text-sm text-navy-500">
          Belum ada cukup data histori penyebab selisih. Catat penyebab setiap kali
          ada selisih biar sistem bisa kasih saran yang makin akurat.
        </p>
      </Card>
    );
  }

  const top = patterns[0];

  return (
    <Card>
      <p className="font-display font-semibold text-navy-950 mb-1">Analisis Pola</p>
      <p className="text-sm text-navy-700 mb-4">
        Berdasarkan histori sebelumnya, penyebab paling sering adalah{' '}
        <strong>{top.reason.label.toLowerCase()}</strong> ({top.percentage}% dari semua
        kejadian selisih).
      </p>

      <div className="flex flex-col gap-2.5">
        {patterns.slice(0, 5).map((p) => (
          <div key={p.reason.id}>
            <div className="flex justify-between text-sm mb-1">
              <span className="text-navy-700">{p.reason.label}</span>
              <span className="font-medium text-navy-900 tabular">
                {p.count}x ({p.percentage}%)
              </span>
            </div>
            <div className="h-2 bg-navy-50 rounded-full overflow-hidden">
              <div
                className="h-full bg-navy-700 rounded-full"
                style={{ width: `${p.percentage}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}
