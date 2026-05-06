'use client';

import { useState, useRef } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { foodLogsApi } from '@/lib/api';
import { useFoodLogs } from '@/contexts/FoodLogContext';
import { UsageLimitModal } from './modals/UsageLimitModal';

interface ManualLogFormProps {
  onSuccess: () => void;
  onCancel: () => void;
  isMobile?: boolean;
}

export function ManualLogForm({ onSuccess, onCancel, isMobile }: ManualLogFormProps) {
  const { token } = useAuth();
  const { refreshTodayData } = useFoodLogs();
  const { user } = useAuth();
  const [isSaving, setIsSaving] = useState(false);
  const [isLimitModalOpen, setIsLimitModalOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const now = new Date();
  const initialTime = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });

  const [formData, setFormData] = useState({
    food_name: '',
    calories: '',
    protein: '',
    carbs: '',
    fat: '',
    portion_desc: '1 Portion',
    log_time: initialTime,
  });

  const [imagePreview, setImagePreview] = useState<string | null>(null);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    
    setIsSaving(true);
    try {
      await foodLogsApi.create(token, {
        food_name: formData.food_name,
        nutrition: {
          calories: Number(formData.calories),
          protein: Number(formData.protein),
          carbs: Number(formData.carbs),
          fat: Number(formData.fat),
        },
        portion_desc: formData.portion_desc,
        is_ai_generated: false,
        image_url: imagePreview || undefined,
        log_date: (() => {
          const [hours, minutes] = formData.log_time.split(':');
          const d = new Date();
          d.setHours(parseInt(hours), parseInt(minutes), 0, 0);
          return d.toISOString();
        })(),
      });
      
      await refreshTodayData();
      window.location.href = '/dashboard';
    } catch (error: any) {
      if (error.message === 'LIMIT_REACHED') {
        setIsLimitModalOpen(true);
      } else {
        console.error('Failed to create manual log:', error);
      }
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="font-body">
      <form onSubmit={handleSubmit} className="space-y-6">
      
      {/* Header Area */}
      <div className="flex gap-4 items-start">
        <div 
          onClick={() => fileInputRef.current?.click()}
          className="size-20 bg-surface-container-highest rounded-2xl ghost-border overflow-hidden relative cursor-pointer active:scale-95 transition-all flex items-center justify-center shrink-0"
        >
          {imagePreview ? (
            <img src={imagePreview} className="w-full h-full object-cover" alt="Preview" />
          ) : (
            <div className="flex flex-col items-center gap-1 opacity-20">
              <span className="material-symbols-outlined text-2xl italic">photo_camera</span>
            </div>
          )}
          <input type="file" ref={fileInputRef} onChange={handleImageChange} accept="image/*" className="hidden" />
        </div>

        <div className="flex-1 space-y-4">
          <div className="space-y-1.5">
            <label className="text-[10px] font-black tracking-[0.3em] uppercase text-on-surface-variant italic ml-2">Meal Name</label>
            <input
              required
              type="text"
              placeholder="Input Meal Name..."
              className="w-full bg-surface-container-highest/80 backdrop-blur-sm rounded-xl px-4 py-3 text-on-surface font-heading italic tracking-tight ghost-border focus:bg-surface-bright transition-all outline-none"
              value={formData.food_name}
              onChange={(e) => setFormData({ ...formData, food_name: e.target.value })}
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label className="text-[10px] font-black tracking-[0.3em] uppercase text-on-surface-variant italic ml-2">Portion</label>
          <input
            required
            type="text"
            className="w-full bg-surface-container-highest rounded-xl px-4 py-3 text-on-surface font-black ghost-border outline-none transition-all italic tracking-tight"
            value={formData.portion_desc}
            onChange={(e) => setFormData({ ...formData, portion_desc: e.target.value })}
          />
        </div>
        <div className="space-y-1.5">
          <label className="text-[10px] font-black tracking-[0.3em] uppercase text-on-surface-variant italic ml-2">Time</label>
          <input
            required
            type="time"
            className="w-full bg-surface-container-highest rounded-xl px-4 py-3 text-on-surface font-black ghost-border outline-none transition-all italic tracking-tight"
            value={formData.log_time}
            onChange={(e) => setFormData({ ...formData, log_time: e.target.value })}
          />
        </div>
      </div>

      <div className="bg-surface-container-high/90 backdrop-blur-xl p-6 rounded-[2rem] ghost-border space-y-6 shadow-ambient">
        <div className="grid grid-cols-2 gap-4">
           <div className="space-y-1.5">
            <label className="text-[10px] font-black tracking-[0.3em] uppercase text-on-surface-variant italic ml-2">Energy (Kcal)</label>
            <input
              required
              type="number"
              className="w-full bg-background rounded-xl px-4 py-3 text-primary font-black ghost-border outline-none transition-all italic tracking-tight"
              value={formData.calories}
              onChange={(e) => setFormData({ ...formData, calories: e.target.value })}
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-[10px] font-black tracking-[0.3em] uppercase text-on-surface-variant italic ml-2">Protein (G)</label>
            <input
              required
              type="number"
              className="w-full bg-background rounded-xl px-4 py-3 text-secondary font-black ghost-border outline-none transition-all italic tracking-tight"
              value={formData.protein}
              onChange={(e) => setFormData({ ...formData, protein: e.target.value })}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-[10px] font-black tracking-[0.3em] uppercase text-on-surface-variant italic ml-2">Carbs (G)</label>
            <input
              required
              type="number"
              className="w-full bg-background rounded-xl px-4 py-3 text-tertiary font-black ghost-border outline-none transition-all italic tracking-tight"
              value={formData.carbs}
              onChange={(e) => setFormData({ ...formData, carbs: e.target.value })}
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-[10px] font-black tracking-[0.3em] uppercase text-on-surface-variant italic ml-2">Fat (G)</label>
            <input
              required
              type="number"
              className="w-full bg-background rounded-xl px-4 py-3 text-on-surface-variant/40 font-black ghost-border outline-none transition-all italic tracking-tight"
              value={formData.fat}
              onChange={(e) => setFormData({ ...formData, fat: e.target.value })}
            />
          </div>
        </div>
      </div>

      <div className="pt-2">
        <button
          type="submit"
          disabled={isSaving}
          className="w-full bg-primary text-on-primary font-black py-5 rounded-[1.5rem] shadow-ambient active:scale-95 transition-all text-xs uppercase tracking-[0.4em] italic disabled:opacity-50 flex items-center justify-center gap-2"
        >
          {isSaving ? <div className="size-5 border-2 border-on-primary border-t-transparent rounded-full animate-spin" /> : 'Submit Log'}
        </button>
      </div>
      </form>

      <UsageLimitModal 
        isOpen={isLimitModalOpen}
        onClose={() => setIsLimitModalOpen(false)}
        limit={user?.subscription_tier === 'premium' ? 100 : 5}
        tier={user?.subscription_tier || 'free'}
      />
    </div>
  );
}
