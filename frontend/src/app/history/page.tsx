'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { foodLogsApi, FoodLog, NutritionTotals } from '@/lib/api';
import { useFoodLogs } from '@/contexts/FoodLogContext';
import { LoadingOverlay } from '@/components/ui/LoadingOverlay';
import { useLayout } from '@/components/layout/LayoutManager';
import { MobileLayout } from '@/components/mobile/MobileLayout';
import { HistoryMobile } from '@/components/mobile/HistoryMobile';

export default function HistoryPage() {
  const { token, isAuthenticated, isLoading: authLoading } = useAuth();
  const context = useFoodLogs();
  const { todayTotals, isLoading, insights, getMealInsight, refreshTodayData, refreshAllLogs, allLogs } = context;
  const logs = allLogs;
  
  const router = useRouter();
  const [selectedLog, setSelectedLog] = useState<FoodLog | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [dateFilter, setDateFilter] = useState<string>('');
  const [entriesPerPage, setEntriesPerPage] = useState(10);
  const [isEditing, setIsEditing] = useState(false);
  const [editValues, setEditValues] = useState({ food_name: '', calories: 0, protein: 0, carbs: 0, fat: 0, portion_desc: '' });
  const [isLoadingInsight, setIsLoadingInsight] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState('Processing...');

  useEffect(() => {
    if (!authLoading && !isAuthenticated) router.push('/login');
  }, [isAuthenticated, authLoading, router]);

  // Fetch AI insight when selected log changes
  useEffect(() => {
    const fetchInsight = async () => {
      if (!selectedLog || !token) return;
      setIsLoadingInsight(true);
      try {
        await getMealInsight(selectedLog.id);
      } finally {
        setIsLoadingInsight(false);
      }
    };
    fetchInsight();
  }, [selectedLog?.id, token, getMealInsight]);

  useEffect(() => {
    if (token) refreshAllLogs({ date: dateFilter });
  }, [token, dateFilter, refreshAllLogs]);

  // Data is now primarily handled by FoodLogContext global provider

  const handleUpdate = async () => {
    if (!token || !selectedLog) return;
    setIsUpdating(true);
    setLoadingMessage('Updating your meal log...');
    try {
      const res = await foodLogsApi.update(token, selectedLog.id, {
        food_name: editValues.food_name,
        nutrition: {
          calories: editValues.calories,
          protein: editValues.protein,
          carbs: editValues.carbs,
          fat: editValues.fat
        },
        portion_desc: editValues.portion_desc
      });
      if (res.data) {
        // Refresh global logs after update
        await refreshAllLogs({ date: dateFilter });
        if (res.data.foodLog) {
          setSelectedLog(res.data.foodLog);
        }
        setIsEditing(false);
      }
    } catch (e) { console.error(e); } finally {
      setIsUpdating(false);
    }
  };

  const handleDelete = async (logId: number) => {
    if (!token) return;
    setIsDeleting(true);
    setLoadingMessage('Deleting meal entry...');
    try {
      await foodLogsApi.delete(token, logId);
      await refreshAllLogs({ date: dateFilter });
      if (selectedLog?.id === logId) setSelectedLog(null);
    } catch (e) { console.error(e); } finally {
      setIsDeleting(false);
    }
  };

  const formatTime = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const isToday = date.toDateString() === now.toDateString();
    const yesterday = new Date(now);
    yesterday.setDate(yesterday.getDate() - 1);
    const isYesterday = date.toDateString() === yesterday.toDateString();
    
    const time = date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
    if (isToday) return `Today, ${time}`;
    if (isYesterday) return `Yesterday, ${time}`;
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) + `, ${time}`;
  };

  const { isMobile } = useLayout();

  if (authLoading || !isAuthenticated) {
    return <div className="min-h-screen flex items-center justify-center bg-surface-container"><div className="w-12 h-12 border-4 border-primary/20 border-t-primary rounded-full animate-spin" /></div>;
  }

  return (
    <MobileLayout>
      <HistoryMobile />
      <LoadingOverlay 
        isLoading={isUpdating || isDeleting} 
        message={loadingMessage}
        onCancel={() => {
          setIsUpdating(false);
          setIsDeleting(false);
        }}
      />
    </MobileLayout>
  );
}
