'use client';

import { DetectionResult } from '@/lib/api';
import { useState } from 'react';

interface MealValidationMobileProps {
  image: string | null;
  result: DetectionResult | null;
  mealName: string;
  setMealName: (val: string) => void;
  portionSize: string;
  setPortionSize: (val: string) => void;
  mealTime: string;
  setMealTime: (val: string) => void;
  isEditing: boolean;
  setIsEditing: (val: boolean) => void;
  editableNutrition: { calories: number; protein: number; carbs: number; fat: number };
  setEditableNutrition: (val: any) => void;
  onSave: () => void;
  onDiscard: () => void;
  onReanalyze: () => void;
  onImageClick?: () => void;
  isAnalyzing: boolean;
  isReanalyzing: boolean;
  isSaving: boolean;
  progress: number;
}

export function MealValidationMobile({
  image, result, mealName, setMealName, portionSize, setPortionSize,
  mealTime, setMealTime, isEditing, setIsEditing, editableNutrition,
  setEditableNutrition, onSave, onDiscard, onReanalyze, onImageClick,
  isAnalyzing, isReanalyzing, isSaving, progress
}: MealValidationMobileProps) {

  return (
    <div className="space-y-8 pb-12 font-body">
      {/* Header Section */}
      <section className="space-y-2">
        <h2 className="text-4xl font-black font-heading tracking-tight text-on-surface italic leading-none">
          Meal <span className="text-primary not-italic"> Validation</span>
        </h2>
        <p className="text-[10px] text-on-surface-variant font-bold uppercase tracking-[0.3em]">
          MiLog AI Tracker • 99% Accuracy
        </p>
      </section>

      {/* Image Gallery Area with Scan Animation */}
      <section 
        className="relative rounded-[3rem] overflow-hidden ghost-border aspect-square bg-surface-container-lowest cursor-pointer active:scale-[0.98] transition-all group"
        onClick={onImageClick}
      >
        {image ? (
          <img src={image} alt="Meal" className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center text-on-surface/10">
            <span className="material-symbols-outlined" style={{ fontSize: 64 }}>photo_camera</span>
          </div>
        )}
        
        {/* Detection Status Badge */}
        <div className="absolute top-6 left-6 flex items-center gap-3">
          <div className="size-3 bg-tertiary rounded-full animate-pulse shadow-[0_0_10px_rgba(49,227,104,0.6)]" />
          <span className="text-on-surface text-[10px] font-black uppercase tracking-[0.2em] italic bg-background/40 backdrop-blur-md px-4 py-1.5 rounded-full ghost-border">
            AI Detection Active
          </span>
        </div>

        {/* Scan Line Animation */}
        {(isAnalyzing || isReanalyzing || result) && (
          <div className="absolute inset-0 pointer-events-none">
             <div className="w-full h-[2px] bg-gradient-to-r from-transparent via-primary to-transparent animate-scan absolute shadow-[0_0_15px_rgba(255,175,215,0.8)] z-20" />
             <div className="absolute inset-0 bg-primary/5 mix-blend-overlay" />
          </div>
        )}
      </section>

      {/* Input Fields - Academic Grid */}
      <section className="space-y-6">
        <div className="space-y-2">
          <label className="text-[10px] font-black tracking-[0.3em] uppercase text-on-surface-variant italic ml-4">Meal Name</label>
          <div className="flex gap-2">
            <input 
              className="flex-grow bg-surface-container-highest rounded-2xl px-6 py-5 text-on-surface focus:bg-surface-bright transition-all outline-none font-heading italic tracking-tight text-lg ghost-border"
              type="text" 
              value={mealName}
              onChange={(e) => setMealName(e.target.value)}
              placeholder="Input meal name..."
            />
            <button 
              onClick={onReanalyze}
              disabled={!mealName || isReanalyzing}
              className="px-5 bg-surface-container-low rounded-2xl text-on-surface-variant active:scale-95 transition-all disabled:opacity-30 ghost-border"
            >
              <span className="material-symbols-outlined text-2xl italic">refresh</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="text-[10px] font-black tracking-[0.3em] uppercase text-on-surface-variant italic ml-4">Portion</label>
            <input 
              className="w-full bg-surface-container-highest rounded-2xl px-6 py-4 text-on-surface font-black outline-none italic tracking-tight ghost-border focus:bg-surface-bright transition-all"
              type="text" 
              value={portionSize}
              placeholder='1 Plate (250gr)'
              onChange={(e) => setPortionSize(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-black tracking-[0.3em] uppercase text-on-surface-variant italic ml-4">Time</label>
            <input 
              className="w-full bg-surface-container-highest rounded-2xl px-6 py-4 text-on-surface font-black outline-none italic tracking-tight ghost-border focus:bg-surface-bright transition-all"
              type="time" 
              value={mealTime}
              onChange={(e) => setMealTime(e.target.value)}
            />
          </div>
        </div>
      </section>

      {/* Nutrition Matrix */}
      <section className="grid grid-cols-2 gap-4">
        {[
          { label: 'Energy', key: 'calories', unit: 'kcal', color: 'text-primary', bg: 'bg-primary/5' },
          { label: 'Prot', key: 'protein', unit: 'g', color: 'text-secondary', bg: 'bg-secondary/5' },
          { label: 'Carb', key: 'carbs', unit: 'g', color: 'text-tertiary', bg: 'bg-tertiary/5' },
          { label: 'Fat', key: 'fat', unit: 'g', color: 'text-on-surface-variant', bg: 'bg-surface-container-highest/30' },
        ].map((macro) => (
          <div key={macro.key} className={`${macro.bg} p-6 rounded-[2rem] ghost-border flex flex-col gap-2 relative group`}>
            <span className={`text-[10px] font-black tracking-[0.2em] uppercase ${macro.color} font-body italic`}>{macro.label}</span>
            <div className="flex items-baseline gap-2">
              <input 
                type="number" 
                value={(editableNutrition as any)[macro.key]}
                onChange={(e) => setEditableNutrition({ ...editableNutrition, [macro.key]: Number(e.target.value) })}
                className="w-16 bg-transparent text-2xl font-black text-on-surface outline-none font-heading italic tracking-tighter"
              />
              <span className="text-[10px] font-bold text-on-surface/20 uppercase tracking-widest">{macro.unit}</span>
            </div>
          </div>
        ))}
      </section>

      {/* AI Insight Snippet */}
      {result && (
        <section className="bg-surface-container-low rounded-3xl p-6 ghost-border flex gap-4 items-start animate-fade-in">
           <span className="material-symbols-outlined text-secondary text-2xl italic">psychology</span>
           <p className="text-xs text-on-surface/60 italic leading-relaxed font-body">
             AI detects high glycemic index components. Consider balancing with additional fiber for optimal student focus.
           </p>
        </section>
      )}

      {/* Action Suite */}
      <section className="flex flex-col gap-4 py-6">
        <button 
          onClick={onSave}
          disabled={!result || isSaving}
          className="w-full bg-primary text-on-primary font-black py-6 rounded-[2rem] shadow-ambient active:scale-[0.98] transition-all text-sm tracking-[0.3em] uppercase flex items-center justify-center gap-4 disabled:opacity-50"
        >
          {isSaving ? (
            <div className="size-6 border-4 border-on-primary border-t-transparent rounded-full animate-spin" />
          ) : (
            <>
              <span className="material-symbols-outlined font-bold text-2xl">verified</span>
              Save Log
            </>
          )}
        </button>
        <button 
          onClick={onDiscard}
          className="w-full bg-transparent text-on-surface-variant/40 font-black py-4 rounded-[1.5rem] active:scale-95 transition-all text-[10px] tracking-[0.4em] uppercase flex items-center justify-center gap-3 hover:text-error transition-colors"
        >
          <span className="material-symbols-outlined text-xl">delete_forever</span>
          Discard
        </button>
      </section>
    </div>
  );
}
