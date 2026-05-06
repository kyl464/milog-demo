'use client';

import { useState, useEffect, createContext, useContext } from 'react';
import { useIsMobile } from '@/hooks/useMediaQuery';
import { DesktopBlocker } from '../DesktopBlocker';
import { SplashScreen } from '../ui/SplashScreen';

import { usePathname, useRouter } from 'next/navigation';

interface LayoutContextType {
  isMobile: boolean;
  isReady: boolean;
}

const LayoutContext = createContext<LayoutContextType>({ isMobile: false, isReady: false });

export function LayoutProvider({ children }: { children: React.ReactNode }) {
  const isMobile = useIsMobile();
  const [isReady, setIsReady] = useState(false);
  const [showFullSplash, setShowFullSplash] = useState(true);
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    setIsReady(true);
  }, []);

  // Handle Desktop Blocking Logic
  useEffect(() => {
    if (isReady && pathname) {
      // 1. Handle Login/Register redirects (since they are removed)
      if (pathname === '/login' || pathname === '/register') {
        router.replace('/');
        return;
      }

      // 2. Handle Desktop Blocking & Mobile Unblocking
      if (!isMobile) {
        const allowedRoutes = ['/', '/blocked'];
        const normalizedPath = pathname === '/' ? '/' : pathname.replace(/\/$/, '');
        
        if (!allowedRoutes.includes(normalizedPath)) {
          router.replace('/blocked');
        }
      } else {
        // If we are on the blocked page but now on mobile, redirect to dashboard
        if (pathname === '/blocked') {
          router.replace('/dashboard');
        }
      }
    }
  }, [isReady, isMobile, pathname, router]);

  return (
    <LayoutContext.Provider value={{ isMobile, isReady }}>
      {!isReady ? (
        showFullSplash ? (
          <SplashScreen onComplete={() => setIsReady(true)} />
        ) : (
          <div className="fixed inset-0 bg-background flex items-center justify-center">
            <div className="size-12 border-4 border-primary border-t-transparent rounded-full animate-spin" />
          </div>
        )
      ) : (
        <div className="opacity-100 transition-opacity duration-700 font-body">
          {children}
        </div>
      )}
    </LayoutContext.Provider>
  );
}

export const useLayout = () => useContext(LayoutContext);
