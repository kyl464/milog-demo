'use client';

import { useState, useEffect } from 'react';
import { useFoodLogs } from '@/contexts/FoodLogContext';
import { useGamification } from '@/contexts/GamificationContext';

interface Quest {
  id: string;
  title: string;
  description: string;
  target: number;
  current: number;
  rewardXP: number;
  rewardCoins: number;
  icon: string;
  color: string;
}

export function DailyQuests() {
  const { todayTotals, allLogs } = useFoodLogs();
  const { stats } = useGamification();
  const [quests, setQuests] = useState<Quest[]>([]);

  useEffect(() => {
    // Generate dynamic quests based on today's logs and user targets
    const dailyQuests: Quest[] = [
      {
        id: 'meals',
        title: 'Meal Logger',
        description: 'Log 3 meals today',
        target: 3,
        current: allLogs.filter(l => new Date(l.log_date).toDateString() === new Date().toDateString()).length,
        rewardXP: 15,
        rewardCoins: 5,
        icon: 'restaurant',
        color: 'text-primary'
      },
      {
        id: 'analysis',
        title: 'Smart Scan',
        description: 'Scan 1 meal using AI',
        target: 1,
        current: allLogs.filter(l => l.is_ai_generated && new Date(l.log_date).toDateString() === new Date().toDateString()).length,
        rewardXP: 25,
        rewardCoins: 10,
        icon: 'auto_awesome',
        color: 'text-secondary'
      },
      {
        id: 'protein',
        title: 'Protein Target',
        description: 'Reach 80g protein',
        target: 80,
        current: Math.round(todayTotals.protein),
        rewardXP: 30,
        rewardCoins: 15,
        icon: 'fitness_center',
        color: 'text-tertiary'
      }
    ];
    setQuests(dailyQuests);
  }, [todayTotals, allLogs]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col px-1">
        <h3 className="text-[10px] font-black tracking-[0.3em] uppercase text-on-surface-variant/40 italic">Daily Missions</h3>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {quests.map((quest) => {
          const progress = Math.min((quest.current / quest.target) * 100, 100);
          const isComplete = quest.current >= quest.target;

          return (
            <div 
              key={quest.id}
              className={`bg-surface-container-low p-6 rounded-[2.5rem] ghost-border transition-all duration-300 ${isComplete ? 'opacity-40' : ''}`}
            >
              <div className="flex items-center gap-5">
                <div className={`size-12 rounded-2xl bg-background flex items-center justify-center ghost-border ${isComplete ? 'text-tertiary' : quest.color}`}>
                  <span className="material-symbols-outlined font-black text-2xl">
                    {isComplete ? 'check' : quest.icon}
                  </span>
                </div>
                
                <div className="flex-grow space-y-1">
                  <div className="flex justify-between items-baseline">
                    <h4 className="text-lg font-black font-heading italic tracking-tighter text-on-surface">
                      {quest.title}
                    </h4>
                    <span className="text-[10px] font-black text-primary uppercase tracking-widest">
                      +{quest.rewardXP} XP
                    </span>
                  </div>
                  <p className="text-[11px] text-on-surface-variant font-bold opacity-50 uppercase tracking-widest">
                    {quest.description}
                  </p>
                  
                  <div className="pt-3 flex items-center gap-4">
                    <div className="h-1 flex-grow bg-background rounded-full overflow-hidden">
                      <div 
                        className={`h-full transition-all duration-700 ${isComplete ? 'bg-tertiary' : quest.color.replace('text-', 'bg-')}`} 
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                    <span className="text-[10px] font-black text-on-surface-variant tabular-nums opacity-40">
                      {quest.current}/{quest.target}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
