'use client';

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { MobileLayout } from '@/components/mobile/MobileLayout';
import { useAuth } from '@/contexts/AuthContext';

export default function PaymentStatusPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { refreshUser } = useAuth();
  const [status, setStatus] = useState<'loading' | 'success' | 'failed' | 'pending'>('loading');

  const resultCode = searchParams.get('resultCode');
  const merchantOrderId = searchParams.get('merchantOrderId');

  useEffect(() => {
    const checkStatus = async () => {
      if (resultCode === '00') {
        setStatus('success');
        // Refresh user data to get the new premium tier
        await refreshUser();
      } else if (resultCode === '01') {
        setStatus('pending');
      } else {
        setStatus('failed');
      }
    };

    checkStatus();
  }, [resultCode, refreshUser]);

  return (
    <MobileLayout>
      <div className="min-h-[80vh] flex flex-col items-center justify-center p-8 text-center space-y-8">
        {status === 'loading' && (
          <div className="size-16 border-4 border-primary border-t-transparent rounded-full animate-spin" />
        )}

        {status === 'success' && (
          <>
            <div className="size-24 bg-tertiary/10 rounded-[2rem] flex items-center justify-center animate-bounce">
              <span className="material-symbols-outlined text-tertiary text-5xl fill-[1]">verified</span>
            </div>
            <div className="space-y-2">
              <h1 className="text-3xl font-black font-heading italic text-on-surface">Payment Successful!</h1>
              <p className="text-sm text-on-surface-variant font-medium">Welcome to MiLog Premium. Your account has been upgraded.</p>
            </div>
            <button 
              onClick={() => router.push('/dashboard')}
              className="w-full bg-primary text-on-primary font-black py-5 rounded-2xl uppercase tracking-widest text-sm shadow-lg shadow-primary/20 active:scale-95 transition-all"
            >
              Go to Dashboard
            </button>
          </>
        )}

        {status === 'pending' && (
          <>
            <div className="size-24 bg-primary/10 rounded-[2rem] flex items-center justify-center">
              <span className="material-symbols-outlined text-primary text-5xl">schedule</span>
            </div>
            <div className="space-y-2">
              <h1 className="text-3xl font-black font-heading italic text-on-surface">Payment Pending</h1>
              <p className="text-sm text-on-surface-variant font-medium">We're waiting for your payment to be confirmed. Please finish the transaction in your payment app.</p>
            </div>
            <button 
              onClick={() => router.push('/dashboard')}
              className="w-full bg-surface-container-high text-on-surface font-black py-5 rounded-2xl uppercase tracking-widest text-sm active:scale-95 transition-all"
            >
              Back to Dashboard
            </button>
          </>
        )}

        {status === 'failed' && (
          <>
            <div className="size-24 bg-error/10 rounded-[2rem] flex items-center justify-center">
              <span className="material-symbols-outlined text-error text-5xl">error</span>
            </div>
            <div className="space-y-2">
              <h1 className="text-3xl font-black font-heading italic text-on-surface">Payment Failed</h1>
              <p className="text-sm text-on-surface-variant font-medium">Something went wrong with your transaction. No charges were made.</p>
            </div>
            <div className="w-full space-y-3">
              <button 
                onClick={() => router.push('/premium')}
                className="w-full bg-primary text-on-primary font-black py-5 rounded-2xl uppercase tracking-widest text-sm active:scale-95 transition-all"
              >
                Try Again
              </button>
              <button 
                onClick={() => router.push('/dashboard')}
                className="w-full bg-transparent text-on-surface-variant font-bold py-4 text-xs uppercase tracking-widest"
              >
                Cancel
              </button>
            </div>
          </>
        )}
      </div>
    </MobileLayout>
  );
}
