'use client';

import { useEffect, useState, useMemo, useRef, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { useFoodLogs } from '@/contexts/FoodLogContext';
import { useLayout } from '@/components/layout/LayoutManager';
import { MobileLayout } from '@/components/mobile/MobileLayout';
import { DashboardMobile } from '@/components/mobile/DashboardMobile';
import { ManualLogForm } from '@/components/ManualLogForm';

type SortOption = 'highest_protein' | 'lowest_protein' | 'highest_carbs' | 'lowest_carbs' | 'highest_calories' | 'lowest_calories' | 'highest_fats' | 'lowest_fats';

function DashboardContent() {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { todayLogs } = useFoodLogs();
  const { isMobile } = useLayout();

  // 1. Hooks MUST be at the top
  const [dragY, setDragY] = useState(0);
  const startY = useRef(0);
  const [isManualModalOpen, setIsManualModalOpen] = useState(false);
  const [sortBy] = useState<SortOption>('highest_protein');

  useEffect(() => {
    if (searchParams.get('manual') === 'true') {
      setIsManualModalOpen(true);
      router.replace('/dashboard', { scroll: false });
    }
  }, [searchParams, router]);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push('/login');
    }
  }, [isAuthenticated, authLoading, router]);

  useMemo(() => {
    return [...todayLogs].sort((a, b) => {
      switch (sortBy) {
        case 'highest_protein': return b.protein - a.protein;
        case 'lowest_protein': return a.protein - b.protein;
        case 'highest_carbs': return b.carbs - a.carbs;
        case 'lowest_carbs': return a.carbs - b.carbs;
        case 'highest_calories': return b.calories - a.calories;
        case 'lowest_calories': return a.calories - b.calories;
        case 'highest_fats': return b.fat - a.fat;
        case 'lowest_fats': return a.fat - b.fat;
        default: return 0;
      }
    });
  }, [todayLogs, sortBy]);

  // 2. Early returns after all hooks
  if (authLoading || !isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const handleTouchStart = (e: React.TouchEvent) => {
    startY.current = e.touches[0].clientY;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    const currentY = e.touches[0].clientY;
    const diff = currentY - startY.current;
    if (diff > 0) {
      setDragY(diff);
    }
  };

  const handleTouchEnd = () => {
    if (dragY > 150) {
      setIsManualModalOpen(false);
    }
    setDragY(0);
  };

  const manualLogModal = isManualModalOpen && (
    <div className="fixed inset-0 z-[300] flex items-end justify-center">
      <div 
        className="absolute inset-0 bg-background/90 backdrop-blur-md transition-opacity"
        onClick={() => setIsManualModalOpen(false)}
        style={{ opacity: 1 - dragY / 500 }}
      />
      <div 
        className={`relative w-full ${
          isMobile
            ? 'max-h-[92vh] flex flex-col bg-surface-container rounded-t-[3rem] mt-auto outline-none shadow-[0_-20px_50px_rgba(0,0,0,0.5)]'
            : 'max-w-lg bg-surface-container rounded-2xl border border-white/10 p-8 shadow-2xl overflow-hidden'
        } animate-modal-slide-up`}
        onClick={(e) => e.stopPropagation()}
        onTouchStart={isMobile ? handleTouchStart : undefined}
        onTouchMove={isMobile ? handleTouchMove : undefined}
        onTouchEnd={isMobile ? handleTouchEnd : undefined}
        style={{ 
          transform: `translateY(${dragY}px)`,
          transition: dragY === 0 ? 'transform 0.3s ease-out' : 'none'
        }}
      >   
        {isMobile && (
          <div className="flex-shrink-0 pt-4 pb-2 cursor-grab active:cursor-grabbing">
            <div className="w-12 h-1.5 bg-white/10 rounded-full mx-auto" />
          </div>
        )}
        <div className={`flex-1 overflow-y-auto ${isMobile ? 'px-8 pb-10 pt-2' : ''} overscroll-contain custom-scrollbar`}>
          <div className="mb-6">
            <h3 className={`${isMobile ? 'text-3xl font-black text-white italic font-heading tracking-tighter' : 'text-white text-2xl font-bold'}`}>
              Quick <span className="text-primary not-italic">Entry</span>
            </h3>
            <p className={`${isMobile ? 'text-[10px] text-white/40 font-bold uppercase tracking-[0.3em] mt-0.5' : 'text-white/60 text-sm mt-1'}`}>
              Add meal details manually
            </p>
          </div>
          
          <ManualLogForm 
            isMobile={isMobile}
            onSuccess={() => setIsManualModalOpen(false)}
            onCancel={() => setIsManualModalOpen(false)}
          />
        </div>
      </div>
    </div>
  );

  return (
    <MobileLayout>
      <DashboardMobile />
      {manualLogModal}
    </MobileLayout>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    }>
      <DashboardContent />
    </Suspense>
  );
}
