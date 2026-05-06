'use client';

import { useEffect, useState } from 'react';

export function PWARegister() {
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const [registration, setRegistration] = useState<ServiceWorkerRegistration | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;

    const registerSW = async () => {
      try {
        const reg = await navigator.serviceWorker.register('/sw.js', {
          scope: '/',
        });
        setRegistration(reg);

        // Check for updates
        reg.addEventListener('updatefound', () => {
          const newWorker = reg.installing;
          if (!newWorker) return;

          newWorker.addEventListener('statechange', () => {
            if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
              // New content available
              setUpdateAvailable(true);
            }
          });
        });

        // Periodic update check
        setInterval(() => {
          reg.update();
        }, 60 * 60 * 1000); // Check every hour
      } catch (error) {
        console.error('SW registration failed:', error);
      }
    };

    registerSW();
  }, []);

  const handleUpdate = () => {
    if (registration?.waiting) {
      registration.waiting.postMessage({ type: 'SKIP_WAITING' });
    }
    window.location.reload();
  };

  if (!updateAvailable) return null;

  return (
    <div
      style={{
        position: 'fixed',
        bottom: '1.5rem',
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 9999,
        display: 'flex',
        alignItems: 'center',
        gap: '0.75rem',
        padding: '0.875rem 1.25rem',
        background: 'rgba(17, 19, 30, 0.95)',
        backdropFilter: 'blur(12px)',
        border: '1px solid rgba(255, 143, 205, 0.3)',
        borderRadius: '14px',
        boxShadow: '0 8px 32px rgba(0, 0, 0, 0.4)',
        fontFamily: "'Outfit', sans-serif",
        animation: 'slideUp 0.4s ease-out',
      }}
    >
      <style>{`
        @keyframes slideUp {
          from { opacity: 0; transform: translateX(-50%) translateY(20px); }
          to { opacity: 1; transform: translateX(-50%) translateY(0); }
        }
      `}</style>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#FF8FCD" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4" />
        <polyline points="7 10 12 15 17 10" />
        <line x1="12" y1="15" x2="12" y2="3" />
      </svg>
      <span style={{ color: '#fff', fontSize: '0.8125rem', fontWeight: 600 }}>
        New Version available
      </span>
      <button
        onClick={handleUpdate}
        style={{
          padding: '0.375rem 0.875rem',
          background: '#FF8FCD',
          color: '#11131e',
          border: 'none',
          borderRadius: '8px',
          fontFamily: "'Outfit', sans-serif",
          fontSize: '0.75rem',
          fontWeight: 800,
          cursor: 'pointer',
          textTransform: 'uppercase',
          letterSpacing: '0.03em',
        }}
      >
        Update
      </button>
    </div>
  );
}
