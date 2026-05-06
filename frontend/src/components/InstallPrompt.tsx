'use client';

import { useEffect, useState } from 'react';
import { usePwa } from '@/contexts/PwaContext';

// Cookie Helpers
const setCookie = (name: string, value: string, days: number) => {
  const date = new Date();
  date.setTime(date.getTime() + (days * 24 * 60 * 60 * 1000));
  const expires = "; expires=" + date.toUTCString();
  document.cookie = name + "=" + (value || "") + expires + "; path=/; SameSite=Lax";
};

const getCookie = (name: string) => {
  const nameEQ = name + "=";
  const ca = document.cookie.split(';');
  for (let i = 0; i < ca.length; i++) {
    let c = ca[i];
    while (c.charAt(0) === ' ') c = c.substring(1, c.length);
    if (c.indexOf(nameEQ) === 0) return c.substring(nameEQ.length, c.length);
  }
  return null;
};

export function InstallPrompt() {
  const { isInstallable, installApp, isStandalone } = usePwa();
  const [showBanner, setShowBanner] = useState(false);

  useEffect(() => {
    if (isInstallable && !isStandalone && !getCookie('milog_install_dismissed')) {
      // Show banner after a short delay
      const timer = setTimeout(() => setShowBanner(true), 3000);
      return () => clearTimeout(timer);
    }
  }, [isInstallable, isStandalone]);

  const handleInstall = async () => {
    await installApp();
    setShowBanner(false);
  };

  const handleDismiss = () => {
    setShowBanner(false);
    // Set 7-day cooldown cookie
    setCookie('milog_install_dismissed', 'true', 7);
  };

  if (isStandalone || !isInstallable || !showBanner) return null;

  return (
    <div
      style={{
        position: 'fixed',
        bottom: '1rem',
        left: '1rem',
        right: '1rem',
        zIndex: 9999,
        maxWidth: '420px',
        margin: '0 auto',
        padding: '1.25rem 1.5rem',
        background: 'rgba(17, 19, 30, 0.95)',
        backdropFilter: 'blur(20px)',
        border: '1px solid rgba(255, 143, 205, 0.3)',
        borderRadius: '24px',
        boxShadow: '0 20px 50px rgba(0, 0, 0, 0.5)',
        fontFamily: "'Outfit', sans-serif",
        animation: 'installSlideUp 0.6s cubic-bezier(0.16, 1, 0.3, 1)',
      }}
    >
      <style>{`
        @keyframes installSlideUp {
          from { opacity: 0; transform: translateY(40px) scale(0.95); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
      `}</style>

      <button
        onClick={handleDismiss}
        style={{
          position: 'absolute',
          top: '0.75rem',
          right: '1rem',
          background: 'none',
          border: 'none',
          color: 'rgba(255,255,255,0.2)',
          fontSize: '1.5rem',
          cursor: 'pointer',
          lineHeight: 1,
        }}
        aria-label="Dismiss"
      >
        ×
      </button>

      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
        <div style={{
          width: '56px',
          height: '56px',
          borderRadius: '16px',
          overflow: 'hidden',
          flexShrink: 0,
          background: '#1a1d2e',
          padding: '4px',
          border: '1px solid rgba(255,255,255,0.05)',
          boxShadow: '0 8px 20px rgba(0,0,0,0.3)',
        }}>
          <img 
            src="/logo.png" 
            alt="MiLog"
            style={{ width: '100%', height: '100%', objectFit: 'contain', borderRadius: '10px' }}
          />
        </div>

        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ 
            color: '#fff', 
            fontSize: '1rem', 
            fontWeight: 800,
            marginBottom: '1px',
            fontStyle: 'italic',
          }}>
            Install <span style={{ color: '#FF8FCD' }}>MiLog?</span>
          </div>
          <div style={{ 
            color: 'rgba(255,255,255,0.4)', 
            fontSize: '0.75rem',
            fontWeight: 500,
            textTransform: 'uppercase',
            letterSpacing: '0.05em',
          }}>
            Install to home screen
          </div>
        </div>

        <button
          onClick={handleInstall}
          style={{
            padding: '0.75rem 1.25rem',
            background: '#FF8FCD',
            color: '#11131e',
            border: 'none',
            borderRadius: '14px',
            fontFamily: "'Outfit'",
            fontSize: '0.75rem',
            fontWeight: 900,
            cursor: 'pointer',
            flexShrink: 0,
            textTransform: 'uppercase',
            letterSpacing: '0.1em',
            boxShadow: '0 8px 20px rgba(255, 143, 205, 0.2)',
          }}
        >
          Install
        </button>
      </div>
    </div>
  );
}
