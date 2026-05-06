'use client';

import React from 'react';
import { FoodLog } from '@/lib/api';

interface FoodLogItemProps {
  log: FoodLog;
  onClick?: () => void;
}

export function FoodLogItem({ log, onClick }: FoodLogItemProps) {
  const time = new Date(log.log_date).toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });

  return (
    <div
      onClick={onClick}
      className={`
        flex items-center gap-3 p-3 rounded-xl
        bg-[#1A2E23] border border-[#2D4A3A]
        ${onClick ? 'cursor-pointer hover:bg-[#243B2F] transition-colors' : ''}
      `}
    >
      {/* Food image or placeholder */}
      <div className="w-14 h-14 rounded-xl overflow-hidden bg-[#0D1F17] flex-shrink-0">
        {log.image_url ? (
          <img
            src={log.image_url}
            alt={log.food_name}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-2xl">
            🍽️
          </div>
        )}
      </div>

      {/* Food info */}
      <div className="flex-1 min-w-0">
        <h4 className="font-medium text-white truncate">{log.food_name}</h4>
        <p className="text-xs text-[#9CA3AF]">{log.portion_desc}</p>
        <div className="flex items-center gap-2 mt-1">
          <span className="text-xs text-[#6B7280]">{time}</span>
          {log.is_ai_generated && (
            <span className="text-xs px-1.5 py-0.5 rounded bg-[#4ADE80]/10 text-[#4ADE80]">
              AI
            </span>
          )}
        </div>
      </div>

      {/* Calories */}
      <div className="text-right flex-shrink-0">
        <span className="text-lg font-semibold text-white">
          {log.calories}
        </span>
        <span className="text-xs text-[#6B7280] block">cal</span>
      </div>
    </div>
  );
}
