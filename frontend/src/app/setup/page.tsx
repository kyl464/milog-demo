'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { authApi } from '@/lib/api';

export default function SetupPage() {
  const { user, token, updateUser } = useAuth();
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    first_name: user?.first_name || '',
    last_name: user?.last_name || '',
    phone_number: user?.phone_number || '',
    age: user?.age || 20,
    gender: user?.gender || 'male',
    weight: user?.weight || 60,
    height: user?.height || 170,
    activity: user?.activity || 'moderate',
    marketing_emails: user?.marketing_emails || false,
  });
  const [phonePrefix, setPhonePrefix] = useState('+62');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleUpdate = async () => {
    if (!token) return;
    setIsSubmitting(true);
    try {
      const fullPhone = `${phonePrefix}${formData.phone_number.replace(/^0+/, '')}`;
      const res = await authApi.updateProfile(token, { ...formData, phone_number: fullPhone });
      if (res.data) {
        updateUser(res.data);
        router.push('/dashboard');
      }
    } catch (error) {
      console.error('Update failed', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const validatePhone = (prefix: string, number: string) => {
    const cleanNumber = number.replace(/\D/g, '');
    switch (prefix) {
      case '+62': return cleanNumber.length >= 9 && cleanNumber.length <= 13;
      case '+1': return cleanNumber.length === 10;
      case '+44': return cleanNumber.length === 10;
      case '+65': return cleanNumber.length === 8;
      default: return cleanNumber.length >= 7 && cleanNumber.length <= 15;
    }
  };

  const isStep1Valid = formData.first_name.trim() !== '' && 
                      formData.last_name.trim() !== '' && 
                      validatePhone(phonePrefix, formData.phone_number);
  
  const isStep2Valid = formData.age > 0 && !!formData.gender;
  const isStep3Valid = formData.weight > 0 && formData.height > 0;
  const isStep4Valid = !!formData.activity;

  const activityOptions = [
    { value: 'sedentary', label: 'sedentary (Little to no exercise)' },
    { value: 'light', label: 'light (1-3 days/week)' },
    { value: 'moderate', label: 'moderate (3-5 days/week)' },
    { value: 'active', label: 'active (6-7 days/week)' },
    { value: 'very_active', label: 'very active (2-3 days/day)' },
  ] as const;

  const nextStep = () => {
    if (step === 1 && !isStep1Valid) return;
    if (step === 2 && !isStep2Valid) return;
    if (step === 3 && !isStep3Valid) return;
    setStep(s => s + 1);
  };

  const prevStep = () => setStep(s => s - 1);

  return (
    <div className="min-h-screen bg-background text-on-surface p-8 flex flex-col font-body">
      <div className="flex-1 max-w-md mx-auto w-full flex flex-col justify-center space-y-12">
        <header className="space-y-2">
          <div className="flex items-center gap-4">
            <span className="text-[10px] font-black uppercase tracking-[0.3em] text-primary italic">Welcome</span>
            <div className="h-px flex-1 bg-white/5" />
          </div>
          <h1 className="text-4xl font-black font-heading italic tracking-tight leading-none">
            Complete your <span className="text-primary not-italic">Profile</span>
          </h1>
          <p className="text-[10px] text-on-surface-variant font-bold uppercase tracking-[0.2em]">Step {step} of 4</p>
        </header>

        {step === 1 && (
          <section className="space-y-6 animate-in fade-in slide-in-from-right duration-500">
            <div className="space-y-4">
              <h3 className="text-xl font-black italic font-heading">Basic Information</h3>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-[9px] font-black uppercase tracking-widest text-on-surface-variant">First Name</label>
                  <input type="text" value={formData.first_name} onChange={(e) => setFormData({...formData, first_name: e.target.value})} className="w-full bg-surface-container-highest rounded-xl p-3 text-sm ghost-border focus:outline-none" placeholder="First Name" />
                </div>
                <div className="space-y-2">
                  <label className="text-[9px] font-black uppercase tracking-widest text-on-surface-variant">Last Name</label>
                  <input type="text" value={formData.last_name} onChange={(e) => setFormData({...formData, last_name: e.target.value})} className="w-full bg-surface-container-highest rounded-xl p-3 text-sm ghost-border focus:outline-none" placeholder="Last Name" />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-[9px] font-black uppercase tracking-widest text-on-surface-variant">Phone Number</label>
                <div className="flex gap-3 h-[52px]">
                  <div className="relative group w-[72px] shrink-0">
                    <div className="absolute inset-0 flex items-center justify-center gap-1 pointer-events-none z-10 pr-0.5">
                      <span className="text-[11px] font-black italic text-primary tracking-tighter">{phonePrefix}</span>
                      <span className="material-symbols-outlined text-[12px] text-primary/40 font-black">expand_more</span>
                    </div>
                    <select 
                      value={phonePrefix} 
                      onChange={(e) => setPhonePrefix(e.target.value)}
                      className="w-full h-full opacity-0 cursor-pointer focus:outline-none appearance-none z-20 relative"
                    >
                      <option value="+62">🇮🇩 Indonesia (+62)</option>
                      <option value="+1">🇺🇸 USA (+1)</option>
                      <option value="+44">🇬🇧 UK (+44)</option>
                      <option value="+65">🇸🇬 Singapore (+65)</option>
                      <option value="+60">🇲🇾 Malaysia (+60)</option>
                      <option value="+61">🇦🇺 Australia (+61)</option>
                      <option value="+81">🇯🇵 Japan (+81)</option>
                      <option value="+82">🇰🇷 South Korea (+82)</option>
                    </select>
                    <div className="absolute inset-0 rounded-xl bg-surface-container-highest ghost-border pointer-events-none group-hover:bg-surface-bright transition-all z-0" />
                  </div>
                  <input 
                    type="tel" 
                    value={formData.phone_number} 
                    onChange={(e) => setFormData({...formData, phone_number: e.target.value.replace(/\D/g, '')})} 
                    className={`flex-1 bg-surface-container-highest rounded-xl px-4 text-sm font-bold tracking-widest ghost-border focus:outline-none focus:bg-surface-bright transition-all ${formData.phone_number && !validatePhone(phonePrefix, formData.phone_number) ? 'border-red-500/50' : ''}`} 
                    placeholder="8123456789" 
                  />
                </div>
              </div>
            </div>
            <button 
              onClick={nextStep} 
              disabled={!isStep1Valid}
              className="w-full bg-primary text-on-primary font-black py-5 rounded-2xl active:scale-95 transition-all uppercase tracking-widest italic font-heading disabled:opacity-30 disabled:grayscale"
            >
              Continue
            </button>
          </section>
        )}

        {step === 2 && (
          <section className="space-y-8 animate-in fade-in slide-in-from-right duration-500">
            <div className="space-y-6">
              <h3 className="text-xl font-black italic font-heading">Your Stats</h3>
              <div className="grid grid-cols-2 gap-4 items-end"> 
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-on-surface-variant">Age</label>
                  <input 
                    type="number" 
                    value={formData.age}
                    onChange={(e) => setFormData({...formData, age: parseInt(e.target.value)})}
                    className="w-full h-16 bg-surface-container-highest rounded-2xl px-4 text-xl font-black font-heading focus:outline-none focus:ring-2 ring-primary/20 transition-all ghost-border" 
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-on-surface-variant">Gender</label>
                  <select 
                    value={formData.gender}
                    onChange={(e) => setFormData({...formData, gender: e.target.value as any})}
                    className="w-full h-16 bg-surface-container-highest rounded-2xl px-4 text-lg font-black font-heading uppercase tracking-widest focus:outline-none focus:ring-2 ring-primary/20 transition-all ghost-border appearance-none cursor-pointer"
                  >
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                  </select>
                </div>
              </div>
            </div>
            
            <div className="flex gap-4">
              <button onClick={prevStep} className="flex-1 bg-surface-container-high text-on-surface font-black py-5 rounded-2xl active:scale-95 transition-all uppercase tracking-widest ghost-border italic font-heading">Back</button>
              <button 
                onClick={nextStep} 
                disabled={!isStep2Valid}
                className="flex-[2] bg-primary text-on-primary font-black py-5 rounded-2xl active:scale-95 transition-all uppercase tracking-widest italic font-heading disabled:opacity-30 disabled:grayscale"
              >
                Continue
              </button>
            </div>
          </section>
        )}

        {step === 3 && (
          <section className="space-y-8 animate-in fade-in slide-in-from-right duration-500">
            <div className="space-y-6">
              <h3 className="text-xl font-black italic font-heading">Body Metrics</h3>
              <div className="space-y-6">
                 <div className="space-y-4">
                    <div className="flex justify-between items-end">
                      <label className="text-[10px] font-black uppercase tracking-widest text-on-surface-variant">Weight (kg)</label>
                      <span className="text-2xl font-black font-heading text-primary italic">{formData.weight}</span>
                    </div>
                    <input 
                      type="range" min="30" max="150" step="0.5"
                      value={formData.weight}
                      onChange={(e) => setFormData({...formData, weight: parseFloat(e.target.value)})}
                      className="w-full accent-primary h-1 bg-surface-container-highest rounded-full"
                    />
                 </div>
                 <div className="space-y-4">
                    <div className="flex justify-between items-end">
                      <label className="text-[10px] font-black uppercase tracking-widest text-on-surface-variant">Height (cm)</label>
                      <span className="text-2xl font-black font-heading text-secondary italic">{formData.height}</span>
                    </div>
                    <input 
                      type="range" min="100" max="250" step="1"
                      value={formData.height}
                      onChange={(e) => setFormData({...formData, height: parseFloat(e.target.value)})}
                      className="w-full accent-secondary h-1 bg-surface-container-highest rounded-full"
                    />
                 </div>
              </div>
            </div>
            <div className="flex gap-4">
              <button onClick={prevStep} className="flex-1 bg-surface-container-high text-on-surface font-black py-5 rounded-2xl active:scale-95 transition-all uppercase tracking-widest ghost-border italic font-heading">Back</button>
              <button 
                onClick={nextStep} 
                disabled={!isStep3Valid}
                className="flex-[2] bg-primary text-on-primary font-black py-5 rounded-2xl active:scale-95 transition-all uppercase tracking-widest italic font-heading disabled:opacity-30 disabled:grayscale"
              >
                Almost There
              </button>
            </div>
          </section>
        )}

        {step === 4 && (
          <section className="space-y-8 animate-in fade-in slide-in-from-right duration-500">
            <div className="space-y-6">
              <h3 className="text-xl font-black italic font-heading">Activity Level</h3>
              <div className="space-y-3">
                {activityOptions.map((opt) => (
                  <button
                    key={opt.value}
                    onClick={() => setFormData({...formData, activity: opt.value})}
                    className={`w-full p-4 rounded-2xl flex items-center justify-between transition-all ghost-border ${
                      formData.activity === opt.value ? 'bg-primary/10 border-primary text-primary' : 'bg-surface-container-high border-transparent text-on-surface/60'
                    }`}
                  >
                    <span className="text-[10px] font-black uppercase tracking-widest">{opt.label}</span>
                    {formData.activity === opt.value && <span className="material-symbols-outlined text-sm">check_circle</span>}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex gap-4">
              <button onClick={prevStep} className="flex-1 bg-surface-container-high text-on-surface font-black py-5 rounded-2xl active:scale-95 transition-all uppercase tracking-widest ghost-border italic font-heading">Back</button>
              <button 
                onClick={handleUpdate} 
                disabled={isSubmitting || !isStep4Valid}
                className="flex-[2] bg-tertiary text-on-tertiary font-black py-5 rounded-2xl shadow-lg shadow-tertiary/20 active:scale-95 transition-all uppercase tracking-widest italic font-heading disabled:opacity-30 disabled:grayscale"
              >
                {isSubmitting ? 'Saving...' : 'Complete Profile'}
              </button>
            </div>
          </section>
        )}
      </div>

      <footer className="py-8 text-center">
         <p className="text-[8px] font-bold text-on-surface-variant/40 uppercase tracking-[0.5em]">Configure your MiLog Experience</p>
      </footer>
    </div>
  );
}
