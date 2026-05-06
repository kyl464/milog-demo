'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Script from 'next/script';
import { useAuth } from '@/contexts/AuthContext';
import { authApi } from '@/lib/api';

declare global {
  interface Window {
    google: any;
  }
}

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const { login, updateUser } = useAuth();
  const router = useRouter();

  const googleClientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || '';

  useEffect(() => {
    console.log('Google Client ID:', googleClientId ? 'Configured ✅' : 'Missing ❌');
  }, [googleClientId]);

  const handleGoogleResponse = async (response: any) => {
    console.log('Google Response received, authenticating with backend...');
    setIsGoogleLoading(true);
    setError('');
    try {
      const res = await authApi.googleLogin(response.credential);
      if (res.data && res.data.token) {
        console.log('Login successful, saving session...');
        localStorage.setItem('mealnote_token', res.data.token);
        localStorage.setItem('mealnote_user', JSON.stringify(res.data.user));
        
        // Update context and wait
        await updateUser(res.data.user);
        
        console.log('Redirecting to dashboard...');
        router.replace('/dashboard');
      } else {
        throw new Error('Invalid response from server');
      }
    } catch (err: any) {
      console.error('Google Auth Error:', err);
      setError(err.response?.data?.message || err.message || 'Google authentication failed');
    } finally {
      setIsGoogleLoading(false);
    }
  };

  const initGoogle = () => {
    if (typeof window !== 'undefined' && window.google && googleClientId) {
      console.log('Initializing Google Identity...');
      try {
        window.google.accounts.id.initialize({
          client_id: googleClientId,
          callback: handleGoogleResponse,
          auto_select: false,
          cancel_on_tap_outside: false,
        });

        window.google.accounts.id.renderButton(
          document.getElementById('google-button-container'),
          { 
            theme: 'outline', 
            size: 'large', 
            width: 384,
            text: 'continue_with',
            shape: 'pill',
          }
        );
      } catch (err) {
        console.warn('Google initialization failed (likely already initialized):', err);
      }
    } else if (typeof window !== 'undefined' && !window.google && googleClientId) {
      setTimeout(initGoogle, 1000);
    }
  };

  useEffect(() => {
    initGoogle();
  }, [googleClientId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);
    try {
      await login(email, password);
      router.push('/');
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Invalid email or password';
      if (errorMessage.includes('Email not verified')) {
        router.push(`/verify-email?email=${encodeURIComponent(email)}`);
        return;
      }
      setError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col md:flex-row items-stretch justify-center relative overflow-hidden font-body">
      {/* Ambient background glows (Mobile) */}
      <div className="md:hidden absolute top-[-10%] left-[-10%] size-96 bg-primary/10 blur-[120px] rounded-full pointer-events-none" />
      <div className="md:hidden absolute bottom-[-10%] right-[-10%] size-96 bg-secondary/10 blur-[120px] rounded-full pointer-events-none" />

      {/* Left Panel: Branding & Info (Desktop) */}
      <div className="hidden md:flex flex-1 flex-col justify-between p-20 bg-surface-container-low/30 relative overflow-hidden">
        <div className="absolute top-[-20%] left-[-10%] size-[600px] bg-primary/5 blur-[150px] rounded-full pointer-events-none" />
        <div className="absolute bottom-[-20%] right-[-10%] size-[600px] bg-secondary/5 blur-[150px] rounded-full pointer-events-none" />
        
        <div className="relative z-10">
          <Link href="/" className="flex items-center gap-4 group">
            <div className="size-16 bg-surface-container-low rounded-[1.5rem] flex items-center justify-center ghost-border shadow-ambient active:scale-95 transition-all overflow-hidden">
              <img src="/logo.png" alt="Milog Logo" className="size-10 object-contain" />
            </div>
            <h1 className="text-4xl font-black text-on-surface font-heading italic tracking-tighter">
              Mi<span className="text-primary not-italic">log</span>
            </h1>
          </Link>
        </div>

        <div className="relative z-10 max-w-md space-y-8">
          <h2 className="text-6xl font-black text-on-surface font-heading italic tracking-tighter leading-none">
            Welcome <span className="text-primary not-italic">Back.</span>
          </h2>
          <p className="text-lg text-on-surface/50 italic leading-relaxed font-medium">
            Access your nutritional history and AI insights. Sign in to sync your data and continue your wellness journey.
          </p>
          
          <div className="h-0.5 w-12 bg-primary/30 rounded-full" />
        </div>

        <footer className="relative z-10 opacity-20">
          <p className="text-[10px] font-black uppercase tracking-[0.5em]">MiLog Systems • v1.0.4</p>
        </footer>
      </div>

      {/* Right Panel: Login Form */}
      <div className="flex-1 flex flex-col items-center justify-center p-8 md:p-20 relative z-10 bg-background">
        <div className="w-full max-w-sm space-y-12">
          {/* Mobile Header */}
          <div className="md:hidden text-center space-y-4">
            <div className="space-y-1">
              <h1 className="text-5xl font-black mb-3 text-on-surface font-heading italic tracking-tighter">LOGIN</h1>
              <p className="text-[10px] text-on-surface-variant font-bold uppercase tracking-[0.4em] opacity-40 italic">MiLog • v1</p>
            </div>
          </div>

          <div className="hidden md:block space-y-2">
            <h3 className="text-3xl font-black text-on-surface font-heading italic tracking-tight">Sign In</h3>
            <p className="text-xs text-on-surface/40 font-bold uppercase tracking-widest italic leading-none">Enter your details below</p>
          </div>

          <div className="bg-surface-container-low md:bg-transparent p-8 md:p-0 rounded-[3rem] md:rounded-none ghost-border md:border-none shadow-ambient md:shadow-none space-y-8">
            {error && (
              <div className="p-4 bg-error/5 rounded-2xl ghost-border border-error/20 text-error text-[10px] font-black uppercase tracking-widest text-center animate-shake">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-2 group">
                <label className="text-[10px] font-black tracking-[0.3em] uppercase text-on-surface-variant italic ml-4 group-focus-within:text-primary transition-colors">Email</label>
                <input 
                  type="email" 
                  value={email} 
                  onChange={(e) => setEmail(e.target.value)} 
                  required 
                  className="w-full px-6 py-5 bg-surface-container-highest rounded-2xl text-on-surface font-heading italic tracking-tight ghost-border focus:bg-surface-bright transition-all outline-none" 
                  placeholder="email@milog.ai" 
                />
              </div>
              <div className="space-y-2 group">
                <label className="text-[10px] font-black tracking-[0.3em] uppercase text-on-surface-variant italic ml-4 group-focus-within:text-primary transition-colors">Password</label>
                <input 
                  type="password" 
                  value={password} 
                  onChange={(e) => setPassword(e.target.value)} 
                  required 
                  className="w-full px-6 py-5 bg-surface-container-highest rounded-2xl text-on-surface font-heading italic tracking-tight ghost-border focus:bg-surface-bright transition-all outline-none" 
                  placeholder="••••••••" 
                />
                <div className="flex justify-end mt-2 mr-2">
                  <Link href="/reset-password" title="Forgot Password" id="forgot-password-link" className="text-[10px] font-black text-on-surface-variant/40 uppercase tracking-[0.2em] hover:text-primary transition-colors italic">
                    Forgot Password?
                  </Link>
                </div>
              </div>

              <button 
                type="submit" 
                disabled={isLoading} 
                className="w-full py-6 bg-primary text-on-primary rounded-[2rem] text-sm font-black font-heading italic uppercase tracking-[0.3em] shadow-ambient hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-50 mt-4 flex items-center justify-center gap-3"
              >
                {isLoading ? (
                  <div className="size-5 border-2 border-on-primary border-t-transparent rounded-full animate-spin" />
                ) : (
                  'Sign In'
                )}
              </button>
            </form>

            <div className="relative py-2 flex items-center gap-4">
              <div className="h-px flex-grow bg-on-surface-variant/10" />
              <span className="text-[10px] font-black text-on-surface-variant/20 uppercase tracking-widest italic">OR</span>
              <div className="h-px flex-grow bg-on-surface-variant/10" />
            </div>

            <div className="relative group">
              <button 
                type="button"
                className="w-full py-4.5 bg-surface-container-highest/50 text-on-surface rounded-[2rem] text-[11px] font-black font-heading italic uppercase tracking-[0.4em] ghost-border hover:bg-surface-container-highest transition-all flex items-center justify-center gap-4 group"
              >
                {isGoogleLoading ? (
                  <div className="size-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    <div className="shrink-0 flex items-center justify-center">
                      <svg className="size-5 transition-transform group-hover:scale-110" viewBox="0 0 24 24">
                        <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                        <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                        <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"/>
                        <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                      </svg>
                    </div>
                    <span className="mt-0.5">Continue with Google</span>
                  </>
                )}
              </button>

              {/* The Ghost Google Button (Invisible but clickable) */}
              <div 
                id="google-button-container" 
                className="absolute inset-0 z-20 opacity-0 cursor-pointer overflow-hidden [&_iframe]:!w-[1000%] [&_iframe]:!h-[1000%] [&_iframe]:!-ml-[450%] [&_iframe]:!-mt-[450%]" 
              />
            </div>

            {!googleClientId && (
              <p className="text-[8px] text-center text-error/40 font-black uppercase tracking-widest">
                Google Client ID Not Configured
              </p>
            )}

            <p className="text-center">
              <Link href="/register" className="text-[10px] font-black text-on-surface-variant/40 uppercase tracking-[0.2em] hover:text-primary transition-colors">
                New User? <span className="text-primary underline underline-offset-4  italic">Register</span>
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
