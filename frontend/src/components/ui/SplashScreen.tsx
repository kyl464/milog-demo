'use client';

import { useEffect, useState } from 'react';

export function SplashScreen({ onComplete }: { onComplete?: () => void }) {
  const [isVisible, setIsVisible] = useState(true);
  const [stage, setStage] = useState(0); // 0: Logo, 1: Text reveal, 2: Tagline, 3: Fade out

  useEffect(() => {
    // Stage 1: Logo Pulse
    const timer1 = setTimeout(() => setStage(1), 800);
    // Stage 2: Tagline
    const timer2 = setTimeout(() => setStage(2), 1600);
    // Stage 3: Fade out start
    const timer3 = setTimeout(() => setStage(3), 2800);
    // Final: Remove from DOM
    const timer4 = setTimeout(() => {
      setIsVisible(false);
      onComplete?.();
    }, 3500);

    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
      clearTimeout(timer3);
      clearTimeout(timer4);
    };
  }, [onComplete]);

  if (!isVisible) return null;

  return (
    <div className={`fixed inset-0 z-[1000] flex flex-col items-center justify-center bg-background transition-opacity duration-700 ${stage === 3 ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}>
      <div className="relative flex flex-col items-center">
        {/* Logo Symbol */}
        <div className={`relative mb-8 transition-all duration-1000 transform ${stage >= 0 ? 'scale-100 opacity-100' : 'scale-50 opacity-0'}`}>
          <div className="size-24 rounded-[2rem] bg-gradient-to-br from-primary via-secondary to-tertiary p-px">
            <div className="w-full h-full rounded-[2rem] bg-background flex items-center justify-center overflow-hidden relative">
                <div className="absolute inset-0 bg-primary/5 animate-pulse" />
                <img src="/logo.png" alt="Milog Logo" className="size-16 object-contain relative z-10" />
            </div>
          </div>
        </div>

        {/* Text Reveal */}
        <div className="text-center space-y-3 relative z-10">
          <h1 className={`text-6xl font-black font-heading italic tracking-tighter text-on-surface transition-all duration-1000 transform ${stage >= 1 ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'}`}>
            Mi<span className="text-primary not-italic">Log</span>
          </h1>
          
          <div className={`flex flex-col items-center gap-1 transition-all duration-1000 transform ${stage >= 2 ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'}`}>
            <div className="h-px w-12 bg-primary/30 mb-2" />
            <p className="text-[10px] font-black uppercase tracking-[0.4em] text-on-surface-variant italic">
              Smart Nutrition <span className="text-primary">Tracking</span>
            </p>
          </div>
        </div>
      </div>
      
      {/* Loading Bar at bottom */}
      <div className="absolute bottom-12 left-1/2 -translate-x-1/2 w-32 h-1 bg-surface-container-highest rounded-full overflow-hidden">
        <div className="h-full bg-primary animate-[loading_3s_ease-in-out_forwards]" />
      </div>

      <style jsx>{`
        @keyframes loading {
          0% { width: 0%; }
          100% { width: 100%; }
        }
      `}</style>
    </div>
  );
}
