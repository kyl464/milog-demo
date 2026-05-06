'use client';

import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { foodLogsApi, FoodLog, NutritionTotals } from '@/lib/api';
import { useAuth } from './AuthContext';

interface FoodLogContextType {
  todayLogs: FoodLog[];
  allLogs: FoodLog[];
  todayTotals: NutritionTotals;
  isLoading: boolean;
  insights: Record<string, string>;
  dashboardInsight: string | null;
  refreshTodayData: () => Promise<void>;
  refreshAllLogs: (params?: any) => Promise<void>;
  getMealInsight: (logId: number) => Promise<string | null>;
  fetchDashboardInsight: () => Promise<void>;
}

const FoodLogContext = createContext<FoodLogContextType | undefined>(undefined);

export function FoodLogProvider({ children }: { children: React.ReactNode }) {
  const { token, isAuthenticated, user } = useAuth();
  const isPremium = user?.subscription_tier === 'premium';
  const [todayLogs, setTodayLogs] = useState<FoodLog[]>([]);
  const [allLogs, setAllLogs] = useState<FoodLog[]>([]);
  const [todayTotals, setTodayTotals] = useState<NutritionTotals>({ calories: 0, protein: 0, carbs: 0, fat: 0 });
  const [insights, setInsights] = useState<Record<string, string>>({});
  const [dashboardInsight, setDashboardInsight] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [hasLoadedToday, setHasLoadedToday] = useState(false);
  const [hasLoadedAll, setHasLoadedAll] = useState(false);

  const deduplicateLogs = (logs: FoodLog[]) => {
    const unique = new Map<string, FoodLog>();
    logs.forEach(log => {
      // Create a unique key based on content
      const contentKey = `${log.food_name}-${log.calories}-${log.protein}-${log.carbs}-${log.fat}-${log.portion_desc || ''}-${new Date(log.log_date).getTime()}`;
      if (!unique.has(contentKey)) {
        unique.set(contentKey, log);
      }
    });
    return Array.from(unique.values());
  };

  const refreshTodayData = useCallback(async () => {
    if (!token || !isAuthenticated) return;
    setIsLoading(true);
    try {
      const res = await foodLogsApi.getToday(token);
      if (res.data) {
        const uniqueLogs = deduplicateLogs(res.data.logs || []);
        setTodayLogs(uniqueLogs);
        setTodayTotals(res.data.totals || { calories: 0, protein: 0, carbs: 0, fat: 0 });
        
        // Populate insights cache
        const newInsights: Record<string, string> = {};
        uniqueLogs.forEach(log => {
          if (log.ai_insight) newInsights[log.id] = log.ai_insight;
        });
        setInsights(prev => ({ ...prev, ...newInsights }));
        
        setHasLoadedToday(true);
      }
    } catch (error) {
      console.error('Failed to fetch today data:', error);
    } finally {
      setIsLoading(false);
    }
  }, [token, isAuthenticated]);

  const refreshAllLogs = useCallback(async (params?: any) => {
    if (!token || !isAuthenticated) return;
    setIsLoading(true);
    try {
      const res = await foodLogsApi.getAll(token, params);
      if (res.data) {
        const uniqueLogs = deduplicateLogs(res.data.foodLogs || []);
        setAllLogs(uniqueLogs);

        // Populate insights cache
        const newInsights: Record<string, string> = {};
        uniqueLogs.forEach(log => {
          if (log.ai_insight) newInsights[log.id] = log.ai_insight;
        });
        setInsights(prev => ({ ...prev, ...newInsights }));

        setHasLoadedAll(true);
      }
    } catch (error) {
      console.error('Failed to fetch all logs:', error);
    } finally {
      setIsLoading(false);
    }
  }, [token, isAuthenticated]);

  const getMealInsight = useCallback(async (logId: number) => {
    if (!token || !isAuthenticated) return null;
    
    // Free users don't get AI insights
    if (!isPremium) return null;
    
    // Check cache first
    if (insights[logId]) return insights[logId];
    
    try {
      const res = await foodLogsApi.getInsight(token, logId);
      if (res.data?.insight) {
        setInsights(prev => ({ ...prev, [logId]: res.data!.insight }));
        return res.data.insight;
      }
      return null;
    } catch (error: any) {
      // Silently handle premium-gated errors
      if (error.message?.includes('PREMIUM_REQUIRED')) return null;
      console.error('Context fetch insight error:', error);
      return null;
    }
  }, [token, isAuthenticated, insights, isPremium]);

  const isFetchingInsight = useRef(false);

  const fetchDashboardInsight = useCallback(async () => {
    if (!token || !isAuthenticated || isFetchingInsight.current || dashboardInsight) return;
    
    // Free users don't get dashboard AI insights
    if (!isPremium) return;
    
    isFetchingInsight.current = true;
    try {
      const res = await foodLogsApi.getDashboardInsight(token);
      if (res.data?.insight) {
        setDashboardInsight(res.data.insight);
      }
    } catch (error: any) {
      if (error.message?.includes('PREMIUM_REQUIRED')) return;
      console.error('Failed to fetch dashboard insight:', error);
    } finally {
      isFetchingInsight.current = false;
    }
  }, [token, isAuthenticated, dashboardInsight, isPremium]);

  // Initial load
  useEffect(() => {
    if (isAuthenticated && token) {
      if (!hasLoadedToday) refreshTodayData();
      if (!hasLoadedAll) refreshAllLogs();
      if (!dashboardInsight) fetchDashboardInsight();
    }
  }, [isAuthenticated, token, hasLoadedToday, hasLoadedAll, dashboardInsight, refreshTodayData, refreshAllLogs, fetchDashboardInsight]);

  return (
    <FoodLogContext.Provider value={{
      todayLogs,
      allLogs,
      todayTotals,
      isLoading,
      insights,
      dashboardInsight,
      refreshTodayData,
      refreshAllLogs,
      getMealInsight,
      fetchDashboardInsight
    }}>
      {children}
    </FoodLogContext.Provider>
  );
}

export function useFoodLogs() {
  const context = useContext(FoodLogContext);
  if (context === undefined) {
    throw new Error('useFoodLogs must be used within a FoodLogProvider');
  }
  return context;
}
