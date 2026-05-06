'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { authApi } from '@/lib/api';
import { PasswordStrength } from '@/components/auth/PasswordStrength';

export default function ResetPasswordPage() {
  const [email, setEmail] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [step, setStep] = useState(1); // 1: Send OTP, 2: Verify OTP, 3: Change Password
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [passwordStrength, setPasswordStrength] = useState(0);
  const [resendTimer, setResendTimer] = useState(0);
  const router = useRouter();

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (resendTimer > 0) {
      interval = setInterval(() => {
        setResendTimer((prev) => prev - 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [resendTimer]);

  const handleSendOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setIsLoading(true);

    try {
      const res = await authApi.forgotPassword(email);
      if (res.success) {
        setSuccess('OTP code sent to your email.');
        setResendTimer(60);
        setStep(2);
      }
    } catch (err: any) {
      if (err.message?.includes('Too many requests')) {
        setError('Too Many Requests, Please try again later.');
      } else {
        setError(err.message || 'Failed to send OTP');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendOTP = async () => {
    if (resendTimer > 0) return;
    setError('');
    setSuccess('');
    setIsLoading(true);

    try {
      const res = await authApi.forgotPassword(email);
      if (res.success) {
        setSuccess('A new OTP code has been sent.');
        setResendTimer(60);
      }
    } catch (err: any) {
      if (err.message?.includes('Too many requests')) {
        setError('Wait protocol active: Please try again later');
      } else {
        setError(err.message || 'Failed to resend OTP');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setIsLoading(true);

    try {
      const res = await authApi.verifyOTP({ email, otp_code: otpCode });
      if (res.success) {
        setSuccess('OTP verified successfully.');
        setStep(3);
      }
    } catch (err: any) {
      setError(err.message || 'Invalid OTP code');
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (passwordStrength < 100) {
      setError('Password must meet all security requirements');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setIsLoading(true);
    try {
      const res = await authApi.resetPassword({ 
        email, 
        otp_code: otpCode, 
        new_password: newPassword 
      });
      if (res.success) {
        setSuccess('Password updated successfully. Redirecting to login...');
        setTimeout(() => {
          router.push('/login');
        }, 2000);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to reset password');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col md:flex-row-reverse items-stretch justify-center relative overflow-hidden font-body">
      {/* Ambient background glows (Mobile) */}
      <div className="md:hidden absolute top-[-10%] right-[-10%] size-96 bg-primary/10 blur-[120px] rounded-full pointer-events-none" />
      <div className="md:hidden absolute bottom-[-10%] left-[-10%] size-96 bg-secondary/10 blur-[120px] rounded-full pointer-events-none" />

      {/* Right Panel: Branding & Info (Desktop) */}
      <div className="hidden md:flex flex-1 flex-col justify-between p-20 bg-surface-container-low/30 relative overflow-hidden">
        <div className="absolute top-[-20%] right-[-10%] size-[600px] bg-primary/5 blur-[150px] rounded-full pointer-events-none" />
        <div className="absolute bottom-[-20%] left-[-10%] size-[600px] bg-secondary/5 blur-[150px] rounded-full pointer-events-none" />
        
        <div className="relative z-10 flex flex-col items-end text-right">
          <Link href="/" className="flex flex-row-reverse items-center gap-4 group">
            <div className="size-16 bg-surface-container-low rounded-[1.5rem] flex items-center justify-center ghost-border shadow-ambient active:scale-95 transition-all overflow-hidden">
              <img src="/logo.png" alt="Milog Logo" className="size-10 object-contain" />
            </div>
            <h1 className="text-4xl font-black text-on-surface font-heading italic tracking-tighter">
              Mi<span className="text-primary not-italic">log</span>
            </h1>
          </Link>
        </div>

        <div className="relative z-10 flex flex-col items-end text-right max-w-md ml-auto space-y-8">
          <h2 className="text-6xl font-black text-on-surface font-heading italic tracking-tighter leading-none">
            {step === 3 ? 'Secure' : 'Reset'} <span className="text-primary not-italic">Access.</span>
          </h2>
          <p className="text-lg text-on-surface/50 italic leading-relaxed font-medium">
            {step === 1 && "Don't worry, it happens. Enter your email and we'll help you get back into your account."}
            {step === 2 && "We've sent a verification code to your inbox. Enter it here to confirm your identity."}
            {step === 3 && "Identity confirmed. Create a strong new password to secure your nutritional archives."}
          </p>
          
          <div className="h-0.5 w-12 bg-primary/30 rounded-full" />
        </div>

        <footer className="relative z-10 opacity-20 text-right">
          <p className="text-[10px] font-black uppercase tracking-[0.5em]">MiLog Systems • v1.0.4</p>
        </footer>
      </div>

      {/* Left Panel: Recovery Form */}
      <div className="flex-1 flex flex-col items-center justify-center p-8 md:p-20 relative z-10 bg-background">
        <div className="w-full max-w-sm space-y-12">
          {/* Mobile Header */}
          <div className="md:hidden text-center space-y-4">
            <div className="space-y-1">
              <h1 className="text-4xl font-black text-on-surface font-heading italic tracking-tighter">RECOVERY</h1>
              <p className="text-[10px] text-on-surface-variant font-bold uppercase tracking-[0.4em] opacity-40 italic">MiLog Security</p>
            </div>
          </div>

          <div className="hidden md:block space-y-2">
            <h3 className="text-3xl font-black text-on-surface font-heading italic tracking-tight">
              {step === 1 && 'Account Recovery'}
              {step === 2 && 'Confirm Identity'}
              {step === 3 && 'Secure Access'}
            </h3>
            <p className="text-xs text-on-surface/40 font-bold uppercase tracking-widest italic leading-none">
              {step === 1 && 'Step 1: Identity Request'}
              {step === 2 && 'Step 2: Code Verification'}
              {step === 3 && 'Step 3: New Credentials'}
            </p>
          </div>

          <div className="bg-surface-container-low md:bg-transparent p-8 md:p-0 rounded-[3rem] md:rounded-none ghost-border md:border-none shadow-ambient md:shadow-none space-y-8">
            {error && (
              <div className="p-4 bg-error/5 rounded-2xl ghost-border border-error/20 text-error text-[10px] font-black uppercase tracking-widest text-center animate-shake">
                {error}
              </div>
            )}
            {success && (
              <div className="p-4 bg-primary/5 rounded-2xl ghost-border border-primary/20 text-primary text-[10px] font-black uppercase tracking-widest text-center">
                {success}
              </div>
            )}

            {step === 1 && (
              <form onSubmit={handleSendOTP} className="space-y-6">
                <div className="space-y-2 group">
                  <label className="text-[10px] font-black tracking-[0.3em] uppercase text-on-surface-variant italic ml-4 group-focus-within:text-primary transition-colors">Email Address</label>
                  <input 
                    type="email" 
                    value={email} 
                    onChange={(e) => setEmail(e.target.value)} 
                    required 
                    className="w-full px-6 py-5 bg-surface-container-highest rounded-2xl text-on-surface font-heading italic tracking-tight ghost-border focus:bg-surface-bright transition-all outline-none" 
                    placeholder="email@milog.ai" 
                  />
                </div>

                <button 
                  type="submit" 
                  disabled={isLoading} 
                  className="w-full py-6 bg-primary text-on-primary rounded-[2rem] text-sm font-black font-heading italic uppercase tracking-[0.3em] shadow-ambient hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-50 mt-4 flex items-center justify-center gap-3"
                >
                  {isLoading ? (
                    <div className="size-5 border-2 border-on-primary border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <>
                      <span>Send Verification Code</span>
                      <span className="material-symbols-outlined text-lg">mail</span>
                    </>
                  )}
                </button>
              </form>
            )}

            {step === 2 && (
              <form onSubmit={handleVerifyOTP} className="space-y-6">
                <div className="space-y-2 group">
                  <label className="text-[10px] font-black tracking-[0.3em] uppercase text-on-surface-variant italic ml-4 group-focus-within:text-primary transition-colors">Verification Code</label>
                  <input 
                    type="text" 
                    value={otpCode} 
                    onChange={(e) => setOtpCode(e.target.value)} 
                    required 
                    className="w-full px-6 py-5 bg-surface-container-highest rounded-2xl text-on-surface font-black tracking-[0.5em] text-center ghost-border focus:bg-surface-bright transition-all outline-none text-2xl" 
                    placeholder="123456" 
                    maxLength={6}
                    autoFocus
                  />
                  <p className="text-[9px] text-on-surface-variant/40 font-bold text-center uppercase tracking-widest italic pt-2">Check your email for the recovery code</p>
                </div>

                <div className="space-y-4">
                  <button 
                    type="submit" 
                    disabled={isLoading} 
                    className="w-full py-6 bg-primary text-on-primary rounded-[2rem] text-sm font-black font-heading italic uppercase tracking-[0.3em] shadow-ambient hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-50 flex items-center justify-center gap-3"
                  >
                    {isLoading ? (
                      <div className="size-5 border-2 border-on-primary border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <>
                        <span>Verify Code</span>
                        <span className="material-symbols-outlined text-lg">verified_user</span>
                      </>
                    )}
                  </button>

                  <button 
                    type="button" 
                    onClick={handleResendOTP}
                    disabled={isLoading || resendTimer > 0}
                    className="w-full py-4 rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] transition-all ghost-border flex items-center justify-center gap-2 disabled:opacity-30"
                  >
                    {resendTimer > 0 ? (
                      <span className="text-on-surface-variant/40 italic">Resend available in {resendTimer}s</span>
                    ) : (
                      <span className="text-primary italic">Request New Code</span>
                    )}
                  </button>
                </div>
                
                <button 
                  type="button" 
                  onClick={() => setStep(1)}
                  className="w-full text-[10px] font-black text-on-surface-variant/40 uppercase tracking-[0.2em] hover:text-primary transition-colors"
                >
                  Entered wrong email?
                </button>
              </form>
            )}

            {step === 3 && (
              <form onSubmit={handleResetPassword} className="space-y-6">
                <div className="space-y-4">
                  <div className="space-y-2 group">
                    <label className="text-[10px] font-black tracking-[0.3em] uppercase text-on-surface-variant italic ml-4 group-focus-within:text-primary transition-colors">New Password</label>
                    <input 
                      type="password" 
                      value={newPassword} 
                      onChange={(e) => setNewPassword(e.target.value)} 
                      required 
                      className="w-full px-6 py-5 bg-surface-container-highest rounded-2xl text-on-surface font-heading italic tracking-tight ghost-border focus:bg-surface-bright transition-all outline-none" 
                      placeholder="••••••••" 
                      autoFocus
                    />
                  </div>
                  
                  <PasswordStrength password={newPassword} onStrengthChange={setPasswordStrength} />

                  <div className="space-y-2 group pt-2">
                    <label className="text-[10px] font-black tracking-[0.3em] uppercase text-on-surface-variant italic ml-4 group-focus-within:text-primary transition-colors">Confirm New Password</label>
                    <input 
                      type="password" 
                      value={confirmPassword} 
                      onChange={(e) => setConfirmPassword(e.target.value)} 
                      required 
                      className="w-full px-6 py-5 bg-surface-container-highest rounded-2xl text-on-surface font-heading italic tracking-tight ghost-border focus:bg-surface-bright transition-all outline-none" 
                      placeholder="••••••••" 
                    />
                  </div>
                </div>

                <button 
                  type="submit" 
                  disabled={isLoading || passwordStrength < 100} 
                  className="w-full py-6 bg-primary text-on-primary rounded-[2rem] text-sm font-black font-heading italic uppercase tracking-[0.3em] shadow-ambient hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-50 mt-4 flex items-center justify-center gap-3"
                >
                  {isLoading ? (
                    <div className="size-5 border-2 border-on-primary border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <>
                      <span>Secure Account</span>
                      <span className="material-symbols-outlined text-lg">security</span>
                    </>
                  )}
                </button>
              </form>
            )}

            <p className="text-center">
              <Link href="/login" className="text-[10px] font-black text-on-surface-variant/40 uppercase tracking-[0.2em] hover:text-primary transition-colors">
                Back to <span className="text-primary underline underline-offset-4 italic">Sign In</span>
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
