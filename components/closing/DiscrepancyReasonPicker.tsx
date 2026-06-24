'use client';

import { useState } from 'react';
import type { DiscrepancyReason } from '@/types';
import { Button } from '@/components/ui/Button';

interface DiscrepancyReasonPickerProps {
  reasons: DiscrepancyReason[];
  onSubmit: (reasonIds: string[], keterangan?: string) => Promise<void>;
  onSkip: () => void;
}

export function DiscrepancyReasonPicker({
  reasons,
  onSubmit,
  onSkip,
}: DiscrepancyReasonPickerProps) {
  const [selected, setSelected] = useState<string[]>([]);
  const [keterangan, setKeterangan] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  function toggle(id: string) {
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  async function handleSubmit() {
    if (selected.length === 0) return;
    setIsSubmitting(true);
    await onSubmit(selected, keterangan || undefined);
    setIsSubmitting(false);
  }

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-navy-700">
        Kalau kamu sudah tahu kenapa ada selisih, pilih penyebabnya di bawah ini.
        Ini bakal membantu sistem kasih saran lebih akurat ke depannya.
      </p>

      <div className="flex flex-col gap-2">
        {reasons.map((reason) => (
          <label
            key={reason.id}
            className={`flex items-center gap-2.5 rounded-xl border p-3 cursor-pointer transition-colors ${
              selected.includes(reason.id)
                ? 'bg-navy-50 border-navy-600'
                : 'bg-white border-navy-100'
            }`}
          >
            <input
              type="checkbox"
              checked={selected.includes(reason.id)}
              onChange={() => toggle(reason.id)}
              className="w-4 h-4 rounded accent-navy-900"
            />
            <span className="text-sm text-navy-800">{reason.label}</span>
          </label>
        ))}
      </div>

      <textarea
        placeholder="Catatan tambahan (opsional)"
        value={keterangan}
        onChange={(e) => setKeterangan(e.target.value)}
        rows={2}
        className="rounded-xl border border-navy-100 px-3.5 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-navy-600"
      />

      <div className="flex gap-2">
        <Button variant="ghost" onClick={onSkip} className="flex-1">
          Lewati
        </Button>
        <Button
          onClick={handleSubmit}
          isLoading={isSubmitting}
          disabled={selected.length === 0}
          className="flex-1"
        >
          Simpan
        </Button>
      </div>
    </div>
  );
}
