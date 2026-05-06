'use client';

import { useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { detectApi, foodLogsApi, FoodLog, DetectionResult } from '@/lib/api';
import { useFoodLogs } from '@/contexts/FoodLogContext';
import { LoadingOverlay } from '@/components/ui/LoadingOverlay';
import { useLayout } from '@/components/layout/LayoutManager';
import { MobileLayout } from '@/components/mobile/MobileLayout';
import { MealValidationMobile } from '@/components/mobile/MealValidationMobile';
import { UsageLimitModal } from '@/components/modals/UsageLimitModal';
import { ErrorModal } from '@/components/modals/ErrorModal';


export default function DetectPage() {
  const { token, user, isAuthenticated, isLoading: authLoading } = useAuth();
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [image, setImage] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<DetectionResult | null>(null);
  const { todayLogs, todayTotals, refreshTodayData } = useFoodLogs();
  const [isDragOver, setIsDragOver] = useState(false);
  const [isReanalyzing, setIsReanalyzing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState('Analyzing...');
  
  // Usage Limit state
  const [isLimitModalOpen, setIsLimitModalOpen] = useState(false);
  const [currentLimit, setCurrentLimit] = useState(1);
  const [isErrorModalOpen, setIsErrorModalOpen] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // Editable fields
  const [mealName, setMealName] = useState('');
  const [portionSize, setPortionSize] = useState('');
  const [mealTime, setMealTime] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const [editableNutrition, setEditableNutrition] = useState({ calories: 0, protein: 0, carbs: 0, fat: 0 });

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push('/login');
    }
  }, [isAuthenticated, authLoading, router]);

  const processFile = async (file: File) => {
    setImageFile(file);
    const reader = new FileReader();
    reader.onload = (e) => {
      setImage(e.target?.result as string);
    };
    reader.readAsDataURL(file);
    await analyzeImage(file);
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await processFile(file);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith('image/')) {
      await processFile(file);
    }
  };

  const analyzeImage = async (file: File) => {
    if (!token) return;
    setIsAnalyzing(true);
    setLoadingMessage('AI is analyzing your meal...');
    setProgress(0);

    const progressInterval = setInterval(() => {
      setProgress(prev => Math.min(prev + Math.random() * 15, 92));
    }, 200);

    try {
      const res = await detectApi.analyze(token, file);
      clearInterval(progressInterval);
      setProgress(100);

      if (res.data) {
        if (res.data.is_food_or_drink === false) {
          setErrorMessage("This doesn't look like food or drink. Please scan a meal!");
          setIsErrorModalOpen(true);
          setResult(null);
          setImage(null);
          return;
        }
        setResult(res.data);
        setMealName(res.data.food_name);
        setPortionSize(res.data.portion_desc || 'Standard Plate');
        setMealTime(new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true }));
        setEditableNutrition(res.data.nutrition);
        setIsEditing(false);
      }
    } catch (error: any) {
      console.error('Analysis failed:', error);
      clearInterval(progressInterval);
      
      if (error.message === 'LIMIT_REACHED' || error.message?.includes('LIMIT_REACHED')) {
        setIsLimitModalOpen(true);
        setImage(null);
        setResult(null);
      } else {
        setErrorMessage(error.message || 'Analysis failed. Please try again.');
        setIsErrorModalOpen(true);
      }
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleReanalyze = async () => {
    if (!token || !mealName) return;
    setIsReanalyzing(true);
    setLoadingMessage('Updating nutritional data...');
    setProgress(0);

    const progressInterval = setInterval(() => {
      setProgress(prev => Math.min(prev + Math.random() * 20, 95));
    }, 150);

    try {
      const res = await detectApi.reanalyze(token, mealName);
      clearInterval(progressInterval);
      setProgress(100);

      if (res.data) {
        setResult(res.data);
        setMealName(res.data.food_name);
        setPortionSize(res.data.portion_desc || 'Standard Plate');
        setEditableNutrition(res.data.nutrition);
        setIsEditing(false);
      }
    } catch (error: any) {
      console.error('Re-analysis failed:', error);
      clearInterval(progressInterval);
      
      if (error.message === 'LIMIT_REACHED' || error.message?.includes('LIMIT_REACHED')) {
        setIsLimitModalOpen(true);
      }
    } finally {
      setIsReanalyzing(false);
    }
  };

  const handleSave = async () => {
    if (!token || !result) return;
    setIsSaving(true);
    setLoadingMessage('Saving to your food log...');
    try {
      await foodLogsApi.create(token, {
        food_name: mealName,
        nutrition: isEditing ? editableNutrition : (result?.nutrition || editableNutrition),
        portion_desc: portionSize,
        image_url: result?.image_url || result?.image_preview || image || undefined,
        is_ai_generated: true,
      });
      await refreshTodayData();
      window.location.href = '/dashboard';
    } catch (error: any) {
      console.error('Failed to save:', error);
      if (error.message === 'LIMIT_REACHED') {
        setIsLimitModalOpen(true);
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handleDiscard = () => {
    setImage(null);
    setImageFile(null);
    setResult(null);
    setMealName('');
    setPortionSize('');
    setMealTime('');
    setProgress(0);
    setIsEditing(false);
    setEditableNutrition({ calories: 0, protein: 0, carbs: 0, fat: 0 });
  };

  const handleEditToggle = () => {
    if (!isEditing && result) {
      setEditableNutrition(result.nutrition);
    }
    setIsEditing(!isEditing);
  };

  const getConfidencePercent = (confidence: string) => {
    switch (confidence) {
      case 'high': return 95;
      case 'medium': return 75;
      case 'low': return 50;
      default: return 75;
    }
  };
  const { isMobile } = useLayout();

  if (authLoading || !isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <MobileLayout>
      <MealValidationMobile 
        image={image}
        result={result}
        mealName={mealName}
        setMealName={setMealName}
        portionSize={portionSize}
        setPortionSize={setPortionSize}
        mealTime={mealTime}
        setMealTime={setMealTime}
        isEditing={isEditing}
        setIsEditing={setIsEditing}
        editableNutrition={editableNutrition}
        setEditableNutrition={setEditableNutrition}
        onSave={handleSave}
        onDiscard={handleDiscard}
        onReanalyze={handleReanalyze}
        onImageClick={() => fileInputRef.current?.click()}
        isAnalyzing={isAnalyzing}
        isReanalyzing={isReanalyzing}
        isSaving={isSaving}
        progress={progress}
      />
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileSelect}
        className="hidden"
      />

      {/* Loading Overlay */}
      <LoadingOverlay 
        isLoading={isAnalyzing || isReanalyzing || isSaving} 
        message={loadingMessage}
        onCancel={() => {
          setIsAnalyzing(false);
          setIsReanalyzing(false);
          setIsSaving(false);
        }}
      />

      <UsageLimitModal 
        isOpen={isLimitModalOpen} 
        onClose={() => setIsLimitModalOpen(false)} 
        limit={currentLimit}
      />

      <ErrorModal 
        isOpen={isErrorModalOpen}
        onClose={() => setIsErrorModalOpen(false)}
        message="Scan Failed"
        subMessage={errorMessage}
      />
    </MobileLayout>
  );
}
