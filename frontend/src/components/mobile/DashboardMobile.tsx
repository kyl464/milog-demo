'use client';

import { useFoodLogs } from '@/contexts/FoodLogContext';
import { useAuth } from '@/contexts/AuthContext';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { StreakCalendar } from '@/components/StreakCalendar';
import { XPProgressBar } from '@/components/XPProgressBar';
import { MealDetailModal } from '@/components/modals/MealDetailModal';
import { FoodLog } from '@/lib/api';
import { DailyQuests } from '@/components/DailyQuests';

export function DashboardMobile() {
  const { user } = useAuth();
  const { todayTotals, allLogs, insights, dashboardInsight } = useFoodLogs();
  const router = useRouter();
  const [hydration, setHydration] = useState(1.8);
  const [sleep, setSleep] = useState(7.4);
  const [selectedMeal, setSelectedMeal] = useState<FoodLog | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  
  // Setup Check
  useEffect(() => {
    if (user && (user.weight === 0 || user.height === 0)) {
      router.push('/setup');
    }
  }, [user, router]);

  // Fix legacy targets.tdee access
  const targetCalories = user?.target_tdee || 2400;
  const progressPercent = Math.min(Math.round((todayTotals.calories / targetCalories) * 100), 100);

  const recentLogs = allLogs.slice(0, 3);

  return (
    <div className="space-y-12 pb-32">
      {/* 1. Header Section - Editorial Style */}
      <section className="flex flex-col gap-2 group">
        <span className="font-black tracking-[0.4em] uppercase text-[10px] text-primary font-body animate-in slide-in-from-left duration-700">
          TODAY'S FOCUS • {new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
        </span>
        <h2 className="text-5xl font-black font-heading tracking-tight text-on-surface italic animate-in slide-in-from-left duration-1000 delay-100">
          Dashboard
        </h2>
      </section>

      {/* 2. Main Calorie Stats */}
      <section className="relative overflow-hidden rounded-[3rem] bg-surface-container-low p-10 flex items-center justify-between shadow-[0_20px_50px_rgba(0,0,0,0.4)] ghost-border group">
        <div className="absolute top-0 right-0 w-48 h-48 bg-primary/10 rounded-full blur-[80px] -mr-16 -mt-16 group-hover:bg-primary/20 transition-colors duration-1000" />
        
        <div className="space-y-4 z-10 relative">
          <div className="space-y-1">
            <p className="font-black text-[10px] uppercase tracking-[0.3em] text-secondary/60 font-body">Calories Consumed</p>
            <div className="flex items-baseline gap-2">
              <span className="text-5xl font-black text-primary font-heading tracking-tighter italic tabular-nums">{todayTotals.calories.toLocaleString()}</span>
              <span className="text-on-surface-variant font-black text-sm lowercase opacity-40">/ {targetCalories} kcal</span>
            </div>
          </div>
          
          {progressPercent > 0 && progressPercent < 100 && (
            <div className="text-sm text-tertiary flex items-center gap-2 font-black font-body bg-tertiary/10 px-4 py-2 rounded-2xl border border-tertiary/10 scale-95 origin-left">
              <span className="material-symbols-outlined text-sm fill-[1] animate-pulse">bolt</span>
              <span className="uppercase tracking-widest text-[9px]">On Track</span>
            </div>
          )}
        </div>

        <div className="relative flex items-center justify-center z-10 scale-110">
          <svg className="w-28 h-28 -rotate-90">
            <circle className="text-surface-container-highest opacity-10" cx="56" cy="56" fill="transparent" r="48" stroke="currentColor" strokeWidth="8"></circle>
            <circle 
              className="text-primary transition-all duration-1000 ease-out shadow-[0_0_20px_rgba(255,175,215,0.4)]" 
              cx="56" cy="56" fill="transparent" r="48" stroke="currentColor" 
              strokeDasharray="301.6" 
              style={{ strokeDashoffset: 301.6 * (1 - progressPercent / 100) }}
              strokeLinecap="round" strokeWidth="8"
            ></circle>
          </svg>
          <span className="absolute font-black font-heading text-lg text-on-surface italic">{progressPercent}%</span>
        </div>
      </section>

      {/* 3. Nutrition Macros (Rings) */}
      <section className="grid grid-cols-3 gap-4 bg-surface-container-low/50 p-8 rounded-[3rem] ghost-border shadow-ambient">
          <MacroRing 
            label="Protein" 
            value={todayTotals.protein} 
            target={Math.round(targetCalories * 0.4 / 4)} 
            color="text-primary" 
            bgColor="bg-primary/10"
          />
          <MacroRing 
            label="Carbs" 
            value={todayTotals.carbs} 
            target={Math.round(targetCalories * 0.35 / 4)} 
            color="text-secondary" 
            bgColor="bg-secondary/10"
          />
          <MacroRing 
            label="Fat" 
            value={todayTotals.fat} 
            target={Math.round(targetCalories * 0.25 / 9)} 
            color="text-tertiary" 
            bgColor="bg-tertiary/10"
          />
      </section>

      {/* 4. Hydration & Rest Metrics */}
      <div className="grid grid-cols-2 gap-5">
        <StatsCard 
          label="Hydration" 
          value={hydration.toFixed(1)} 
          unit="LITERS" 
          icon="water_drop" 
          color="text-secondary" 
          onClick={() => setHydration(v => Math.min(v + 0.25, 4))} 
        />
        <StatsCard 
          label="Rest Time" 
          value={sleep.toFixed(1)} 
          unit="HOURS" 
          icon="bedtime" 
          color="text-primary" 
          onClick={() => setSleep(v => Math.min(v + 0.5, 12))} 
        />
      </div>

      {/* 5. AI Synthesis Card */}
      <section className="bg-gradient-to-br from-secondary/10 to-surface-container-low p-8 rounded-[2.5rem] ghost-border relative overflow-hidden group active:scale-[0.98] transition-transform duration-500 shadow-ambient">
        <div className="absolute -right-6 -top-6 opacity-[0.05] group-hover:rotate-12 transition-transform duration-1000 scale-150">
          <span className="material-symbols-outlined text-9xl">psychology</span>
        </div>
        
        <div className="flex items-center gap-4 mb-4 relative z-10 font-heading italic">
          <div className="p-3 bg-background rounded-2xl ghost-border shadow-inner">
            <span className="material-symbols-outlined text-secondary fill-[1] text-2xl font-black">auto_awesome</span>
          </div>
          <h3 className="text-xl font-black text-on-surface tracking-tight uppercase">Daily Insight</h3>
        </div>
        <div className="text-sm leading-relaxed text-on-surface/80 font-body relative z-10 opacity-70 italic px-1">
          {user?.subscription_tier !== 'premium' ? (
            <button 
              onClick={() => router.push('/premium')}
              className="w-full text-left flex items-center gap-4 py-2 not-italic"
            >
              <span className="material-symbols-outlined text-primary fill-[1]">lock</span>
              <div>
                <p className="text-xs font-black text-primary not-italic">Unlock AI Insights</p>
                <p className="text-[10px] text-on-surface-variant/60 font-bold">Upgrade to Premium for daily analysis</p>
              </div>
            </button>
          ) : !dashboardInsight ? (
            <div className="space-y-2 animate-pulse py-2">
              <div className="h-3 bg-secondary/20 rounded-full w-full" />
              <div className="h-3 bg-secondary/20 rounded-full w-[85%]" />
            </div>
          ) : (
            dashboardInsight
          )}
        </div>
      </section>

      {/* 6. Recent Meal Archives */}
      <section className="space-y-6">
        <div className="flex justify-between items-end px-1">
          <div className="space-y-1">
            <h3 className="text-2xl font-black text-on-surface font-heading tracking-tight italic">Recent Logs</h3>
            <div className="h-0.5 w-12 bg-primary/30 rounded-full" />
          </div>
        </div>
        
        <div className="grid grid-cols-1 gap-4">
          {recentLogs.map((log) => (
            <div 
              key={log.id}
              onClick={() => {
                setSelectedMeal(log);
                setIsDetailOpen(true);
              }}
              className="bg-surface-container-low rounded-[2rem] p-5 flex items-center gap-5 active:bg-surface-container-high transition-colors ghost-border group"
            >
              <div className="size-20 rounded-[1.5rem] overflow-hidden flex-shrink-0 bg-background flex items-center justify-center ghost-border transition-transform group-hover:scale-95 duration-500 shadow-inner p-1">
                {log.image_url ? (
                  <img src={log.image_url} alt={log.food_name} className="w-full h-full object-cover rounded-xl shadow-lg" />
                ) : (
                  <span className="material-symbols-outlined text-on-surface/5 text-4xl italic">restaurant</span>
                )}
              </div>
              <div className="flex-grow min-w-0 space-y-1">
                <div className="flex justify-between items-start">
                  <h4 className="text-lg font-black text-on-surface font-heading italic truncate">{log.food_name}</h4>
                  <span className="text-[10px] text-on-surface-variant font-bold uppercase opacity-30">{new Date(log.log_date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                </div>
                <div className="flex items-center gap-3">
                   <div className="px-3 py-1 bg-primary/10 rounded-full min-w-[75px] text-center">
                     <span className="text-[12px] text-primary font-black tracking-widest tabular-nums">{log.calories} <span className="text-[8px] opacity-60">KCAL</span></span>
                   </div>
                   <div className="px-3 py-1 bg-surface-container-highest rounded-full flex-grow truncate">
                     <span className="text-[10px] text-on-surface-variant font-black tracking-widest opacity-60 uppercase truncate block">{log.portion_desc || '1 Serving'}</span>
                   </div>
                </div>
              </div>
            </div>
          ))}
          {recentLogs.length === 0 && (
            <div className="py-12 flex flex-col items-center gap-4 opacity-20 italic">
              <span className="material-symbols-outlined text-5xl">folder_off</span>
              <p className="text-sm font-black uppercase tracking-widest">No archives found</p>
            </div>
          )}
        </div>
      </section>

      {/* 7. Rank Status */}
      <div className="space-y-4">
        <h3 className="text-[10px] font-black tracking-[0.4em] uppercase text-on-surface-variant px-1 italic opacity-40">Current Rank</h3>
        <XPProgressBar compact />
      </div>

      {/* 8. Daily Quests */}
      <DailyQuests />

      {/* 9. Streak Calendar */}
      <div className="space-y-4">
         <h3 className="text-[10px] font-black tracking-[0.4em] uppercase text-on-surface-variant px-1 italic opacity-40">Streak Calendar</h3>
         <StreakCalendar compact />
      </div>

      <MealDetailModal 
        isOpen={isDetailOpen}
        onClose={() => setIsDetailOpen(false)}
        log={selectedMeal}
        insight={selectedMeal ? insights[selectedMeal.id] : undefined}
      />
    </div>
  );
}

function MacroRing({ label, value, target, color, bgColor }: { label: string, value: number, target: number, color: string, bgColor: string }) {
  const percent = Math.min(Math.round((value / target) * 100), 100);
  const size = 64;
  const stroke = 6;
  const radius = (size - stroke) / 2;
  const circumference = radius * 2 * Math.PI;
  const offset = circumference - (percent / 100) * circumference;

  return (
    <div className="flex flex-col items-center gap-3 group">
      <div className="relative flex items-center justify-center">
        <svg width={size} height={size} className="-rotate-90">
          <circle 
            className="text-on-surface/5" 
            cx={size/2} cy={size/2} r={radius} 
            fill="transparent" stroke="currentColor" strokeWidth={stroke} 
          />
          <circle 
            className={`${color} transition-[stroke-dashoffset] duration-1000 ease-out`} 
            cx={size/2} cy={size/2} r={radius} 
            fill="transparent" stroke="currentColor" strokeWidth={stroke} 
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            strokeLinecap="round"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center pt-0.5">
          <span className="text-[10px] font-black text-on-surface leading-none tabular-nums">{percent}%</span>
        </div>
      </div>
      <div className="text-center space-y-0.5">
        <p className={`text-[9px] font-black uppercase tracking-widest opacity-40 font-body`}>{label}</p>
        <p className="text-[10px] font-black text-on-surface font-heading italic">{value}g</p>
      </div>
    </div>
  );
}

function StatsCard({ label, value, unit, icon, color, onClick }: any) {
  return (
    <div 
      onClick={onClick}
      className="bg-surface-container-low p-7 rounded-[2.5rem] ghost-border space-y-5 active:scale-95 transition-transform group shadow-ambient"
    >
      <div className={`size-12 rounded-2xl bg-surface-container-high flex items-center justify-center ${color} group-hover:scale-110 transition-transform duration-500 shadow-inner`}>
        <span className="material-symbols-outlined fill-[1] text-2xl">{icon}</span>
      </div>
      <div className="space-y-1">
        <p className="text-3xl font-black text-on-surface font-heading italic tracking-tighter leading-none tabular-nums">{value} <span className="text-[10px] font-body not-italic tracking-[0.2em] block mt-1 opacity-40 uppercase">{unit}</span></p>
        <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-on-surface-variant/40 mt-1">{label}</p>
      </div>
    </div>
  );
}
