import type { StatusClosing } from '@/types';

interface StatusBadgeProps {
  status: StatusClosing;
  size?: 'sm' | 'md';
}

const CONFIG: Record<StatusClosing, { label: string; emoji: string; classes: string }> = {
  aman: {
    label: 'Aman',
    emoji: '🟢',
    classes: 'bg-status-aman-bg text-status-aman',
  },
  plus: {
    label: 'Ngeplus',
    emoji: '🟡',
    classes: 'bg-status-plus-bg text-status-plus',
  },
  minus: {
    label: 'Minus',
    emoji: '🔴',
    classes: 'bg-status-minus-bg text-status-minus',
  },
};

export function StatusBadge({ status, size = 'md' }: StatusBadgeProps) {
  const config = CONFIG[status];
  const sizeClasses = size === 'sm' ? 'text-xs px-2 py-1' : 'text-sm px-3 py-1.5';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full font-medium font-display ${sizeClasses} ${config.classes}`}
    >
      <span aria-hidden="true">{config.emoji}</span>
      {config.label}
    </span>
  );
}
