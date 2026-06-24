'use client';

import { useState } from 'react';
import type { StatusClosing } from '@/types';
import { getReminderContent } from '@/lib/smart-reminder';

interface SmartReminderChecklistProps {
  status: StatusClosing;
}

export function SmartReminderChecklist({ status }: SmartReminderChecklistProps) {
  const content = getReminderContent(status);
  const [checked, setChecked] = useState<Record<string, boolean>>({});

  if (!content) return null;

  const bgClass = status === 'plus' ? 'bg-status-plus-bg' : 'bg-status-minus-bg';
  const textClass = status === 'plus' ? 'text-status-plus' : 'text-status-minus';

  function toggle(id: string) {
    setChecked((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  return (
    <div className={`rounded-2xl p-4 ${bgClass}`}>
      <p className={`font-display font-bold text-base mb-3 ${textClass}`}>
        {content.emoji} {content.title}
      </p>
      <p className="text-sm text-navy-700 mb-2 font-medium">Coba cek dulu:</p>
      <div className="flex flex-col gap-2">
        {content.checklist.map((item) => (
          <label
            key={item.id}
            className="flex items-start gap-2.5 cursor-pointer select-none"
          >
            <input
              type="checkbox"
              checked={!!checked[item.id]}
              onChange={() => toggle(item.id)}
              className="mt-0.5 w-4 h-4 rounded accent-navy-900"
            />
            <span
              className={`text-sm text-navy-800 ${
                checked[item.id] ? 'line-through text-navy-400' : ''
              }`}
            >
              {item.text}
            </span>
          </label>
        ))}
      </div>
    </div>
  );
}
