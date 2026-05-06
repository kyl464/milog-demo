'use client';

import { useState, useEffect } from 'react';
import { useGamification } from '@/contexts/GamificationContext';
import { getRank } from '@/lib/utils';

interface XPProgressBarProps {
  compact?: boolean;
}

export function XPProgressBar({ compact }: XPProgressBarProps) {
  const { stats } = useGamification();

  if (!stats) return null;

  const progressPercent = (stats.xpProgress / 100) * 100;
  const currentRank = getRank(stats.level);

  return (
    <div className={`${compact ? 'bg-surface-container-low rounded-[2rem] p-7 shadow-ambient' : 'bg-surface-container-low/50 backdrop-blur-xl rounded-[2.5rem] border border-white/5 p-8 shadow-ambient'} relative overflow-hidden group transition-all duration-500 hover:border-primary/20 ghost-border`}>
      {/* Background Decor */}
      <div className="absolute -right-4 -top-4 size-32 bg-primary/5 blur-3xl rounded-full group-hover:bg-primary/10 transition-colors" />

      <div className="flex items-center justify-between mb-6 relative z-10">
        <div className="flex items-center gap-4">
          {/* Level Badge - Space Grotesk / High Contrast */}
          <div className="relative">
            <div className={`absolute inset-0 bg-primary/20 blur-xl rounded-2xl animate-pulse ${compact ? 'hidden' : ''}`} />
            <div className={`relative ${compact ? 'size-12' : 'size-14'} bg-primary rounded-2xl flex items-center justify-center shadow-lg transition-transform group-hover:scale-110 duration-500 font-heading`}>
              <span className={`${compact ? 'text-xl' : 'text-2xl'} font-black text-on-primary italic tracking-tighter`}>{stats.level}</span>
            </div>
          </div>
          <div className="space-y-0.5">
            <div className="text-[9px] font-black uppercase tracking-[0.3em] text-primary/60 font-body">Current Rank</div>
            <div className={`${compact ? 'text-lg' : 'text-xl'} font-black text-on-surface tracking-tight font-heading italic`}>
              {currentRank}
            </div>
          </div>
        </div>
        <div className="text-right">
          <div className={`${compact ? 'text-2xl' : 'text-3xl'} font-black text-on-surface flex items-center gap-1.5 justify-end font-heading`}>
            {stats.xp}
            <span className="text-[10px] text-primary font-black uppercase tracking-[0.3em] mt-1">XP</span>
          </div>
          <div className="text-[8px] font-bold uppercase tracking-[0.2em] text-on-surface-variant/40 font-body italic">Total XP</div>
        </div>
      </div>

      {/* XP Progress Bar - Sleek No-Line approach */}
      <div className="relative z-10 space-y-3">
        <div className="flex justify-between items-end mb-1 px-0.5">
          <span className="text-[10px] font-black text-on-surface-variant uppercase tracking-[0.2em] font-body italic">
            Progress <span className="text-primary not-italic">{stats.xpProgress}%</span>
          </span>
          <span className="text-[9px] font-bold text-on-surface/20 uppercase tracking-[0.2em] font-body">
            {stats.xpProgress} / 100 XP
          </span>
        </div>
        
        <div className={`w-full ${compact ? 'h-2' : 'h-2.5'} bg-background rounded-full overflow-hidden p-0 ghost-border`}>
          <div 
            className="h-full bg-primary rounded-full transition-transform duration-1000 ease-out relative shadow-[0_0_15px_rgba(255,175,215,0.4)] origin-left"
            style={{ transform: `scaleX(${progressPercent / 100})`, width: '100%' }}
          />
        </div>
      </div>

      {/* XP Rewards - Minimalist Chips */}
      {!compact && (
        <div className="mt-8 pt-6 border-t border-white/5 relative z-10">
          <div className="grid grid-cols-3 gap-3">
            <XPBadge label="Meal" bonus="+5" color="text-on-surface-variant" bg="bg-surface-container-high" />
            <XPBadge label="AI Analysed" bonus="+10" color="text-primary" bg="bg-primary/10" border />
            <XPBadge label="Goal Hit" bonus="+20" color="text-secondary" bg="bg-secondary/10" border />
          </div>
        </div>
      )}
    </div>
  );
}

function XPBadge({ label, bonus, color, bg, border }: any) {
  return (
    <div className={`${bg} ${border ? 'ghost-border' : ''} rounded-2xl p-3 text-center transition-all active:scale-95 group/badge`}>
      <div className={`text-sm font-black ${color} font-heading`}>{bonus}</div>
      <div className="text-[7px] font-bold uppercase tracking-[0.3em] text-on-surface-variant/30 mt-1 font-body">{label}</div>
    </div>
  );
}
