'use client';

import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

export default function HomePage() {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const [isMobile, setIsMobile] = useState(false);
  const [currentUrl, setCurrentUrl] = useState('');

  useEffect(() => {
    // Check for mobile device
    const checkMobile = () => {
      const mobile = window.matchMedia('(max-width: 768px)').matches;
      setIsMobile(mobile);
      
      // If mobile, redirect immediately to dashboard
      if (mobile && !isLoading) {
        router.replace('/dashboard');
      }
    };

    checkMobile();
    setCurrentUrl(window.location.origin);
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, [isLoading, router]);

  if (isLoading || (isMobile && !isLoading)) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="size-16 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  const plans = [
    { id: 'monthly', label: '1 Month', price: '49K', desc: 'Perfect for starters' },
    { id: 'semi', label: '6 Months', price: '249K', desc: 'Most popular choice', popular: true, savings: 'Save 15%' },
    { id: 'annual', label: '12 Months', price: '449K', desc: 'Best long-term value', savings: 'Save 24%' },
  ];

  // Desktop View: Modern Landing Page
  return (
    <div className="min-h-screen bg-background flex flex-col items-center p-8 relative overflow-hidden font-body">
      {/* Navbar */}
      <nav className="w-full max-w-7xl flex justify-between items-center py-6 relative z-20">
        <div className="flex items-center gap-3">
          <div className="size-10 bg-surface-container-low rounded-xl flex items-center justify-center ghost-border">
            <img src="/logo.png" alt="Milog Logo" className="size-7 object-contain" />
          </div>
          <h1 className="text-primary font-black text-2xl tracking-tighter leading-none font-heading">MiLog</h1>
        </div>
        
        <div className="flex items-center gap-8">
          <a href="#features" className="text-on-surface/60 hover:text-primary font-bold uppercase tracking-widest text-[10px] transition-colors">
            Features
          </a>
          <a href="#pricing" className="text-on-surface/60 hover:text-primary font-bold uppercase tracking-widest text-[10px] transition-colors">
            Pricing
          </a>
          <Link href="/dashboard" className="px-6 py-2.5 bg-primary/10 text-primary rounded-full text-[10px] font-black uppercase tracking-widest ghost-border hover:bg-primary hover:text-on-primary transition-all">
            Launch App
          </Link>
        </div>
      </nav>

      {/* Hero Section */}
      <main className="max-w-5xl w-full flex flex-col items-center text-center relative z-10 pt-20 pb-32">
        {/* Dynamic background glows */}
        <div className="absolute top-[-10%] left-[-10%] size-[800px] bg-primary/10 blur-[150px] rounded-full animate-pulse pointer-events-none" />
        <div className="absolute bottom-[-10%] right-[-10%] size-[800px] bg-secondary/10 blur-[150px] rounded-full animate-pulse pointer-events-none" style={{ animationDelay: '2s' }} />

        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-8 duration-1000">
          <div className="flex justify-center mb-4">
            <div className="size-20 bg-surface-container-low rounded-3xl flex items-center justify-center ghost-border shadow-ambient p-4">
              <img src="/logo.png" alt="Milog Logo" className="w-full h-full object-contain" />
            </div>
          </div>
          
          <div className="space-y-4">
            <h1 className="text-8xl md:text-9xl font-black text-on-surface font-heading tracking-tighter leading-[0.9]">
              Eat <span className="text-primary">Smarter.</span>
            </h1>
            <p className="text-lg md:text-xl text-on-surface/60 max-w-xl mx-auto font-medium leading-relaxed">
              Track your nutrition instantly with AI. Just snap a photo of your meal and let MiLog handle the rest.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-6 justify-center pt-8">
            <Link href="/dashboard" className="px-12 py-6 bg-primary text-on-primary rounded-[2.5rem] text-sm font-black uppercase tracking-widest shadow-ambient hover:scale-105 active:scale-95 transition-all flex items-center justify-center gap-3">
               <span className="material-symbols-outlined font-bold text-2xl">rocket_launch</span>
               Start Tracking Now
            </Link>
          </div>
        </div>

        {/* Features Grid */}
        <div id="features" className="grid grid-cols-1 md:grid-cols-3 gap-8 w-full max-w-4xl pt-40">
          {[
            { icon: 'photo_camera', label: 'AI Scanner', desc: 'Snap a photo to instantly detect calories and macros.' },
            { icon: 'insights', label: 'Smart Insights', desc: 'Get personalized feedback to reach your health goals.' },
            { icon: 'auto_graph', label: 'Easy Progress', desc: 'Beautiful charts to visualize your nutrition journey.' }
          ].map((f, i) => (
            <div key={f.label} className="bg-surface-container-low/50 backdrop-blur-xl p-8 rounded-[2.5rem] ghost-border flex flex-col items-center text-center gap-4 group hover:bg-surface-container-low transition-all duration-500">
               <div className="size-16 rounded-2xl bg-surface-container-high flex items-center justify-center mb-2 shadow-inner group-hover:scale-110 transition-transform">
                <span className="material-symbols-outlined text-primary text-3xl">{f.icon}</span>
               </div>
               <span className="text-sm font-black text-on-surface uppercase tracking-widest">{f.label}</span>
               <p className="text-xs text-on-surface/50 font-medium leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>

        {/* Pricing Section */}
        <div id="pricing" className="w-full pt-40 space-y-16">
          <div className="space-y-4">
            <h2 className="text-5xl font-black text-on-surface font-heading tracking-tight">Simple Pricing</h2>
            <p className="text-on-surface/40 font-bold uppercase tracking-[0.3em] text-xs">Choose the plan that fits your lifestyle</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 w-full max-w-5xl mx-auto">
            {plans.map((plan) => (
              <div key={plan.id} className={`relative p-10 rounded-[3rem] ghost-border flex flex-col items-center gap-6 transition-all duration-500 hover:scale-[1.02] ${plan.popular ? 'bg-surface-container-high scale-105 z-10 shadow-ambient border-primary/30' : 'bg-surface-container-low/30'}`}>
                {plan.popular && (
                  <span className="absolute -top-4 bg-primary text-on-primary text-[10px] font-black uppercase tracking-widest px-4 py-1.5 rounded-full shadow-lg">
                    Most Popular
                  </span>
                )}
                
                <div className="text-center space-y-1">
                  <h3 className="text-xl font-black text-on-surface uppercase tracking-widest">{plan.label}</h3>
                  <p className="text-xs text-on-surface/40 font-medium">{plan.desc}</p>
                </div>

                <div className="flex items-baseline gap-1">
                  <span className="text-xs font-black text-on-surface/30">IDR</span>
                  <span className="text-6xl font-black text-primary font-heading tracking-tighter">{plan.price}</span>
                </div>

                <div className="w-full space-y-4 pt-4 border-t border-white/5">
                   {['Unlimited AI Scans', 'Deep Nutrition Insights', 'Priority Support', plan.savings || 'Full History'].map(feat => (
                     <div key={feat} className="flex items-center gap-3 text-xs font-bold text-on-surface/60">
                        <span className="material-symbols-outlined text-primary text-lg">check_circle</span>
                        {feat}
                     </div>
                   ))}
                </div>

                <Link href="/dashboard" className={`w-full py-5 rounded-2xl font-black uppercase tracking-widest text-xs transition-all ${plan.popular ? 'bg-primary text-on-primary shadow-lg shadow-primary/20' : 'bg-surface-container-high text-on-surface-variant hover:bg-primary hover:text-on-primary'}`}>
                  Get Started
                </Link>
              </div>
            ))}
          </div>
        </div>
      </main>

      <footer className="w-full text-center py-20 opacity-20 border-t border-white/5 mt-20">
        <div className="flex justify-center gap-6 mb-8">
           <span className="text-[10px] font-black uppercase tracking-widest">Privacy</span>
           <span className="text-[10px] font-black uppercase tracking-widest">Terms</span>
           <span className="text-[10px] font-black uppercase tracking-widest">Support</span>
        </div>
        <p className="text-[10px] font-black uppercase tracking-[0.5em]">MiLog © 2026 • AI-Powered Health</p>
      </footer>
    </div>
  );
}
