'use client';

import React from 'react';

interface SuccessModalProps {
  isOpen: boolean;
  message: string;
  subMessage?: string;
}

export function SuccessModal({ isOpen, message, subMessage }: SuccessModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[2000] flex items-center justify-center p-6">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-background/90 backdrop-blur-xl animate-in fade-in duration-500" />
      
      {/* Modal Card */}
      <div className="relative bg-surface-container border border-white/10 rounded-[3rem] p-10 flex flex-col items-center text-center shadow-[0_40px_80px_rgba(0,0,0,0.6)] animate-in zoom-in-95 duration-300 max-w-sm w-full">
        {/* Animated Checkmark Circle */}
        <div className="size-24 bg-primary/10 rounded-full flex items-center justify-center mb-8 relative">
          <div className="absolute inset-0 bg-primary/20 blur-2xl rounded-full animate-pulse" />
          <div className="size-16 bg-primary rounded-full flex items-center justify-center shadow-[0_0_30px_rgba(255,175,215,0.5)]">
            <span className="material-symbols-outlined text-on-primary text-4xl font-black">check</span>
          </div>
        </div>

        <h2 className="text-3xl font-black text-white mb-2 font-heading italic tracking-tighter leading-none">{message}</h2>
        {subMessage && (
          <p className="text-[10px] text-white/40 font-bold uppercase tracking-[0.3em] leading-relaxed italic">
            {subMessage}
          </p>
        )}

        {/* Loading bar for redirect */}
        <div className="w-full h-1 bg-white/5 rounded-full mt-10 overflow-hidden">
          <div className="h-full bg-primary animate-progress duration-[2000ms] ease-linear" />
        </div>
      </div>
    </div>
  );
}
