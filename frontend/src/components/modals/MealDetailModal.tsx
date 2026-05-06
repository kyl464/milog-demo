'use client';

import React, { useState, useEffect } from 'react';
import { FoodLog } from '@/lib/api';
import { useFoodLogs } from '@/contexts/FoodLogContext';
import { useAuth } from '@/contexts/AuthContext';
import { useRouter } from 'next/navigation';

interface MealDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  log: FoodLog | null;
  insight?: string;
}

export function MealDetailModal({ isOpen, onClose, log, insight: initialInsight }: MealDetailModalProps) {
  const { getMealInsight } = useFoodLogs();
  const { user } = useAuth();
  const router = useRouter();
  const isPremium = user?.subscription_tier === 'premium';
  const [activeInsight, setActiveInsight] = React.useState<string | undefined>(initialInsight || log?.ai_insight);
  const [isLoadingInsight, setIsLoadingInsight] = React.useState(false);
  const [dragY, setDragY] = React.useState(0);
  const startY = React.useRef(0);

  const handleTouchStart = (e: React.TouchEvent) => {
    startY.current = e.touches[0].clientY;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    const currentY = e.touches[0].clientY;
    const diff = currentY - startY.current;
    if (diff > 0) {
      setDragY(diff);
    }
  };

  const handleTouchEnd = () => {
    if (dragY > 150) {
      onClose();
    }
    setDragY(0);
  };

  React.useEffect(() => {
    if (!isOpen) setDragY(0);
    // Immediate clear if the log changes to prevent showing previous log's insight
    if (!initialInsight && !log?.ai_insight) {
      setActiveInsight(undefined);
    } else {
      setActiveInsight(initialInsight || log?.ai_insight);
    }

    if (isOpen && log && !initialInsight && !log.ai_insight) {
      setIsLoadingInsight(true);
      getMealInsight(log.id).then(res => {
        if (res) setActiveInsight(res);
        setIsLoadingInsight(false);
      }).catch(() => {
        setIsLoadingInsight(false);
      });
    } else {
      // If we already have it (either from initialInsight or log.ai_insight), stop loading
      setIsLoadingInsight(false);
    }
  }, [isOpen, log?.id, initialInsight, getMealInsight]);

  if (!isOpen || !log) return null;

  const date = new Date(log.log_date);
  const dateStr = date.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
  const timeStr = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  return (
    <div className="fixed inset-0 z-[1000] flex items-end justify-center">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-background/90 backdrop-blur-xl transition-opacity animate-in fade-in duration-300"
        onClick={onClose}
        style={{ opacity: 1 - dragY / 500 }}
      />
      
      {/* Bottom Sheet */}
      <div 
        className="relative w-full max-w-md bg-surface-container rounded-t-[3rem] border-t border-white/10 shadow-[0_-20px_50px_rgba(0,0,0,0.5)] overflow-hidden animate-in slide-in-from-bottom duration-500 max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        style={{ 
          transform: `translateY(${dragY}px)`,
          transition: dragY === 0 ? 'transform 0.3s ease-out' : 'none'
        }}
      >
        {/* Handle */}
        <div className="w-full py-4 flex flex-col items-center cursor-grab active:cursor-grabbing">
          <div className="w-12 h-1.5 bg-white/10 rounded-full" />
        </div>

        <div className="flex-1 overflow-y-auto px-8 pb-10 space-y-8 custom-scrollbar">
          {/* Header Info */}
          <section className="space-y-4">
            <div className="flex justify-between items-start gap-4">
              <div className="space-y-1">
                <h2 className="text-2xl font-black text-white leading-tight">{log.food_name}</h2>
                <p className="text-[10px] font-black tracking-widest uppercase text-primary/60">{log.portion_desc}</p>
              </div>
              <div className="p-3 bg-primary/10 rounded-2xl flex flex-col items-center justify-center min-w-[70px]">
                <span className="text-lg font-black text-primary">{log.calories}</span>
                <span className="text-[8px] font-black text-primary/40 uppercase tracking-widest">kcal</span>
              </div>
            </div>

            <div className="flex items-center gap-2 px-1">
              <span className="material-symbols-outlined text-sm text-white/20">schedule</span>
              <span className="text-[10px] font-bold text-white/40 uppercase tracking-widest">{dateStr} • {timeStr}</span>
            </div>
          </section>

          {/* Meal Image */}
          <section className="relative aspect-[4/3] rounded-[2rem] overflow-hidden border border-white/5 shadow-2xl bg-surface-container-low">
            {log.image_url ? (
              <img src={log.image_url} alt={log.food_name} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-6xl opacity-10">🍽️</div>
            )}
            
            <div className="absolute top-4 right-4 flex gap-2">
                <div className="px-3 py-1.5 bg-background/60 backdrop-blur-md border border-white/10 rounded-full flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-[10px] text-primary fill-[1]">bolt</span>
                    <span className="text-[9px] font-black text-white uppercase tracking-widest">{log.is_ai_generated ? 'AI DETECTED' : 'MANUAL'}</span>
                </div>
            </div>
          </section>

          {/* Detailed Macros */}
          <section className="grid grid-cols-3 gap-3">
            <MacroBox label="Protein" value={log.protein} unit="g" color="text-primary" bg="bg-primary/10" dot="bg-primary" />
            <MacroBox label="Carbs" value={log.carbs} unit="g" color="text-secondary" bg="bg-secondary/10" dot="bg-secondary" />
            <MacroBox label="Fats" value={log.fat} unit="g" color="text-tertiary" bg="bg-tertiary/10" dot="bg-tertiary" />
          </section>

          {/* Gemini Insight */}
          <section className="bg-surface-container-high border border-white/5 rounded-3xl p-6 relative overflow-hidden">
            <div className="flex items-start gap-4 mb-3">
                <div className="p-2 bg-primary/10 rounded-xl">
                    <span className="material-symbols-outlined text-primary fill-[1] text-xl">auto_awesome</span>
                </div>
                <h3 className="text-[10px] font-black tracking-[0.2em] text-primary pt-2 uppercase">AI Analysis</h3>
            </div>
            <div className="min-h-[60px] flex flex-col justify-center">
              {!isPremium ? (
                <button 
                  onClick={() => { onClose(); router.push('/premium'); }}
                  className="flex items-center gap-4 py-2"
                >
                  <span className="material-symbols-outlined text-primary/60">lock</span>
                  <div>
                    <p className="text-xs font-black text-primary text-left">Unlock AI Analysis</p>
                    <p className="text-[10px] text-white/30 font-bold text-left">Premium feature</p>
                  </div>
                </button>
              ) : isLoadingInsight ? (
                <div className="space-y-2 animate-pulse">
                  <div className="h-3 bg-white/10 rounded-full w-full" />
                  <div className="h-3 bg-white/10 rounded-full w-[90%]" />
                  <div className="h-3 bg-white/10 rounded-full w-[40%]" />
                </div>
              ) : (
                <p className="text-xs leading-relaxed text-white/70 font-medium italic">
                  "{activeInsight || `This meal contributes ${log.protein}g of protein to your daily objective.`}"
                </p>
              )}
            </div>
            <div className="absolute -right-6 -bottom-6 size-24 bg-primary/5 blur-2xl rounded-full" />
          </section>

          {/* Close Action */}
          <button 
            onClick={onClose}
            className="w-full bg-surface-container-high text-white font-black py-5 rounded-[1.5rem] border border-white/5 active:scale-95 transition-all text-xs tracking-[0.3em] uppercase"
          >
            Return
          </button>
        </div>
      </div>
    </div>
  );
}

function MacroBox({ label, value, unit, color, bg, dot }: { label: string, value: number, unit: string, color: string, bg: string, dot: string }) {
  return (
    <div className={`${bg} border border-white/5 rounded-[1.5rem] p-4 flex flex-col items-center gap-1`}>
      <div className="flex items-center gap-1.5 mb-0.5">
        <div className={`size-1 rounded-full ${dot}`} />
        <span className={`text-[8px] font-black tracking-widest uppercase ${color}`}>{label}</span>
      </div>
      <div className="flex items-baseline gap-0.5">
        <span className="text-xl font-black text-white">{value}</span>
        <span className="text-[9px] font-bold text-white/20 uppercase">{unit}</span>
      </div>
    </div>
  );
}
