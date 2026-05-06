'use client';

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';

const QRCodeCanvas = dynamic(
  () => import('qrcode.react').then((mod) => mod.QRCodeCanvas),
  { ssr: false }
);

export function DesktopBlocker() {
  const [isMounted, setIsMounted] = useState(false);
  const [currentUrl, setCurrentUrl] = useState('');

  useEffect(() => {
    setIsMounted(true);
    setCurrentUrl(window.location.origin);
  }, []);

  if (!isMounted) return null;

  return (
    <div className="fixed inset-0 z-[1000] bg-background overflow-hidden flex items-center justify-center">
      <div className="relative w-full h-full flex flex-col items-center justify-center p-6 text-center">
      {/* Background Decorative Elements */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-primary/20 rounded-full blur-[120px] animate-glow" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-secondary/20 rounded-full blur-[120px] animate-glow" />
      
      <div className="relative z-10 max-w-lg w-full space-y-4 md:space-y-6 animate-in fade-in zoom-in duration-700">
        <div className="relative inline-block">
          <div className="size-16 md:size-20 bg-surface-container-high rounded-full flex items-center justify-center shadow-ambient ghost-border animate-float overflow-hidden p-3 md:p-4">
            <img src="/logo.png" alt="Milog Logo" className="w-full h-full object-contain" />
          </div>
        </div>

        <div className="space-y-2 md:space-y-3 px-4">
          <h1 className="text-2xl md:text-4xl font-black font-heading tracking-tight text-on-surface leading-tight">
            Use Your <br />
            <span className="text-primary">Phone</span>
          </h1>
          <p className="text-on-surface-variant font-body leading-relaxed text-xs md:text-sm max-w-sm mx-auto opacity-60">
            MiLog works best on your smartphone. Scan the QR code below to start tracking your nutrition on the go!
          </p>
        </div>

        <div className="pt-2 md:pt-4 flex flex-col items-center">
          <div className="p-3 bg-white/5 rounded-3xl shadow-ambient backdrop-blur-xl border border-white/10 mb-4 transition-transform hover:scale-[1.05] group">
            <QRCodeCanvas 
              value={currentUrl} 
              size={160}
              level="H"
              includeMargin={true}
              fgColor="#ffafd7"
              bgColor="transparent"
              imageSettings={{
                src: "/logo.png",
                x: undefined,
                y: undefined,
                height: 32,
                width: 32,
                excavate: true,
              }}
            />
          </div>
          <div className="inline-flex items-center gap-2 px-5 py-3 bg-primary/10 rounded-full text-primary text-[10px] font-black tracking-[0.2em] uppercase ghost-border animate-pulse">
            <span className="material-symbols-outlined text-lg">qr_code_scanner</span>
            Scan The QR Code To Use!
          </div>
        </div>

        <div className="pt-6 md:pt-10 text-[8px] text-on-surface/20 uppercase tracking-[0.3em] font-black">
          Milog v 1.0
        </div>
      </div>

      {/* Grid Pattern Overlay */}
      <div className="absolute inset-0 opacity-[0.03] pointer-events-none" 
        style={{ backgroundImage: 'radial-gradient(var(--color-on-surface) 1px, transparent 0)', backgroundSize: '40px 40px' }} 
      />
    </div>
</div>
  );
  }
