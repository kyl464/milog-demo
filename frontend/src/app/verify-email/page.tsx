'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { authApi } from '@/lib/api';
import { SuccessModal } from '@/components/modals/SuccessModal';
import { ErrorModal } from '@/components/modals/ErrorModal';

export default function VerifyEmailPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const email = searchParams.get('email') || '';
  
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [error, setError] = useState('');
  const [showSuccess, setShowSuccess] = useState(false);
  const [showError, setShowError] = useState(false);
  const [cooldown, setCooldown] = useState(60);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  // Countdown timer for resend cooldown
  useEffect(() => {
    if (cooldown > 0) {
      const timer = setTimeout(() => setCooldown(c => c - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [cooldown]);

  // Focus first input on mount
  useEffect(() => {
    inputRefs.current[0]?.focus();
  }, []);

  const handleChange = (index: number, value: string) => {
    if (!/^\d*$/.test(value)) return; // Only allow digits

    const newOtp = [...otp];
    newOtp[index] = value.slice(-1); // Only keep last digit
    setOtp(newOtp);

    // Auto-advance to next input
    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }

    // Auto-submit when all 6 digits are filled
    const fullCode = newOtp.join('');
    if (fullCode.length === 6) {
      handleVerify(fullCode);
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (pasted.length === 6) {
      const newOtp = pasted.split('');
      setOtp(newOtp);
      inputRefs.current[5]?.focus();
      handleVerify(pasted);
    }
  };

  const handleVerify = async (code: string) => {
    if (!email) {
      setError('Email not found. Please register again.');
      setShowError(true);
      return;
    }

    setIsVerifying(true);
    setError('');
    try {
      await authApi.verifyOTP({ email, otp_code: code });
      setShowSuccess(true);
      setTimeout(() => {
        router.push('/setup');
      }, 2000);
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Verification failed';
      setError(errorMessage);
      setShowError(true);
      setOtp(['', '', '', '', '', '']);
      inputRefs.current[0]?.focus();
    } finally {
      setIsVerifying(false);
    }
  };

  const handleResend = async () => {
    if (cooldown > 0 || !email) return;
    setIsResending(true);
    try {
      await authApi.resendVerification(email);
      setCooldown(60);
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to resend code';
      setError(errorMessage);
      setShowError(true);
    } finally {
      setIsResending(false);
    }
  };

  // Mask email for display
  const maskedEmail = email
    ? email.replace(/(.{2})(.*)(@.*)/, (_m, p1, p2, p3) => p1 + '*'.repeat(p2.length) + p3)
    : '';

  return (
    <div className="min-h-screen bg-background text-on-surface flex flex-col font-body">
      <div className="flex-1 flex flex-col items-center justify-center px-8 max-w-md mx-auto w-full space-y-12">

        {/* Header */}
        <header className="space-y-3 text-center">
          <div className="flex items-center justify-center gap-4">
            <div className="h-px flex-1 bg-white/5" />
            <span className="text-[10px] font-black uppercase tracking-[0.3em] text-primary italic">Verification</span>
            <div className="h-px flex-1 bg-white/5" />
          </div>
          <h1 className="text-4xl font-black font-heading italic tracking-tight leading-none">
            Verify your <span className="text-primary not-italic">Email</span>
          </h1>
          <p className="text-[11px] text-on-surface-variant font-bold uppercase tracking-[0.15em]">
            We sent a 6-digit code to <span className="text-primary italic">{maskedEmail}</span>
          </p>
        </header>

        {/* OTP Input */}
        <div className="space-y-8 w-full">
          <div className="flex justify-center gap-3" onPaste={handlePaste}>
            {otp.map((digit, i) => (
              <input
                key={i}
                ref={el => { inputRefs.current[i] = el; }}
                type="text"
                inputMode="numeric"
                maxLength={1}
                value={digit}
                onChange={e => handleChange(i, e.target.value)}
                onKeyDown={e => handleKeyDown(i, e)}
                className={`w-14 h-16 bg-surface-container-highest text-center text-2xl font-black font-heading italic ghost-border rounded-2xl focus:outline-none focus:ring-2 ring-primary/30 transition-all ${
                  digit ? 'text-primary' : 'text-on-surface'
                }`}
              />
            ))}
          </div>

          {/* Verify Button */}
          <button
            onClick={() => handleVerify(otp.join(''))}
            disabled={isVerifying || otp.join('').length < 6}
            className="w-full bg-primary text-on-primary font-black py-5 rounded-2xl active:scale-95 transition-all uppercase tracking-widest italic font-heading disabled:opacity-30 disabled:grayscale flex items-center justify-center gap-3"
          >
            {isVerifying ? (
              <div className="size-5 border-2 border-on-primary border-t-transparent rounded-full animate-spin" />
            ) : (
              <>
                <span className="material-symbols-outlined text-lg">verified</span>
                Verify Email
              </>
            )}
          </button>

          {/* Resend */}
          <div className="text-center space-y-2">
            <p className="text-[10px] font-bold text-on-surface-variant/40 uppercase tracking-[0.2em]">
              Didn&apos;t receive the code?
            </p>
            <button
              onClick={handleResend}
              disabled={cooldown > 0 || isResending}
              className="text-[10px] font-black text-primary uppercase tracking-[0.2em] hover:underline transition-all disabled:text-on-surface-variant/30 disabled:no-underline italic"
            >
              {isResending
                ? 'Sending...'
                : cooldown > 0
                ? `Resend in ${cooldown}s`
                : 'Resend Code'}
            </button>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="py-8 text-center">
        <p className="text-[8px] font-bold text-on-surface-variant/40 uppercase tracking-[0.5em]">
          Secure Email Verification
        </p>
      </footer>

      <SuccessModal
        isOpen={showSuccess}
        message="Email Verified"
        subMessage="Redirecting to profile setup..."
      />
      <ErrorModal
        isOpen={showError}
        message={error}
        onClose={() => setShowError(false)}
      />
    </div>
  );
}
