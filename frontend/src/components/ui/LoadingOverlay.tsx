'use client';

import React, { useState, useEffect } from 'react';

interface LoadingOverlayProps {
  isLoading: boolean;
  message?: string;
  onCancel?: () => void;
}

export const LoadingOverlay: React.FC<LoadingOverlayProps> = ({ 
  isLoading, 
  message = 'Processing...', 
  onCancel 
}) => {
  const [showCancel, setShowCancel] = useState(false);
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    let timer: NodeJS.Timeout;
    let secondsTimer: NodeJS.Timeout;

    if (isLoading) {
      setShowCancel(false);
      setSeconds(0);
      
      timer = setTimeout(() => {
        setShowCancel(true);
      }, 30000);

      secondsTimer = setInterval(() => {
        setSeconds(prev => prev + 1);
      }, 1000);
    }

    return () => {
      clearTimeout(timer);
      clearInterval(secondsTimer);
    };
  }, [isLoading]);

  if (!isLoading) return null;

  return (
    <div className="fixed inset-0 z-[9999] flex flex-col items-center justify-center p-4">
      {/* Blurred Backdrop */}
      <div className="absolute inset-0 bg-black/60 backdrop-blur-md transition-all duration-300" />
      
      {/* Simple Animated Spinner */}
      <div className="relative z-10">
        <div className="w-20 h-20 border-4 border-white/20 rounded-full" />
        <div className="absolute inset-0 w-20 h-20 border-4 border-primary border-t-transparent rounded-full animate-spin shadow-ambient" />
      </div>
    </div>
  );
};
