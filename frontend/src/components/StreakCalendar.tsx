'use client';

import { useState, useEffect } from 'react';
import { useGamification } from '@/contexts/GamificationContext';

interface StreakCalendarProps {
  compact?: boolean; // For mobile
}

export function StreakCalendar({ compact }: StreakCalendarProps) {
  const { stats, calendarData, fetchCalendar, isLoadingCalendar } = useGamification();
  const [currentMonth, setCurrentMonth] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  });

  useEffect(() => {
    fetchCalendar(currentMonth);
  }, [currentMonth, fetchCalendar]);

  const days = calendarData[currentMonth] || [];
  
  // Use stats from context or default if null
  const displayStats = stats || { currentStreak: 0, longestStreak: 0, xp: 0, level: 1, xpProgress: 0 };

  const [year, month] = currentMonth.split('-').map(Number);
  const firstDayOfMonth = new Date(year, month - 1, 1).getDay(); // 0=Sun
  const daysInMonth = new Date(year, month, 0).getDate();
  const monthName = new Date(year, month - 1).toLocaleString('en-US', { month: 'long', year: 'numeric' });

  const dayDataMap = new Map(days.map(d => [d.date, d]));

  const prevMonth = () => {
    const d = new Date(year, month - 2, 1);
    setCurrentMonth(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
  };
  const nextMonth = () => {
    const d = new Date(year, month, 1);
    setCurrentMonth(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
  };

  const today = new Date().toISOString().split('T')[0];

  return (
    <div className={`${compact ? 'space-y-6' : 'space-y-8'} group h-full flex flex-col font-body`}>
      {/* Streak & XP Header */}
      <div className="flex items-center justify-between px-1">
        <div className="flex items-center gap-4">
          <div className="relative">
            <div className="absolute inset-0 bg-primary/20 blur-xl rounded-full scale-150 animate-pulse" />
            <div className={`${compact ? 'size-12' : 'size-14'} bg-primary rounded-2xl flex items-center justify-center shadow-lg relative z-10 transition-transform group-hover:rotate-12 duration-500`}>
              <span className={`${compact ? 'text-xl' : 'text-2xl'} animate-bounce-slow`}>🔥</span>
            </div>
          </div>
          <div>
            <div className={`${compact ? 'text-3xl' : 'text-4xl'} font-black text-on-surface leading-none tracking-tighter font-heading italic`}>{displayStats.currentStreak}</div>
            <div className="text-[9px] font-black uppercase tracking-[0.3em] text-primary/60 mt-1">Daily Streak</div>
          </div>
        </div>
        <div className="flex items-center gap-4 text-right">
          <div>
            <div className={`${compact ? 'text-3xl' : 'text-4xl'} font-black text-secondary leading-none tracking-tighter font-heading italic`}>{displayStats.longestStreak}</div>
            <div className="text-[9px] font-black uppercase tracking-[0.3em] text-secondary/40 mt-1">Best Highscore</div>
          </div>
          <div className={`${compact ? 'size-12' : 'size-14'} bg-surface-container-high rounded-2xl flex items-center justify-center ghost-border shadow-inner`}>
            <span className={`${compact ? 'text-xl' : 'text-2xl'} group-hover:scale-110 transition-transform`}>🏆</span>
          </div>
        </div>
      </div>

      {/* Calendar Area */}
      <div className={`${compact ? 'bg-surface-container-low rounded-[2.5rem] p-6 shadow-ambient' : 'bg-surface-container-low/50 backdrop-blur-xl rounded-[3rem] p-8 shadow-ambient flex-1'} transition-all duration-500 hover:border-primary/10 ghost-border`}>
        {/* Month Navigation */}
        <div className="flex items-center justify-between mb-8">
          <button 
            onClick={prevMonth} 
            className="size-10 bg-surface-container-high hover:bg-surface-bright rounded-2xl flex items-center justify-center transition-all active:scale-90 group/nav ghost-border"
          >
            <span className="material-symbols-outlined text-on-surface-variant text-sm group-hover/nav:text-on-surface transition-colors">chevron_left</span>
          </button>
          <div className="text-center">
            <span className={`font-black text-on-surface uppercase tracking-[0.2em] bg-surface-container-highest px-6 py-2 rounded-full ghost-border font-body text-[10px]`}>{monthName}</span>
          </div>
          <button 
            onClick={nextMonth} 
            className="size-10 bg-surface-container-high hover:bg-surface-bright rounded-2xl flex items-center justify-center transition-all active:scale-90 group/nav ghost-border"
          >
            <span className="material-symbols-outlined text-on-surface-variant text-sm group-hover/nav:text-on-surface transition-colors">chevron_right</span>
          </button>
        </div>

        {/* Weekday Headers */}
        <div className="grid grid-cols-7 gap-2 mb-4">
          {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
            <div key={i} className="text-center text-[10px] font-black uppercase text-on-surface-variant tracking-[0.3em] font-body opacity-40">{d}</div>
          ))}
        </div>

        {/* Day Grid */}
        <div className="grid grid-cols-7 gap-2">
          {/* Empty cells */}
          {Array.from({ length: firstDayOfMonth }).map((_, i) => (
            <div key={`empty-${i}`} className="aspect-square opacity-0" />
          ))}
          
          {/* Day cells */}
          {Array.from({ length: daysInMonth }).map((_, i) => {
            const day = i + 1;
            const dateKey = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            const data = dayDataMap.get(dateKey);
            const isToday = dateKey === today;
            const hasLogs = data && data.logsCount > 0;
            const goalReached = data?.goalReached;

            return (
              <div
                key={day}
                className={`aspect-square rounded-2xl flex flex-col items-center justify-center relative transition-all duration-300 group/day cursor-default overflow-hidden ${
                  isToday 
                    ? 'bg-primary/20 border-2 border-primary/50' 
                    : goalReached 
                      ? 'bg-surface-container-highest ghost-border hover:bg-surface-bright'
                      : hasLogs 
                        ? 'bg-error/10 border border-error/20 hover:bg-error/20' 
                        : 'hover:bg-surface-container-low hover:ghost-border'
                }`}
              >
                {/* Background Decor - Semi-transparent Fire on goal reached */}
                {goalReached && (
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-[0.15] scale-150 rotate-12 transition-transform group-hover/day:scale-[1.7] group-hover/day:rotate-0 duration-700">
                    <span className="text-4xl">🔥</span>
                  </div>
                )}
                
                {isToday && <div className="absolute inset-0 border-4 border-primary/10 rounded-2xl animate-pulse" />}
                
                <span className={`font-black relative z-10 ${compact ? 'text-[11px]' : 'text-xs'} ${isToday ? 'text-primary' : goalReached ? 'text-primary/70' : hasLogs ? 'text-error/60' : 'text-on-surface/80'} group-hover/day:scale-110 transition-transform font-body`}>
                  {day}
                </span>
                
                {/* Small Dot Indicator for simple logging without goal */}
                {!goalReached && hasLogs && (
                  <div className="absolute bottom-1.5 size-1 bg-error/40 rounded-full" />
                )}
              </div>
            );
          })}
        </div>

        {/* Legend */}
        <div className={`flex items-center justify-between ${compact ? 'mt-8' : 'mt-10'} pt-6 border-t border-white/5`}>
          <div className="flex items-center gap-3 group/leg">
            <div className="size-2 bg-error/30 rounded-full group-hover/leg:scale-125 transition-transform" />
            <span className="text-[9px] font-black uppercase tracking-[0.2em] text-on-surface-variant font-body opacity-40">Entry Logged</span>
          </div>
          <div className="flex items-center gap-3 group/leg">
            <div className="size-2 bg-primary/40 rounded-full group-hover/leg:scale-125 transition-transform ring-4 ring-primary/5" />
            <span className="text-[9px] font-black uppercase tracking-[0.2em] text-primary/60 font-body">Goal Reached</span>
          </div>
        </div>
      </div>
    </div>
  );
}
