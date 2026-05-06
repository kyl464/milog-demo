'use client';

import { useState, useEffect } from 'react';

interface PasswordStrengthProps {
  password: string;
  onStrengthChange?: (strength: number) => void;
}

export const PasswordStrength = ({ password, onStrengthChange }: PasswordStrengthProps) => {
  const [strength, setStrength] = useState(0);
  const [checks, setChecks] = useState({
    length: false,
    number: false,
    symbol: false,
  });

  useEffect(() => {
    const hasLength = password.length >= 8;
    const hasNumber = /[0-9]/.test(password);
    const hasSymbol = /[!@#$%^&*(),.?":{}|<>]/.test(password);

    setChecks({
      length: hasLength,
      number: hasNumber,
      symbol: hasSymbol,
    });

    let score = 0;
    if (password.length > 0) {
      if (hasLength) score += 33;
      if (hasNumber) score += 33;
      if (hasSymbol) score += 34;
    }

    setStrength(score);
    if (onStrengthChange) onStrengthChange(score);
  }, [password]);

  const getBarColor = () => {
    if (strength === 0) return 'bg-on-surface-variant/10';
    if (strength <= 33) return 'bg-primary';
    if (strength <= 66) return 'bg-primary';
    return 'bg-primary';
  };

  const getLabel = () => {;
    if (strength <= 33) return 'Weak';
    if (strength <= 66) return 'Medium';
    return 'Strong';
  };

  return (
    <div className="space-y-3 px-2">
      <div className="flex items-center justify-between">
        <div className="flex gap-1.5 h-1.5 flex-1 max-w-[200px]">
          <div className={`h-full flex-1 rounded-full transition-all duration-500 ${strength >= 33 ? getBarColor() : 'bg-on-surface-variant/10'}`} />
          <div className={`h-full flex-1 rounded-full transition-all duration-500 ${strength >= 66 ? getBarColor() : 'bg-on-surface-variant/10'}`} />
          <div className={`h-full flex-1 rounded-full transition-all duration-500 ${strength >= 100 ? getBarColor() : 'bg-on-surface-variant/10'}`} />
        </div>
        <span className={`text-[9px] font-black uppercase tracking-widest italic ${strength >= 100 ? 'text-primary' : 'text-on-surface-variant/40'}`}>
          {getLabel()}
        </span>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <div className={`flex items-center gap-1.5 transition-colors ${checks.length ? 'text-primary' : 'text-on-surface-variant/30'}`}>
          <div className={`size-1.5 rounded-full ${checks.length ? 'bg-primary shadow-[0_0_8px_rgba(255,175,215,0.5)]' : 'bg-current'}`} />
          <span className="text-[8px] font-bold uppercase tracking-tight">8+ Chars</span>
        </div>
        <div className={`flex items-center gap-1.5 transition-colors ${checks.number ? 'text-primary' : 'text-on-surface-variant/30'}`}>
          <div className={`size-1.5 rounded-full ${checks.number ? 'bg-primary shadow-[0_0_8px_rgba(255,175,215,0.5)]' : 'bg-current'}`} />
          <span className="text-[8px] font-bold uppercase tracking-tight">Numbers</span>
        </div>
        <div className={`flex items-center gap-1.5 transition-colors ${checks.symbol ? 'text-primary' : 'text-on-surface-variant/30'}`}>
          <div className={`size-1.5 rounded-full ${checks.symbol ? 'bg-primary shadow-[0_0_8px_rgba(255,175,215,0.5)]' : 'bg-current'}`} />
          <span className="text-[8px] font-bold uppercase tracking-tight">Symbols</span>
        </div>
      </div>
    </div>
  );
};
