'use client';

import type { StatusClosing } from '@/types';
import { formatSelisih } from '@/lib/formatters';

interface BalanceScaleProps {
  selisih: number;
  status: StatusClosing;
}

/**
 * Signature visual element aplikasi ini: sebuah "neraca" yang memvisualkan
 * selisih kas secara langsung — tilt ke kanan saat plus (uang fisik lebih
 * berat/banyak), tilt ke kiri saat minus, dan rata/seimbang saat aman.
 * Metafora ini diambil langsung dari pekerjaan kasir: menimbang antara
 * "uang seharusnya" vs "uang fisik di tangan".
 */
export function BalanceScale({ selisih, status }: BalanceScaleProps) {
  // tilt angle: 0 saat aman, max ±7 derajat untuk efek halus (bukan dramatis)
  const tiltAngle = status === 'aman' ? 0 : status === 'plus' ? 6 : -6;

  const statusColor =
    status === 'aman'
      ? 'var(--color-status-aman)'
      : status === 'plus'
        ? 'var(--color-status-plus)'
        : 'var(--color-status-minus)';

  return (
    <div className="relative flex flex-col items-center py-6">
      <svg
        width="180"
        height="100"
        viewBox="0 0 180 100"
        className="overflow-visible"
        aria-hidden="true"
      >
        {/* tiang tengah */}
        <line x1="90" y1="20" x2="90" y2="85" stroke="var(--color-navy-800)" strokeWidth="3" strokeLinecap="round" />
        {/* alas */}
        <line x1="65" y1="88" x2="115" y2="88" stroke="var(--color-navy-800)" strokeWidth="4" strokeLinecap="round" />

        {/* batang neraca yang berotasi */}
        <g
          style={{
            transform: `rotate(${tiltAngle}deg)`,
            transformOrigin: '90px 20px',
            transition: 'transform 700ms cubic-bezier(0.34, 1.56, 0.64, 1)',
          }}
        >
          <line x1="25" y1="20" x2="155" y2="20" stroke="var(--color-navy-800)" strokeWidth="3" strokeLinecap="round" />
          {/* tali kiri */}
          <line x1="25" y1="20" x2="25" y2="45" stroke="var(--color-navy-500)" strokeWidth="2" />
          {/* tali kanan */}
          <line x1="155" y1="20" x2="155" y2="45" stroke="var(--color-navy-500)" strokeWidth="2" />
          {/* piring kiri: "Uang Seharusnya" */}
          <ellipse cx="25" cy="48" rx="22" ry="7" fill="var(--color-navy-100)" stroke="var(--color-navy-500)" strokeWidth="1.5" />
          {/* piring kanan: "Uang Fisik" */}
          <ellipse cx="155" cy="48" rx="22" ry="7" fill="var(--color-navy-100)" stroke="var(--color-navy-500)" strokeWidth="1.5" />
        </g>

        {/* titik pusat rotasi */}
        <circle cx="90" cy="20" r="4" fill={statusColor} />
      </svg>

      <div className="flex gap-10 -mt-2 mb-3 text-[11px] text-navy-500 font-medium">
        <span>Seharusnya</span>
        <span>Fisik</span>
      </div>

      <div
        className="font-display text-3xl font-bold tabular"
        style={{ color: statusColor }}
      >
        {formatSelisih(selisih)}
      </div>
      <div className="text-sm text-navy-500 mt-0.5">Selisih kas</div>
    </div>
  );
}
