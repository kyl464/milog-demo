'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';

export function BottomNavMobile() {
  const pathname = usePathname();
  const router = useRouter();
  const [showLogChoice, setShowLogChoice] = useState(false);

  const navItems = [
    { label: 'Dashboard', icon: 'grid_view', href: '/dashboard' },
    { label: 'History', icon: 'history', href: '/history' },
  ];

  const NavItem = ({ item, active }: { item: typeof navItems[0], active: boolean }) => (
    <Link
      href={item.href}
      className={`flex flex-col items-center justify-center gap-1 transition-[transform,color] duration-300 active:scale-90 ${
        active ? 'text-primary' : 'text-slate-500 hover:text-secondary'
      }`}
    >
      <div className={`relative flex items-center justify-center p-2 rounded-xl transition-all duration-300 ${
        active ? 'bg-primary/10' : ''
      }`}>
        <span className={`material-symbols-outlined text-2xl ${active ? 'fill-[1]' : ''}`}>
          {item.icon}
        </span>
      </div>
      <span className="font-bold text-[9px] tracking-widest uppercase">{item.label}</span>
      {active && <div className="w-1.5 h-1.5 bg-primary rounded-full mt-1" />}
    </Link>
  );

  return (
    <>
      <nav className="fixed bottom-0 left-0 w-full flex justify-around items-center px-4 pb-[calc(env(safe-area-inset-bottom)+0.5rem)] pt-1 bg-background/80 backdrop-blur-2xl z-[100] rounded-t-[2.5rem] border-t border-white/5 shadow-[0_-12px_40px_rgba(0,0,0,0.5)]">
        <NavItem item={navItems[0]} active={pathname === '/dashboard'} />

        {/* Central Featured FAB (Log) */}
        <div className="relative -top-8 flex flex-col items-center group">
          <div className="absolute inset-0 bg-primary/20 blur-2xl rounded-full scale-150 animate-pulse opacity-0 group-hover:opacity-100 transition-opacity" />
          <button
            onClick={() => {
              if (window.navigator.vibrate) window.navigator.vibrate([20, 10, 20]);
              setShowLogChoice(true);
            }}
            className="size-16 bg-primary text-on-primary rounded-[1.75rem] flex items-center justify-center shadow-[0_15px_35px_rgba(255,175,215,0.4)] active:scale-90 transition-transform outline outline-8 outline-background relative z-10"
          >
            <span className="material-symbols-outlined text-4xl font-black">add</span>
          </button>
          <span className="mt-2 text-[10px] font-black text-primary uppercase tracking-[0.2em] relative z-10">Log</span>
        </div>

        <NavItem item={navItems[1]} active={pathname === '/history'} />
      </nav>

      {/* Log Choice Selection Menu*/}
      {showLogChoice && (
        <div className="fixed inset-0 z-[200] flex items-end justify-center">
          <div 
            className="absolute inset-0 bg-background/80 backdrop-blur-md transition-opacity"
            onClick={() => setShowLogChoice(false)}
          />
          <div className="relative w-full max-w-md bg-surface-container rounded-t-[3rem] border-t border-white/10 p-10 space-y-8 animate-in slide-in-from-bottom duration-500 shadow-ambient">
            <div className="w-12 h-1.5 bg-on-surface/10 rounded-full mx-auto" />
            
            <div className="space-y-2">
              <h3 className="text-3xl font-black text-on-surface tracking-tight font-heading uppercase italic">
                Log <span className="text-primary tracking-normal not-italic">Meal</span>
              </h3>
              <p className="text-[10px] text-on-surface-variant font-bold uppercase tracking-[0.3em]">Select Entry Method</p>
            </div>
            
            <div className="grid grid-cols-1 gap-4 pb-6">
              <button 
                onClick={() => {
                  setShowLogChoice(false);
                  router.push('/detect');
                }}
                className="w-full bg-primary text-on-primary font-black py-5 rounded-2xl flex items-center justify-between px-8 active:scale-95 transition-transform text-sm uppercase tracking-widest shadow-[0_10px_30px_rgba(255,175,215,0.3)]"
              >
                <div className="flex items-center gap-4">
                  <span className="material-symbols-outlined font-bold text-2xl">auto_awesome</span>
                  <span className="font-heading uppercase italic">AI Smart Track</span>
                </div>
                <span className="material-symbols-outlined font-bold">arrow_forward</span>
              </button>
              
              <button 
                onClick={() => {
                  setShowLogChoice(false);
                  router.push('/dashboard?manual=true');
                }}
                className="w-full bg-surface-container-highest text-on-surface font-black py-5 rounded-2xl flex items-center justify-between px-8 active:scale-95 transition-transform text-sm uppercase tracking-widest ghost-border"
              >
                <div className="flex items-center gap-4">
                  <span className="material-symbols-outlined font-bold text-2xl">edit_note</span>
                  <span className="font-heading uppercase italic">Manual Entry</span>
                </div>
                <span className="material-symbols-outlined font-bold text-slate-500">arrow_forward</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
