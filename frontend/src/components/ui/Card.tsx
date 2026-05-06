'use client';

import React from 'react';

interface CardProps {
  children: React.ReactNode;
  className?: string;
  padding?: 'sm' | 'md' | 'lg' | 'none';
  onClick?: () => void;
}

export function Card({ children, className = '', padding = 'md', onClick }: CardProps) {
  const paddingStyles = {
    none: '',
    sm: 'p-3',
    md: 'p-4',
    lg: 'p-6',
  };

  return (
    <div
      onClick={onClick}
      className={`
        bg-[#1A2E23] rounded-2xl border border-[#2D4A3A]
        ${paddingStyles[padding]}
        ${onClick ? 'cursor-pointer hover:bg-[#243B2F] transition-colors' : ''}
        ${className}
      `}
    >
      {children}
    </div>
  );
}
