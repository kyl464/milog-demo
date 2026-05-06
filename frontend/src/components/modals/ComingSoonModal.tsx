'use client';

interface ComingSoonModalProps {
  isOpen: boolean;
  onClose: () => void;
  featureName: string;
}

export function ComingSoonModal({ isOpen, onClose, featureName }: ComingSoonModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[500] flex items-center justify-center p-6">
      <div 
        className="absolute inset-0 bg-background/80 backdrop-blur-xl animate-in fade-in duration-300"
        onClick={onClose}
      />
      <div className="relative w-full max-w-sm bg-surface-container-low rounded-[3rem] border border-white/5 p-10 flex flex-col items-center text-center space-y-6 shadow-[0_20px_50px_rgba(0,0,0,0.5)] animate-in zoom-in-95 duration-300">
        <div className="size-20 bg-primary/10 rounded-[2rem] flex items-center justify-center relative overflow-hidden group">
          <div className="absolute inset-0 bg-primary/20 blur-2xl group-hover:animate-pulse transition-all" />
          <span className="material-symbols-outlined text-primary text-4xl font-black relative z-10">construction</span>
        </div>
        
        <div className="space-y-2">
          <h3 className="text-3xl font-black text-on-surface font-heading italic tracking-tighter uppercase italic">
            COMING SOON
          </h3>
          <p className="text-[10px] font-black text-primary uppercase tracking-[0.4em] opacity-80">
            {featureName} will be available soon
          </p>
        </div>

        <p className="text-sm font-medium text-on-surface-variant/60 leading-relaxed px-2">
          We're still working on this feature to give you the best experience. Stay tuned for updates!
        </p>

        <button 
          onClick={onClose}
          className="w-full bg-surface-container-high text-on-surface font-black py-5 rounded-[2rem] border border-white/5 active:scale-95 transition-all text-[10px] tracking-[0.3em] uppercase"
        >
          Got it
        </button>
      </div>
    </div>
  );
}
