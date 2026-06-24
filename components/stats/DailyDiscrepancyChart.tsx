'use client';

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Cell,
} from 'recharts';
import type { MonthlyStats } from '@/types';
import { formatRupiah, formatTanggalSingkat } from '@/lib/formatters';

interface DailyDiscrepancyChartProps {
  dailyData: MonthlyStats['daily_data'];
}

const STATUS_COLORS: Record<string, string> = {
  aman: '#0f9d6e',
  plus: '#d99a1f',
  minus: '#d6453d',
};

interface TooltipPayloadItem {
  payload: { tanggal: string; selisih: number; status: string };
}

function CustomTooltip({ active, payload }: { active?: boolean; payload?: TooltipPayloadItem[] }) {
  if (!active || !payload || payload.length === 0) return null;
  const data = payload[0].payload;
  return (
    <div className="bg-navy-950 text-white rounded-lg px-3 py-2 text-xs">
      <p className="font-medium mb-0.5">{formatTanggalSingkat(data.tanggal)}</p>
      <p className="tabular">{formatRupiah(data.selisih)}</p>
    </div>
  );
}

export function DailyDiscrepancyChart({ dailyData }: DailyDiscrepancyChartProps) {
  if (dailyData.length === 0) {
    return (
      <div className="flex items-center justify-center h-48 text-sm text-navy-400">
        Belum ada data closing bulan ini.
      </div>
    );
  }

  const chartData = dailyData.map((d) => ({
    ...d,
    label: formatTanggalSingkat(d.tanggal),
  }));

  return (
    <div className="h-56 -ml-2">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e6ecf7" vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 11, fill: '#3661ad' }}
            axisLine={{ stroke: '#e6ecf7' }}
            tickLine={false}
          />
          <YAxis
            tick={{ fontSize: 10, fill: '#3661ad' }}
            axisLine={false}
            tickLine={false}
            width={42}
            tickFormatter={(v) => `${(v / 1000).toFixed(0)}rb`}
          />
          <Tooltip content={<CustomTooltip />} />
          <Bar dataKey="selisih" radius={[6, 6, 6, 6]} maxBarSize={28}>
            {chartData.map((entry, index) => (
              <Cell key={index} fill={STATUS_COLORS[entry.status] || '#284a87'} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
