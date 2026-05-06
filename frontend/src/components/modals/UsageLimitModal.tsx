'use client';

import React from 'react';
import { useRouter } from 'next/navigation';

interface UsageLimitModalProps {
  isOpen: boolean;
  onClose: () => void;
  limit: number;
  tier?: 'free' | 'premium';
}

export function UsageLimitModal({ isOpen, onClose, limit, tier = 'free' }: UsageLimitModalProps) {
  const router = useRouter();

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[2000] flex items-center justify-center p-6">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-background/90 backdrop-blur-xl animate-in fade-in duration-300"
        onClick={onClose}
      />
      
      {/* Modal */}
      <div 
        className="relative w-full max-w-sm bg-surface-container rounded-[3rem] border border-white/10 shadow-[0_40px_80px_rgba(0,0,0,0.6)] overflow-hidden animate-in zoom-in-95 duration-300"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Glow */}
        <div className="absolute -top-24 -left-24 w-48 h-48 bg-primary/10 blur-[60px] rounded-full" />
        <div className="absolute -bottom-24 -right-24 w-48 h-48 bg-secondary/10 blur-[60px] rounded-full" />
        
        <div className="p-10 flex flex-col items-center text-center relative z-10">
          {/* Lock Icon */}
          <div className="size-20 bg-primary/10 rounded-full flex items-center justify-center mb-6 relative">
            <div className="absolute inset-0 bg-primary/20 blur-xl rounded-full animate-pulse" />
            <span className="material-symbols-outlined text-4xl text-primary relative z-10 fill-[1]">lock</span>
          </div>
          
          <h2 className="text-2xl font-black text-white mb-2 tracking-tight font-heading italic">
            Daily Limit <span className="text-primary not-italic">Reached</span>
          </h2>
          
          <p className="text-sm text-white/40 leading-relaxed mb-8 max-w-[260px]">
            {tier === 'free' 
              ? `You've used your ${limit} free AI scan for today. Upgrade to Premium for unlimited scans!`
              : "You've reached the premium daily limit. Come back tomorrow!"}
          </p>
          
          <div className="w-full space-y-3">
            {tier === 'free' && (
              <button 
                onClick={() => {
                  onClose();
                  router.push('/premium');
                }}
                className="w-full bg-gradient-to-r from-primary to-secondary text-on-primary font-black py-5 rounded-2xl shadow-[0_10px_30px_rgba(255,175,215,0.3)] active:scale-95 transition-all text-sm uppercase tracking-[0.3em] flex items-center justify-center gap-3"
              >
                <span className="material-symbols-outlined font-bold fill-[1]">workspace_premium</span>
                Go Premium
              </button>
            )}
            
            <button 
              onClick={onClose}
              className="w-full bg-surface-container-highest text-white font-bold py-4 rounded-2xl border border-white/5 transition-all text-[10px] uppercase tracking-widest"
            >
              {tier === 'free' ? 'Continue with Manual Log' : 'Got it'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
