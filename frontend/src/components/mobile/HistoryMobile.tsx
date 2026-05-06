'use client';

import { useFoodLogs } from '@/contexts/FoodLogContext';
import { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { MealDetailModal } from '@/components/modals/MealDetailModal';
import { FoodLog } from '@/lib/api';

export function HistoryMobile() {
  const { allLogs, isLoading, insights, refreshAllLogs } = useFoodLogs();
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('All');
  const [activePeriod, setActivePeriod] = useState('All Time');
  const [customDate, setCustomDate] = useState<string>('');
  const dateInputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const [selectedMeal, setSelectedMeal] = useState<FoodLog | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);

  const filters = ['All', 'Breakfast', 'Lunch', 'Dinner', 'Snacks'];
  const periods = ['All Time', 'Today', 'Yesterday', 'Last 7 Days'];

  const filteredLogs = allLogs.filter(log => {
    const matchesSearch = log.food_name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesFilter = activeFilter === 'All' || 
                         (log.meal_type?.toLowerCase() === activeFilter.toLowerCase()) ||
                         (activeFilter === 'Snacks' && log.meal_type === 'snack');
    
    // Period Filtering
    const logDate = new Date(log.log_date);
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    const last7Days = new Date(today);
    last7Days.setDate(last7Days.getDate() - 7);

    let matchesPeriod = true;
    if (activePeriod === 'Today') {
      matchesPeriod = logDate >= today;
    } else if (activePeriod === 'Yesterday') {
      matchesPeriod = logDate >= yesterday && logDate < today;
    } else if (activePeriod === 'Last 7 Days') {
      matchesPeriod = logDate >= last7Days;
    }

    return matchesSearch && matchesFilter && matchesPeriod;
  });

  return (
    <div className="space-y-8 pb-12 font-body">
      {/* Header Section */}
      <section className="space-y-2">
        <h2 className="text-4xl font-black font-heading tracking-tight text-on-surface italic leading-none">
          Meal <span className="text-primary not-italic">History</span>
        </h2>
        <p className="text-[10px] text-on-surface-variant font-bold uppercase tracking-[0.3em]">
          Tracked Meals • {filteredLogs.length} Records
        </p>
      </section>

      {/* Search & Filters */}
      <section className="space-y-6">
        <div className="relative">
          <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-on-surface/20 text-xl">search</span>
          <input 
            type="text" 
            placeholder="Search history..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-surface-container-highest rounded-2xl pl-12 pr-4 py-4 text-sm text-on-surface placeholder:text-on-surface/20 focus:outline-none ghost-border focus:bg-surface-bright transition-colors"
          />
        </div>

        <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide no-scrollbar">
          {filters.map((filter) => (
            <button
              key={filter}
              onClick={() => setActiveFilter(filter)}
              className={`px-6 py-2.5 rounded-full text-[10px] font-black uppercase tracking-widest transition-colors whitespace-nowrap ${
                activeFilter === filter 
                  ? 'bg-primary text-on-primary shadow-lg shadow-primary/20' 
                  : 'bg-surface-container-low text-on-surface-variant/40 ghost-border hover:bg-surface-container-high'
              }`}
            >
              {filter}
            </button>
          ))}
        </div>

        <div className="flex gap-2 items-center overflow-x-auto pb-2 scrollbar-hide no-scrollbar">
          <input 
            type="date" 
            ref={dateInputRef}
            className="hidden"
            onChange={(e) => {
              const date = e.target.value;
              if (date) {
                setCustomDate(date);
                setActivePeriod('Custom');
                refreshAllLogs({ date });
              }
            }}
          />
          <button 
            onClick={() => dateInputRef.current?.showPicker ? dateInputRef.current.showPicker() : dateInputRef.current?.click()}
            className={`flex items-center shrink-0 transition-colors ${customDate ? 'text-primary' : 'text-on-surface/20 hover:text-on-surface'}`}
          >
            <span className="material-symbols-outlined text-sm">calendar_month</span>
          </button>
          
          {periods.map((period) => (
            <button
              key={period}
              onClick={() => {
                setActivePeriod(period);
                setCustomDate('');
                
                const now = new Date();
                const todayStr = now.toISOString().split('T')[0];
                
                if (period === 'Today') {
                  refreshAllLogs({ date: todayStr });
                } else if (period === 'Yesterday') {
                  const yesterday = new Date(now);
                  yesterday.setDate(yesterday.getDate() - 1);
                  refreshAllLogs({ date: yesterday.toISOString().split('T')[0] });
                } else if (period === 'Last 7 Days') {
                  const sevenDaysAgo = new Date(now);
                  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
                  refreshAllLogs({ startDate: sevenDaysAgo.toISOString().split('T')[0] });
                } else {
                  refreshAllLogs();
                }
              }}
              className={`px-4 py-1.5 rounded-xl text-[9px] font-bold uppercase tracking-wider transition-colors whitespace-nowrap ${
                activePeriod === period && !customDate
                  ? 'text-primary' 
                  : 'text-on-surface-variant/40 hover:text-on-surface'
              }`}
            >
              {period}
            </button>
          ))}

          {customDate && (
            <div className="flex items-center gap-2 bg-primary/10 px-3 py-1.5 rounded-xl border border-primary/20 shrink-0">
              <span className="text-[9px] font-black text-primary uppercase tracking-widest">{customDate}</span>
              <button 
                onClick={() => {
                  setCustomDate('');
                  setActivePeriod('All Time');
                  refreshAllLogs();
                }}
                className="material-symbols-outlined text-xs text-primary/60 hover:text-primary"
              >
                close
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Logs List - Editorial Style */}
      <section className="space-y-8">
        {isLoading ? (
          <div className="py-20 flex flex-col items-center gap-4">
             <div className="size-10 border-2 border-primary/20 border-t-primary rounded-full animate-spin" />
             <p className="text-[10px] font-black uppercase tracking-widest text-on-surface/20">Loading History...</p>
          </div>
        ) : filteredLogs.length > 0 ? (
          <div className="space-y-12">
            {/* Grouping could be added here if dates were processed */}
            <div className="space-y-6">
              <div className="flex items-center gap-4">
                <span className="text-[10px] font-black uppercase tracking-[0.3em] text-on-surface-variant italic">Timeline</span>
                <div className="h-px flex-1 bg-white/5" />
              </div>
              
              <div className="space-y-4">
                {filteredLogs.map((log) => (
                  <div 
                    key={log.id}
                    onClick={() => {
                      setSelectedMeal(log);
                      setIsDetailOpen(true);
                    }}
                    className="bg-surface-container-low rounded-[2rem] p-5 flex flex-col gap-5 border border-transparent active:scale-[0.98] transition-[transform,background-color] ghost-border hover:bg-surface-container-high group"
                  >
                    <div className="flex gap-5">
                      <div className="size-20 rounded-2xl overflow-hidden flex-shrink-0 bg-surface-container-highest flex items-center justify-center ghost-border relative">
                        {log.image_url ? (
                          <img src={log.image_url} alt={log.food_name} className="w-full h-full object-cover" />
                        ) : (
                          <span className="material-symbols-outlined text-on-surface/10 text-4xl">restaurant</span>
                        )}
                        <div className="absolute top-1 right-1 bg-tertiary/10 backdrop-blur-md rounded-lg px-2 py-2 border border-tertiary/20 flex items-center justify-center">
                          <span className="text-[7px] font-black text-tertiary uppercase tracking-tighter leading-none">AI</span>
                        </div>
                      </div>
                      
                      <div className="flex-grow min-w-0 py-1 flex flex-col justify-between">
                        <div>
                          <h4 className="text-xl font-black text-on-surface font-heading italic truncate leading-tight group-hover:text-primary transition-colors">{log.food_name}</h4>
                          <p className="text-[9px] text-on-surface-variant font-bold uppercase tracking-[0.2em] mt-1 opacity-60">
                            {new Date(log.log_date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} • {log.calories} kcal
                          </p>
                        </div>
                        
                        <div className="flex gap-4 items-center">
                          <div className={`px-2 py-0.5 rounded-md text-[8px] font-black uppercase tracking-tighter ${
                            log.meal_type === 'breakfast' ? 'bg-secondary/10 text-secondary' :
                            log.meal_type === 'lunch' ? 'bg-primary/10 text-primary' :
                            log.meal_type === 'dinner' ? 'bg-tertiary/10 text-tertiary' :
                            'bg-surface-container-highest text-on-surface-variant'
                          }`}>
                            {log.meal_type}
                          </div>
                          <MacroItem label="P" value={log.protein} color="text-primary" />
                          <MacroItem label="C" value={log.carbs} color="text-secondary" />
                          <MacroItem label="F" value={log.fat} color="text-tertiary" />
                        </div>
                      </div>
                    </div>

                    <div className="bg-surface-container-highest/30 rounded-2xl p-4 border-l-2 border-secondary/40 flex items-center justify-between group-hover:bg-surface-container-highest/50 transition-colors">
                      <div className="flex items-center gap-3">
                        <span className="material-symbols-outlined text-secondary text-base">psychology</span>
                        <p className="text-[10px] font-bold text-on-surface/60 italic leading-relaxed">Meal verified by AI</p>
                      </div>
                      <span className="material-symbols-outlined text-on-surface/10 group-hover:text-primary transition-colors">arrow_forward</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="py-24 flex flex-col items-center justify-center text-center space-y-4 rounded-[3rem] bg-surface-container-low/30 ghost-border">
            <span className="material-symbols-outlined text-6xl text-on-surface/10 italic">history_edu</span>
            <div className="space-y-1">
              <p className="font-black uppercase tracking-[0.4em] text-xs text-on-surface/20">No Records Found</p>
              <p className="text-[10px] text-on-surface/10 font-bold max-w-[200px] leading-relaxed">Start logging your meals to see your nutrition journey.</p>
            </div>
          </div>
        )}
      </section>

      <MealDetailModal 
        isOpen={isDetailOpen}
        onClose={() => setIsDetailOpen(false)}
        log={selectedMeal}
        insight={selectedMeal ? insights[selectedMeal.id] : undefined}
      />
    </div>
  );
}

function MacroItem({ label, value, color }: { label: string, value: number, color: string }) {
  return (
    <div className="flex items-baseline gap-1">
      <span className={`text-[10px] font-black font-heading ${color}`}>{label}</span>
      <span className="text-[10px] font-bold text-on-surface-variant">{value}g</span>
    </div>
  );
}
