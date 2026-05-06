import { useState, useEffect } from 'react';
import { TopBarMobile } from './TopBarMobile';
import { BottomNavMobile } from './BottomNavMobile';

export function MobileLayout({ children }: { children: React.ReactNode }) {

  return (
    <div className="min-h-screen bg-background text-on-surface font-body pb-24 selection:bg-primary selection:text-on-primary">
      <TopBarMobile />
      <main className="pt-[calc(5rem+env(safe-area-inset-top))] px-6 animate-in fade-in slide-in-from-bottom-4 duration-700 ease-out">
        {children}
      </main>
      <BottomNavMobile />
      
      {/* Global Ambient Glows - Refined for Academic Noir */}
      <div className="fixed top-0 left-0 w-full h-full pointer-events-none overflow-hidden z-[-1]">
        <div className="absolute -top-[15%] -left-[10%] w-[60%] h-[40%] bg-primary/5 blur-[120px] rounded-full animate-pulse opacity-60" />
        <div className="absolute top-[35%] -right-[20%] w-[70%] h-[50%] bg-secondary/5 blur-[150px] rounded-full animate-pulse delay-1000 opacity-40" />
      </div>
    </div>
  );
}
