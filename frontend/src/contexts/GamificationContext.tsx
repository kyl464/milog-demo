"use client";

import React, { createContext, useContext, useState, useCallback, useEffect, useRef } from 'react';
import { useAuth } from './AuthContext';
import { gamificationApi, GamificationStats, CalendarDay } from '@/lib/api';

interface GamificationContextType {
  stats: GamificationStats | null;
  calendarData: Record<string, CalendarDay[]>; // Keyed by month (YYYY-MM)
  isLoadingStats: boolean;
  isLoadingCalendar: boolean;
  refreshStats: () => Promise<void>;
  fetchCalendar: (month: string) => Promise<void>;
}

const GamificationContext = createContext<GamificationContextType | undefined>(undefined);

const STALE_TIME = 60 * 1000; // 60 seconds cache

export function GamificationProvider({ children }: { children: React.ReactNode }) {
  const { token, isAuthenticated } = useAuth();
  const [stats, setStats] = useState<GamificationStats | null>(null);
  const [calendarData, setCalendarData] = useState<Record<string, CalendarDay[]>>({});
  const [isLoadingStats, setIsLoadingStats] = useState(false);
  const [isLoadingCalendar, setIsLoadingCalendar] = useState(false);
  
  const [lastStatsFetch, setLastStatsFetch] = useState<number>(0);
  const [lastCalendarFetch, setLastCalendarFetch] = useState<Record<string, number>>({});

  // Use refs to keep stable values for the useCallback without triggering re-definitions
  const stateRef = useRef({
    stats,
    calendarData,
    lastStatsFetch,
    lastCalendarFetch,
  });

  // Sync ref with state
  useEffect(() => {
    stateRef.current = {
      stats,
      calendarData,
      lastStatsFetch,
      lastCalendarFetch,
    };
  }, [stats, calendarData, lastStatsFetch, lastCalendarFetch]);

  const refreshStats = useCallback(async (force = false) => {
    if (!token || !isAuthenticated) return;
    
    const now = Date.now();
    const current = stateRef.current;

    // Stable cache check using refs
    if (!force && current.stats && (now - current.lastStatsFetch < STALE_TIME)) {
      return; 
    }

    setIsLoadingStats(true);
    try {
      const res = await gamificationApi.getStats(token);
      if (res.data) {
        setStats(res.data);
        setLastStatsFetch(now);
      }
    } catch (error) {
      console.error('Failed to fetch gamification stats:', error);
    } finally {
      setIsLoadingStats(false);
    }
  }, [token, isAuthenticated]); // Only depend on auth state

  const fetchCalendar = useCallback(async (month: string, force = false) => {
    if (!token || !isAuthenticated) return;

    const now = Date.now();
    const current = stateRef.current;
    
    const lastFetch = current.lastCalendarFetch[month] || 0;
    
    // Improved cache check: only fetch if not in cache OR if stale
    // We check if the key exists in calendarData to handle cases where the result was null/empty
    const hasCache = month in current.calendarData;
    
    if (!force && hasCache && (now - lastFetch < STALE_TIME)) {
      return; 
    }

    setIsLoadingCalendar(true);
    try {
      const res = await gamificationApi.getCalendar(token, month);
      if (res.data) {
        setCalendarData(prev => ({ ...prev, [month]: res.data!.days || [] }));
        setLastCalendarFetch(prev => ({ ...prev, [month]: now }));
      }
    } catch (error) {
      console.error(`Failed to fetch calendar for ${month}:`, error);
    } finally {
      setIsLoadingCalendar(false);
    }
  }, [token, isAuthenticated]); // Only depend on auth state

  // Initial fetch on auth
  useEffect(() => {
    if (isAuthenticated && token) {
      refreshStats();
    }
  }, [isAuthenticated, token, refreshStats]);

  return (
    <GamificationContext.Provider value={{ 
      stats, 
      calendarData, 
      isLoadingStats, 
      isLoadingCalendar, 
      refreshStats, 
      fetchCalendar 
    }}>
      {children}
    </GamificationContext.Provider>
  );
}

export function useGamification() {
  const context = useContext(GamificationContext);
  if (context === undefined) {
    throw new Error('useGamification must be used within a GamificationProvider');
  }
  return context;
}
