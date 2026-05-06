'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { MobileLayout } from '@/components/mobile/MobileLayout';
import { paymentApi } from '@/lib/api';
import { ErrorModal } from '@/components/modals/ErrorModal';

type PlanId = 'monthly' | 'semi' | 'annual';

interface Plan {
  id: PlanId;
  label: string;
  price: number;
  priceDisplay: string;
  perMonth: string;
  savings?: string;
  badge?: string;
}

const plans: Plan[] = [
  {
    id: 'monthly',
    label: '1 Month',
    price: 49000,
    priceDisplay: '49K',
    perMonth: '49K/mo',
  },
  {
    id: 'semi',
    label: '6 Months',
    price: 249000,
    priceDisplay: '249K',
    perMonth: '41K/mo',
    savings: 'Save 15%',
    badge: 'Popular',
  },
  {
    id: 'annual',
    label: '12 Months',
    price: 449000,
    priceDisplay: '449K',
    perMonth: '37K/mo',
    savings: 'Save 24%',
    badge: 'Best Value',
  },
];



const premiumFeatures = [
  { icon: 'auto_awesome', title: 'Unlimited AI Scans', desc: 'Scan every meal with AI, no daily limits' },
  { icon: 'psychology', title: 'AI Meal Insights', desc: 'Get nutritionist-level analysis on every meal' },
  { icon: 'insights', title: 'Daily Dashboard AI', desc: 'Personalized daily nutrition summaries' },
  { icon: 'history', title: 'Full History', desc: 'Unlimited meal history & export data' },
  { icon: 'verified', title: 'Priority Support', desc: 'Get help faster when you need it' },
];

export default function PremiumPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [selectedPlan, setSelectedPlan] = useState<PlanId>('semi');
  const [isProcessing, setIsProcessing] = useState(false);
  const [isErrorModalOpen, setIsErrorModalOpen] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const { token } = useAuth();

  const isPremium = user?.subscription_tier === 'premium';

  const handleSubscribe = () => {
    if (!token) {
      router.push('/login');
      return;
    }
    router.push(`/premium/checkout?plan=${selectedPlan}`);
  };

  return (
    <MobileLayout>
      <div className="min-h-screen pb-32 space-y-6">
        {/* Header */}
        <section className="space-y-1">
          <button 
            onClick={() => router.back()}
            className="flex items-center gap-2 text-on-surface-variant text-sm mb-4 active:scale-95 transition-transform"
          >
            <span className="material-symbols-outlined text-xl">arrow_back</span>
            <span className="font-bold uppercase text-[10px] tracking-widest">Back</span>
          </button>
          
          <div className="flex items-center gap-3">
            <div className="size-12 bg-gradient-to-br from-primary via-secondary to-tertiary rounded-2xl flex items-center justify-center">
              <span className="material-symbols-outlined text-white text-2xl font-black fill-[1]">workspace_premium</span>
            </div>
            <div>
              <h1 className="text-4xl font-black font-heading italic tracking-tighter text-on-surface">
                Premium
              </h1>
              <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-[0.3em]">
                Unlock full potential
              </p>
            </div>
          </div>
        </section>

        {/* Already Premium Badge */}
        {isPremium && (
          <div className="bg-tertiary/10 border border-tertiary/20 rounded-3xl p-6 flex items-center gap-4">
            <span className="material-symbols-outlined text-tertiary text-3xl fill-[1]">verified</span>
            <div>
              <p className="text-tertiary font-black text-sm">You're Premium!</p>
              <p className="text-tertiary/60 text-xs font-bold">All features are unlocked.</p>
            </div>
          </div>
        )}

        {/* Features */}
        <section className="space-y-3">
          <h2 className="text-[10px] font-black tracking-[0.3em] uppercase text-on-surface-variant/40 italic px-1">
            What you get
          </h2>
          <div className="grid grid-cols-1 gap-2">
            {premiumFeatures.map((feat) => (
              <div key={feat.icon} className="flex items-center gap-4 bg-surface-container-low rounded-2xl p-4 ghost-border">
                <div className="size-10 bg-primary/10 rounded-xl flex items-center justify-center flex-shrink-0">
                  <span className="material-symbols-outlined text-primary text-lg">{feat.icon}</span>
                </div>
                <div>
                  <p className="text-[13px] font-black text-on-surface leading-tight">{feat.title}</p>
                  <p className="text-[10px] text-on-surface-variant/60 font-medium leading-tight">{feat.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Free vs Premium Comparison */}
        <section className="space-y-4">
          <h2 className="text-[10px] font-black tracking-[0.3em] uppercase text-on-surface-variant/40 italic px-1">
            Free vs Premium
          </h2>
          <div className="bg-surface-container-low rounded-[2.5rem] ghost-border overflow-hidden">
            <div className="grid grid-cols-3 text-center border-b border-white/5 py-4 px-4">
              <span className="text-[10px] font-black text-on-surface-variant/40 uppercase tracking-widest">Feature</span>
              <span className="text-[10px] font-black text-on-surface-variant/40 uppercase tracking-widest">Free</span>
              <span className="text-[10px] font-black text-primary uppercase tracking-widest">Premium</span>
            </div>
            {[
              ['AI Scans', '1 / day', 'Unlimited'],
              ['Manual Log', 'Unlimited', 'Unlimited'],
              ['AI Insights', '—', '✓'],
              ['Dashboard AI', '—', '✓'],
              ['History', '7 days', 'Unlimited'],
            ].map(([feature, free, premium]) => (
              <div key={feature} className="grid grid-cols-3 text-center py-4 px-4 border-b border-white/[0.03] last:border-0">
                <span className="text-xs font-bold text-on-surface text-left">{feature}</span>
                <span className="text-xs text-on-surface-variant/40 font-bold">{free}</span>
                <span className="text-xs text-primary font-black">{premium}</span>
              </div>
            ))}
          </div>
        </section>

        {/* Pricing Plans */}
        {!isPremium && (
          <section className="space-y-3">
            <h2 className="text-[10px] font-black tracking-[0.3em] uppercase text-on-surface-variant/40 italic px-1">
              Choose your plan
            </h2>
            <div className="space-y-2">
              {plans.map((plan) => (
                <button
                  key={plan.id}
                  onClick={() => setSelectedPlan(plan.id)}
                  className={`w-full text-left p-6 rounded-[2rem] border-2 transition-all duration-300 relative overflow-hidden ${
                    selectedPlan === plan.id
                      ? 'border-primary bg-primary/5 shadow-[0_0_30px_rgba(255,175,215,0.15)]'
                      : 'border-white/5 bg-surface-container-low'
                  }`}
                >
                  {plan.badge && (
                    <div className="absolute top-4 right-4">
                      <span className="text-[9px] font-black text-primary bg-primary/15 px-3 py-1 rounded-full uppercase tracking-widest border border-primary/20">
                        {plan.badge}
                      </span>
                    </div>
                  )}
                  
                  <div className="flex items-center gap-4">
                    <div className={`size-6 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-all ${
                      selectedPlan === plan.id ? 'border-primary bg-primary' : 'border-white/20'
                    }`}>
                      {selectedPlan === plan.id && (
                        <div className="size-2.5 bg-on-primary rounded-full" />
                      )}
                    </div>
                    
                    <div className="flex-grow">
                      <div className="flex items-baseline gap-2">
                        <span className="text-2xl font-black text-on-surface font-heading italic tracking-tighter">
                          {plan.priceDisplay}
                        </span>
                        <span className="text-xs font-bold text-on-surface-variant/40 uppercase">
                          IDR
                        </span>
                      </div>
                      <div className="flex items-center gap-3 mt-0.5">
                        <span className="text-xs font-bold text-on-surface-variant/60">{plan.label}</span>
                        {plan.savings && (
                          <span className="text-[9px] font-black text-tertiary uppercase tracking-widest">
                            {plan.savings}
                          </span>
                        )}
                      </div>
                    </div>
                    
                    <span className="text-xs font-black text-on-surface-variant/30 uppercase tracking-wider">
                      {plan.perMonth}
                    </span>
                  </div>
                </button>
              ))}
            </div>

            {/* Subscribe Button */}
            <div className="pt-2">
              <button
                onClick={handleSubscribe}
                disabled={isProcessing}
                className="w-full bg-gradient-to-r from-primary via-secondary to-primary bg-[length:200%] animate-[shimmer_3s_ease-in-out_infinite] text-on-primary font-black py-6 rounded-[2rem] shadow-[0_15px_40px_rgba(255,175,215,0.4)] active:scale-[0.98] transition-all text-sm tracking-[0.3em] uppercase flex items-center justify-center gap-3 disabled:opacity-50"
              >
                {isProcessing ? (
                  <div className="size-6 border-4 border-on-primary border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    <span className="material-symbols-outlined font-black text-xl fill-[1]">rocket_launch</span>
                    Continue to Checkout
                  </>
                )}
              </button>

              <p className="mt-4 text-center text-[9px] text-on-surface-variant/30 font-bold uppercase tracking-widest">
                Cancel anytime • Instant access • Secure payment
              </p>
            </div>
          </section>
        )}
      </div>

      <style jsx>{`
        @keyframes shimmer {
          0% { background-position: 200% center; }
          100% { background-position: -200% center; }
        }
      `}</style>
      <ErrorModal 
        isOpen={isErrorModalOpen}
        onClose={() => setIsErrorModalOpen(false)}
        message="Payment Error"
        subMessage={errorMessage}
      />
    </MobileLayout>
  );
}

