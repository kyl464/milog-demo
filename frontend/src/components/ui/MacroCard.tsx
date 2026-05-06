'use client';

import React from 'react';

interface MacroCardProps {
  label: string;
  value: number;
  target: number;
  unit?: string;
  color: 'carbs' | 'protein' | 'fat';
}

const colorMap = {
  carbs: {
    bg: 'bg-blue-500/10',
    bar: 'bg-blue-500',
    text: 'text-blue-400',
  },
  protein: {
    bg: 'bg-red-500/10',
    bar: 'bg-red-500',
    text: 'text-red-400',
  },
  fat: {
    bg: 'bg-amber-500/10',
    bar: 'bg-amber-500',
    text: 'text-amber-400',
  },
};

export function MacroCard({ label, value, target, unit = 'g', color }: MacroCardProps) {
  const percentage = target > 0 ? Math.min((value / target) * 100, 100) : 0;
  const colors = colorMap[color];

  return (
    <div className={`${colors.bg} rounded-xl p-3 flex-1`}>
      <div className="flex items-baseline justify-between mb-2">
        <span className="text-xs text-[#9CA3AF] uppercase tracking-wide">{label}</span>
        <span className={`text-xs ${colors.text}`}>{Math.round(percentage)}%</span>
      </div>
      <div className="flex items-baseline gap-1 mb-2">
        <span className="text-xl font-bold text-white">{Math.round(value)}</span>
        <span className="text-xs text-[#6B7280]">/ {target}{unit}</span>
      </div>
      {/* Progress bar */}
      <div className="h-1.5 bg-[#0D1F17] rounded-full overflow-hidden">
        <div
          className={`h-full ${colors.bar} rounded-full transition-all duration-500`}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
}
