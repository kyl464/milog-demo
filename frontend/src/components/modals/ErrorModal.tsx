'use client';

import React from 'react';

interface ErrorModalProps {
  isOpen: boolean;
  onClose: () => void;
  message: string;
  subMessage?: string;
}

export function ErrorModal({ isOpen, onClose, message, subMessage }: ErrorModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[2000] flex items-center justify-center p-6">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-background/90 backdrop-blur-xl animate-in fade-in duration-500" 
        onClick={onClose}
      />
      
      {/* Modal Card */}
      <div className="relative bg-surface-container border border-error/20 rounded-[3rem] p-10 flex flex-col items-center text-center shadow-[0_40px_80px_rgba(0,0,0,0.6)] animate-in zoom-in-95 duration-300 max-w-sm w-full">
        {/* Error Icon Circle */}
        <div className="size-24 bg-error/10 rounded-full flex items-center justify-center mb-8 relative">
          <div className="absolute inset-0 bg-error/20 blur-2xl rounded-full animate-pulse" />
          <div className="size-16 bg-error rounded-full flex items-center justify-center shadow-[0_0_30px_rgba(239,68,68,0.5)]">
            <span className="material-symbols-outlined text-white text-4xl font-black">warning</span>
          </div>
        </div>

        <h2 className="text-3xl font-black text-white mb-2 font-heading italic tracking-tighter leading-none">{message}</h2>
        {subMessage && (
          <p className="text-[10px] text-white/40 font-bold uppercase tracking-[0.3em] leading-relaxed italic">
            {subMessage}
          </p>
        )}

        <button 
          onClick={onClose}
          className="mt-8 w-full bg-surface-container-highest text-white font-black py-4 rounded-2xl hover:bg-surface-bright transition-all uppercase text-[10px] tracking-widest ghost-border"
        >
          Try Again
        </button>
      </div>
    </div>
  );
}
