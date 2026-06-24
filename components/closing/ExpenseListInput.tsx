'use client';

import { Plus, Trash2 } from 'lucide-react';
import type { ExpenseInput, KategoriPengeluaran } from '@/types';
import { Input } from '@/components/ui/Input';
import { KATEGORI_LABELS } from '@/lib/formatters';

interface ExpenseListInputProps {
  expenses: ExpenseInput[];
  onChange: (expenses: ExpenseInput[]) => void;
}

const KATEGORI_OPTIONS: KategoriPengeluaran[] = ['belanja', 'gas', 'batu_es', 'makan', 'lainnya'];

const QUICK_ADD: { kategori: KategoriPengeluaran }[] = [
  { kategori: 'belanja' },
  { kategori: 'gas' },
  { kategori: 'batu_es' },
  { kategori: 'makan' },
];

export function ExpenseListInput({ expenses, onChange }: ExpenseListInputProps) {
  function addExpense(kategori: KategoriPengeluaran) {
    onChange([...expenses, { kategori, jumlah: 0, label: '' }]);
  }

  function updateExpense(index: number, patch: Partial<ExpenseInput>) {
    const next = [...expenses];
    next[index] = { ...next[index], ...patch };
    onChange(next);
  }

  function removeExpense(index: number) {
    onChange(expenses.filter((_, i) => i !== index));
  }

  return (
    <div className="flex flex-col gap-3">
      {/* quick-add buttons untuk kategori umum */}
      <div className="flex flex-wrap gap-2">
        {QUICK_ADD.map(({ kategori }) => (
          <button
            key={kategori}
            type="button"
            onClick={() => addExpense(kategori)}
            className="inline-flex items-center gap-1 text-sm font-medium text-navy-700 bg-navy-50 border border-navy-100 rounded-full px-3 py-1.5 active:bg-navy-100"
          >
            <Plus size={14} /> {KATEGORI_LABELS[kategori]}
          </button>
        ))}
        <button
          type="button"
          onClick={() => addExpense('lainnya')}
          className="inline-flex items-center gap-1 text-sm font-medium text-navy-700 bg-navy-50 border border-navy-100 rounded-full px-3 py-1.5 active:bg-navy-100"
        >
          <Plus size={14} /> Lainnya
        </button>
      </div>

      {expenses.length === 0 && (
        <p className="text-sm text-navy-500 text-center py-3">
          Belum ada pengeluaran. Tap tombol di atas untuk menambah.
        </p>
      )}

      {expenses.map((expense, index) => (
        <div
          key={index}
          className="flex items-start gap-2 bg-navy-50 rounded-xl p-3 border border-navy-100"
        >
          <div className="flex-1 flex flex-col gap-2">
            <select
              value={expense.kategori}
              onChange={(e) =>
                updateExpense(index, { kategori: e.target.value as KategoriPengeluaran })
              }
              className="h-10 rounded-lg border border-navy-100 bg-white px-2.5 text-sm font-medium text-navy-900"
            >
              {KATEGORI_OPTIONS.map((k) => (
                <option key={k} value={k}>
                  {KATEGORI_LABELS[k]}
                </option>
              ))}
            </select>

            {expense.kategori === 'lainnya' && (
              <input
                type="text"
                placeholder="Keterangan (contoh: parkir, plastik)"
                value={expense.label || ''}
                onChange={(e) => updateExpense(index, { label: e.target.value })}
                className="h-10 rounded-lg border border-navy-100 bg-white px-2.5 text-sm"
              />
            )}

            <Input
              type="number"
              inputMode="numeric"
              prefix="Rp"
              placeholder="0"
              value={expense.jumlah || ''}
              onChange={(e) => updateExpense(index, { jumlah: Number(e.target.value) || 0 })}
            />
          </div>

          <button
            type="button"
            onClick={() => removeExpense(index)}
            aria-label="Hapus pengeluaran"
            className="flex items-center justify-center w-9 h-9 rounded-lg text-status-minus hover:bg-status-minus-bg mt-0.5"
          >
            <Trash2 size={18} />
          </button>
        </div>
      ))}
    </div>
  );
}
