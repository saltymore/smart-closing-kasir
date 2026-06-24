'use client';

import { Lightbulb } from 'lucide-react';
import type { ExpenseInput } from '@/types';
import { findNominalMatch } from '@/lib/closing-calculations';
import { formatRupiah, KATEGORI_LABELS } from '@/lib/formatters';

interface NominalMatchSuggestionProps {
  selisih: number;
  expenses: ExpenseInput[];
}

export function NominalMatchSuggestion({ selisih, expenses }: NominalMatchSuggestionProps) {
  const selisihAbs = Math.abs(selisih);
  const suggestions = findNominalMatch(selisihAbs, expenses);

  if (suggestions.length === 0) return null;

  const topSuggestion = suggestions[0];
  const isExact = topSuggestion.confidence === 'exact';

  return (
    <div className="rounded-2xl p-4 bg-navy-50 border border-navy-100">
      <div className="flex items-center gap-2 mb-2">
        <Lightbulb size={18} className="text-navy-700" />
        <p className="font-display font-semibold text-sm text-navy-900">
          {isExact ? 'Kemungkinan besar penyebabnya' : 'Kemungkinan penyebabnya'}
        </p>
      </div>

      <ul className="flex flex-col gap-1.5">
        {topSuggestion.combination.map((item, i) => {
          const label = item.label || KATEGORI_LABELS[item.kategori] || item.kategori;
          return (
            <li key={i} className="text-sm text-navy-700 flex gap-1.5">
              <span>•</span>
              <span>
                Uang <strong>{label.toLowerCase()}</strong> {formatRupiah(item.jumlah)}{' '}
                kemungkinan belum dicatat.
              </span>
            </li>
          );
        })}
      </ul>

      {suggestions.length > 1 && (
        <p className="text-xs text-navy-500 mt-2">
          Ada {suggestions.length - 1} kemungkinan kombinasi lain juga — cek riwayat
          pengeluaran kamu untuk memastikan.
        </p>
      )}
    </div>
  );
}
