'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { MobileLayout } from '@/components/mobile/MobileLayout';
import { paymentApi } from '@/lib/api';
import { ErrorModal } from '@/components/modals/ErrorModal';

type PlanId = 'monthly' | 'semi' | 'annual';

const plans = {
  monthly: { label: '1 Month', price: 49000, priceDisplay: '49K' },
  semi: { label: '6 Months', price: 249000, priceDisplay: '249K' },
  annual: { label: '12 Months', price: 449000, priceDisplay: '449K' },
};

const paymentMethods = [
  { id: 'SP', name: 'QRIS', desc: 'Scan to Pay', icon: 'qr_code_2' },
  { id: 'VC', name: 'Credit Card', desc: 'Visa / Master / JCB', icon: 'credit_card' },
  { id: 'BC', name: 'BCA', desc: 'Virtual Account', icon: 'account_balance' },
  { id: 'M2', name: 'Mandiri', desc: 'Virtual Account', icon: 'account_balance' },
  { id: 'BR', name: 'BRI', desc: 'Virtual Account', icon: 'account_balance' },
];

function CheckoutContent() {
  const { user, token } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  
  const planId = (searchParams.get('plan') as PlanId) || 'semi';
  const plan = plans[planId];

  const initialName = user ? `${user.first_name} ${user.last_name}`.trim() : '';
  const [fullName, setFullName] = useState(initialName);
  const [phoneNumber, setPhoneNumber] = useState(user?.phone_number || '');
  const [selectedMethod, setSelectedMethod] = useState('SP');
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [isErrorOpen, setIsErrorOpen] = useState(false);

  useEffect(() => {
    if (user && !fullName) {
      setFullName(`${user.first_name} ${user.last_name}`.trim());
    }
  }, [user, fullName]);

  const handlePay = async () => {
    if (!token) return;
    if (!fullName || !phoneNumber) {
      setErrorMessage('Please fill in all details');
      setIsErrorOpen(true);
      return;
    }

    setIsProcessing(true);
    try {
      const res = await paymentApi.createOrder(token, planId, selectedMethod);
      if (res.data?.payment_url) {
        window.location.href = res.data.payment_url;
      } else {
        throw new Error('Failed to get payment URL');
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Payment initiation failed');
      setIsErrorOpen(true);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="space-y-6 pb-32">
      {/* Header */}
      <section className="flex items-center gap-4">
        <button onClick={() => router.back()} className="size-10 bg-surface-container-low rounded-xl flex items-center justify-center active:scale-95 transition-transform">
          <span className="material-symbols-outlined text-on-surface-variant">arrow_back</span>
        </button>
        <h1 className="text-2xl font-black font-heading italic text-on-surface">Checkout</h1>
      </section>

      {/* Plan Summary Card */}
      <section className="bg-primary/5 border border-primary/10 rounded-[2rem] p-6 flex items-center justify-between">
        <div>
          <p className="text-[10px] font-black text-primary uppercase tracking-[0.2em] mb-1">Selected Plan</p>
          <h2 className="text-xl font-black text-on-surface">{plan.label} Premium</h2>
        </div>
        <div className="text-right">
          <p className="text-2xl font-black text-primary font-heading italic">{plan.priceDisplay}</p>
          <p className="text-[10px] font-bold text-on-surface-variant/40 uppercase">IDR</p>
        </div>
      </section>

      {/* Customer Info */}
      <section className="space-y-3">
        <h3 className="text-[10px] font-black tracking-[0.3em] uppercase text-on-surface-variant/40 italic px-1">Customer Info</h3>
        <div className="space-y-2">
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest ml-1">Full Name</label>
            <input 
              type="text" 
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g. John Doe"
              className="w-full bg-surface-container-low border-2 border-white/5 rounded-2xl p-3.5 text-sm font-bold focus:border-primary transition-colors outline-none"
            />
          </div>
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest ml-1">Phone Number</label>
            <input 
              type="tel" 
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
              placeholder="e.g. 08123456789"
              className="w-full bg-surface-container-low border-2 border-white/5 rounded-2xl p-3.5 text-sm font-bold focus:border-primary transition-colors outline-none"
            />
          </div>
        </div>
      </section>

      {/* Payment Methods */}
      <section className="space-y-3">
        <h3 className="text-[10px] font-black tracking-[0.3em] uppercase text-on-surface-variant/40 italic px-1">Select Payment Method</h3>
        <div className="grid grid-cols-1 gap-2.5">
          {paymentMethods.map((method) => (
            <button
              key={method.id}
              onClick={() => setSelectedMethod(method.id)}
              className={`flex items-center gap-3.5 p-3.5 rounded-2xl border-2 transition-all ${
                selectedMethod === method.id
                  ? 'border-primary bg-primary/5'
                  : 'border-white/5 bg-surface-container-low hover:border-white/10'
              }`}
            >
              <div className={`size-9 rounded-xl flex items-center justify-center transition-colors ${
                selectedMethod === method.id ? 'bg-primary text-on-primary' : 'bg-white/5 text-on-surface-variant'
              }`}>
                <span className="material-symbols-outlined text-lg">{method.icon}</span>
              </div>
              <div className="text-left flex-grow">
                <p className="text-sm font-black text-on-surface">{method.name}</p>
                <p className="text-[9px] font-bold text-on-surface-variant/60 uppercase tracking-wider">{method.desc}</p>
              </div>
              {selectedMethod === method.id && (
                <span className="material-symbols-outlined text-primary text-lg">check_circle</span>
              )}
            </button>
          ))}
        </div>
      </section>

      {/* Action */}
      <section className="pt-4">
        <button
          onClick={handlePay}
          disabled={isProcessing}
          className="w-full bg-gradient-to-r from-primary via-secondary to-primary bg-[length:200%] animate-[shimmer_3s_linear_infinite] text-on-primary font-black py-6 rounded-[2rem] shadow-[0_15px_40px_rgba(255,175,215,0.4)] active:scale-[0.98] transition-all text-sm tracking-[0.3em] uppercase flex items-center justify-center gap-3 disabled:opacity-50"
        >
          {isProcessing ? (
            <div className="size-6 border-4 border-on-primary border-t-transparent rounded-full animate-spin" />
          ) : (
            <>
              <span className="material-symbols-outlined font-black text-xl fill-[1]">account_balance_wallet</span>
              Proceed to Payment
            </>
          )}
        </button>
      </section>

      <ErrorModal 
        isOpen={isErrorOpen}
        onClose={() => setIsErrorOpen(false)}
        message="Checkout Error"
        subMessage={errorMessage}
      />

      <style jsx>{`
        @keyframes shimmer {
          0% { background-position: 200% center; }
          100% { background-position: -200% center; }
        }
      `}</style>
    </div>
  );
}

export default function PremiumCheckoutPage() {
  return (
    <MobileLayout>
      <Suspense fallback={<div className="min-h-screen flex items-center justify-center"><div className="size-12 border-4 border-primary border-t-transparent rounded-full animate-spin" /></div>}>
        <CheckoutContent />
      </Suspense>
    </MobileLayout>
  );
}
