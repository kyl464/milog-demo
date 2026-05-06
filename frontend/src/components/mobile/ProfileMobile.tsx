'use client';

import { useAuth } from '@/contexts/AuthContext';
import { authApi } from '@/lib/api';
import { useState, useMemo, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { SuccessModal } from '@/components/modals/SuccessModal';
import { getRank } from '@/lib/utils';

export function ProfileMobile() {
  const { user, logout, token, updateUser } = useAuth();
  const router = useRouter();
  const initialPrefix = useMemo(() => {
    const prefixes = ['+62', '+1', '+44', '+65', '+60', '+61', '+81', '+82'];
    const found = prefixes.find(p => user?.phone_number?.startsWith(p));
    return found || '+62';
  }, [user?.phone_number]);

  const [formData, setFormData] = useState({
    first_name: user?.first_name || '',
    last_name: user?.last_name || '',
    address: user?.address || '',
    city: user?.city || '',
    province: user?.province || '',
    country: user?.country || 'Indonesia',
    postal_code: user?.postal_code || '',
    phone_number: user?.phone_number?.slice(initialPrefix.length) || '',
    marketing_emails: user?.marketing_emails || false,
    age: user?.age || 22,
    gender: user?.gender || 'male',
    weight: user?.weight || 78,
    height: user?.height || 182,
    activity_level: user?.activity || 'moderate',
  });

  const [avatarUrl, setAvatarUrl] = useState(user?.avatar_url || '');
  const [phonePrefix, setPhonePrefix] = useState(initialPrefix);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const hasChanges = useMemo(() => {
    if (!user) return false;
    return (
      formData.first_name !== user.first_name ||
      formData.last_name !== user.last_name ||
      formData.address !== user.address ||
      formData.city !== user.city ||
      formData.province !== user.province ||
      formData.country !== user.country ||
      formData.postal_code !== user.postal_code ||
      formData.phone_number !== (user.phone_number?.slice(initialPrefix.length) || '') ||
      phonePrefix !== initialPrefix ||
      formData.marketing_emails !== user.marketing_emails ||
      formData.age !== user.age ||
      formData.gender !== user.gender ||
      formData.weight !== user.weight ||
      formData.height !== user.height ||
      formData.activity_level !== user.activity ||
      avatarUrl !== (user.avatar_url || '')
    );
  }, [formData, avatarUrl, user]);

  // Sync state if user changes externally
  useEffect(() => {
    if (user?.avatar_url) {
      setAvatarUrl(user.avatar_url);
    }
  }, [user?.avatar_url]);

  // Mifflin-St Jeor Calculation
  const computedMetrics = useMemo(() => {
    const { weight, height, age, gender, activity_level } = formData;
    if (!weight || !height || !age) return { bmr: 0, tdee: 0 };

    let bmrVal = (10 * weight) + (6.25 * height) - (5 * age);
    bmrVal = gender === 'male' ? bmrVal + 5 : bmrVal - 161;

    const activityMultipliers: Record<string, number> = {
      sedentary: 1.2,
      light: 1.375,
      moderate: 1.55,
      active: 1.725,
      very_active: 1.9
    };

    const tdeeVal = bmrVal * (activityMultipliers[activity_level] || 1.2);
    return { bmr: Math.round(bmrVal), tdee: Math.round(tdeeVal) };
  }, [formData]);

  const currentRank = user ? getRank(user.level) : 'Novice Scholar';

  const handleLogout = async () => {
    await logout();
    router.push('/login');
  };
  
  const handleSave = async () => {
    if (!token) return;
    setIsSaving(true);
    try {
      const res = await authApi.updateProfile(token, {
        first_name: formData.first_name,
        last_name: formData.last_name,
        address: formData.address,
        city: formData.city,
        province: formData.province,
        country: formData.country,
        postal_code: formData.postal_code,
        phone_number: `${phonePrefix}${formData.phone_number.replace(/^0+/, '')}`,
        marketing_emails: formData.marketing_emails,
        avatar_url: avatarUrl,
        age: formData.age,
        gender: formData.gender as any,
        weight: formData.weight,
        height: formData.height,
        activity: formData.activity_level,
      });
      
      if (res.data) {
        updateUser(res.data);
        setShowSuccess(true);
        setTimeout(() => {
          router.push('/dashboard');
        }, 2000);
      }
    } catch (error) {
      console.error('Failed to update profile:', error);
    } finally {
      setIsSaving(false);
    }
  };

  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !token) return;

    setIsUploading(true);
    try {
      const res = await authApi.uploadAvatar(token, file);
      if (res.data) {
        setAvatarUrl(res.data.avatar_url);
        updateUser(res.data.user);
      }
    } catch (error) {
      console.error('Photo upload failed:', error);
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="space-y-12 pb-32 font-body">
      {/* Identity Header & Photo Upload */}
      <section className="flex flex-col items-center gap-8 pt-4">
        <div 
          className="relative group cursor-pointer"
          onClick={() => fileInputRef.current?.click()}
        >
          <div className="absolute inset-0 bg-primary/20 blur-3xl rounded-full animate-pulse" />
          <div className="size-32 rounded-full overflow-hidden bg-surface-container-high ghost-border p-1.5 relative z-10 transition-transform group-hover:scale-105 duration-500 shadow-[0_20px_40px_rgba(0,0,0,0.4)]">
            {isUploading ? (
              <div className="w-full h-full flex items-center justify-center bg-background/40 backdrop-blur-sm">
                <div className="size-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
              </div>
            ) : avatarUrl ? (
              <img src={avatarUrl} alt="Avatar" className="w-full h-full object-cover rounded-full" />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-secondary/30 to-primary/30 flex items-center justify-center text-3xl font-black text-on-surface italic font-heading">
                {user?.first_name?.charAt(0).toUpperCase() || 'M'}
              </div>
            )}
            
            {/* Hover overlay for desktop/touch feedback */}
            <div className="absolute inset-0 bg-background/40 backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-1">
              <span className="material-symbols-outlined text-primary text-xl font-black">photo_camera</span>
            </div>
          </div>

          {/* Persistent Pencil Badge */}
          <div className="absolute bottom-1 right-1 size-9 bg-primary rounded-full flex items-center justify-center shadow-lg border-4 border-background z-20 transition-transform group-hover:scale-110">
            <span className="material-symbols-outlined text-on-primary text-lg fill-[1]">edit</span>
          </div>
        </div>

        <input 
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handlePhotoSelect}
          className="hidden"
        />

        <div className="text-center space-y-2 relative z-10">
          <h2 className="text-4xl font-black font-heading tracking-tight text-on-surface italic leading-none">
            {formData.first_name} <span className="text-primary not-italic">{formData.last_name}</span>
          </h2>
          <div className="flex flex-col items-center gap-2.5">
            <div className="relative">
              {/* Subtle Glow Effect */}
              <div className="absolute inset-0 bg-primary/10 blur-xl rounded-full" />
              <div className="relative bg-surface-container-high px-5 py-2 mt-3 rounded-full border border-white/5 shadow-2xl flex items-center gap-2.5 group active:scale-95 transition-all">
                <div className="size-5 bg-primary/20 rounded-full flex items-center justify-center">
                  <span className="material-symbols-outlined text-primary text-xs font-black fill-[1]">military_tech</span>
                </div>
                <span className="text-[11px] font-black text-on-surface uppercase tracking-[0.2em] italic font-heading">
                  {currentRank}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section Divider */}
      <div className="flex items-center gap-4 opacity-40 px-1">
        <div className="h-0.5 flex-grow bg-on-surface-variant/20" />
        <span className="text-[10px] font-black uppercase tracking-[0.3em]">Personal Details</span>
        <div className="h-0.5 flex-grow bg-on-surface-variant/20" />
      </div>

      {/* Primary Metrics Grid */}
      <section className="grid grid-cols-2 gap-5">
        <MetricCard 
          label="BMR" 
          value={computedMetrics.bmr} 
          unit="BASE KCAL" 
          color="text-on-surface" 
          icon="bolt"
          bg="bg-background"
          border
        />
        <MetricCard 
          label="TDEE" 
          value={computedMetrics.tdee} 
          unit="MAINTENANCE" 
          color="text-secondary" 
          icon="exercise"
          bg="bg-secondary/5"
          border
        />
      </section>
      
      {/* Membership Status Card */}
      <div className="bg-surface-container-low p-6 rounded-[2.5rem] ghost-border flex items-center gap-5 shadow-ambient relative z-10">
         <div className={`size-12 ${user?.subscription_tier === 'premium' ? 'bg-primary/10' : 'bg-on-surface-variant/10'} rounded-2xl flex items-center justify-center`}>
            <span className={`material-symbols-outlined ${user?.subscription_tier === 'premium' ? 'text-primary' : 'text-on-surface-variant'} fill-[1]`}>
              {user?.subscription_tier === 'premium' ? 'workspace_premium' : 'person'}
            </span>
         </div>
         <div className="space-y-1">
            <p className="text-[10px] font-black uppercase tracking-widest text-on-surface-variant opacity-40 italic">Membership Tier</p>
            <div className="flex flex-col">
              <span className="text-sm font-black text-on-surface font-heading italic tracking-tight uppercase">
                {user?.subscription_tier === 'premium' ? 'Premium Plan' : 'Free Plan'}
              </span>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="material-symbols-outlined text-[10px] text-primary/40 font-black">
                  {user?.subscription_tier === 'premium' ? 'event_repeat' : 'all_inclusive'}
                </span>
                <span className="text-[10px] font-black text-on-surface-variant/60 uppercase tracking-widest italic">
                  {user?.subscription_tier === 'premium' && user?.subscription_expires_at ? (
                    <>Renews: <span className="text-primary/80">{new Date(user.subscription_expires_at).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' })}</span></>
                  ) : (
                    'Lifetime Access'
                  )}
                </span>
              </div>
            </div>
         </div>
      </div>

      {/* Profile Form */}
      <section className="space-y-8 bg-surface-container-low p-8 rounded-[3rem] ghost-border shadow-ambient">
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="text-[10px] font-black tracking-[0.3em] uppercase text-primary italic ml-2">First Name</label>
            <input 
              className="w-full bg-background rounded-2xl px-6 py-4 text-on-surface font-heading italic tracking-tight text-lg ghost-border focus:bg-surface-container-highest transition-all outline-none"
              type="text" 
              value={formData.first_name}
              onChange={(e) => setFormData({ ...formData, first_name: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-black tracking-[0.3em] uppercase text-primary italic ml-2">Last Name</label>
            <input 
              className="w-full bg-background rounded-2xl px-6 py-4 text-on-surface font-heading italic tracking-tight text-lg ghost-border focus:bg-surface-container-highest transition-all outline-none"
              type="text" 
              value={formData.last_name}
              onChange={(e) => setFormData({ ...formData, last_name: e.target.value })}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="text-[10px] font-black tracking-[0.3em] uppercase text-on-surface-variant italic ml-2">Age</label>
            <input 
              className="w-full bg-background rounded-2xl px-6 py-4 text-on-surface font-black ghost-border focus:bg-surface-container-highest transition-all outline-none italic tracking-tight"
              type="number" 
              value={formData.age}
              onChange={(e) => setFormData({ ...formData, age: Number(e.target.value) })}
            />
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-black tracking-[0.3em] uppercase text-on-surface-variant italic ml-2">Gender</label>
            <div className="relative">
              <select 
                className="w-full bg-background rounded-2xl px-6 py-4 text-on-surface font-black ghost-border focus:bg-surface-container-highest transition-all outline-none italic tracking-tight appearance-none"
                value={formData.gender}
                onChange={(e) => setFormData({ ...formData, gender: e.target.value as any })}
              >
                <option value="male">Male</option>
                <option value="female">Female</option>
              </select>
              <span className="material-symbols-outlined absolute right-4 top-1/2 -translate-y-1/2 text-on-surface-variant pointer-events-none">expand_more</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="text-[10px] font-black tracking-[0.3em] uppercase text-on-surface-variant italic ml-2">Weight (KG)</label>
            <input 
              className="w-full bg-background rounded-2xl px-6 py-4 text-on-surface font-black ghost-border focus:bg-surface-container-highest transition-all outline-none italic tracking-tight"
              type="number" 
              value={formData.weight}
              onChange={(e) => setFormData({ ...formData, weight: Number(e.target.value) })}
            />
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-black tracking-[0.3em] uppercase text-on-surface-variant italic ml-2">Height (CM)</label>
            <input 
              className="w-full bg-background rounded-2xl px-6 py-4 text-on-surface font-black ghost-border focus:bg-surface-container-highest transition-all outline-none italic tracking-tight"
              type="number" 
              value={formData.height}
              onChange={(e) => setFormData({ ...formData, height: Number(e.target.value) })}
            />
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-[10px] font-black tracking-[0.3em] uppercase text-on-surface-variant italic ml-2">Activity Level</label>
          <div className="relative">
            <select 
              className="w-full bg-background rounded-2xl px-6 py-5 text-on-surface font-black ghost-border focus:bg-surface-container-highest transition-all outline-none italic tracking-tight appearance-none"
              value={formData.activity_level}
              onChange={(e) => setFormData({ ...formData, activity_level: e.target.value as any })}
            >
              <option value="sedentary">Sedentary (Little to no exercise)</option>
              <option value="light">Lightly Active (1-3 days/week)</option>
              <option value="moderate">Moderately Active (3-5 days/week)</option>
              <option value="active">Active (6-7 days/week)</option>
              <option value="very_active">Very Active (Intense exercise daily)</option>
            </select>
            <span className="material-symbols-outlined absolute right-4 top-1/2 -translate-y-1/2 text-on-surface-variant pointer-events-none">expand_more</span>
          </div>
        </div>
      </section>

      {/* Customer Information (Billing) Section */}
      <section className="bg-surface-container-low p-8 rounded-[3rem] ghost-border shadow-ambient space-y-8">
        <div className="flex items-center gap-4">
          <div className="size-10 bg-secondary/10 rounded-xl flex items-center justify-center">
            <span className="material-symbols-outlined text-secondary text-xl">location_on</span>
          </div>
          <div className="flex flex-col">
            <h3 className="text-lg font-black text-on-surface font-heading italic tracking-tight">Billing Information</h3>
            <p className="text-[8px] font-bold text-on-surface-variant/40 uppercase tracking-[0.2em]">Details for invoices and receipts</p>
          </div>
        </div>

        <div className="space-y-4">
          <div className="space-y-2">
            <label className="text-[10px] font-black uppercase tracking-widest text-on-surface-variant ml-2">Street Address</label>
            <input type="text" value={formData.address} onChange={(e) => setFormData({...formData, address: e.target.value})} className="w-full bg-background rounded-2xl px-6 py-4 text-on-surface ghost-border outline-none" placeholder="123 Academic St" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase tracking-widest text-on-surface-variant ml-2">City</label>
              <input type="text" value={formData.city} onChange={(e) => setFormData({...formData, city: e.target.value})} className="w-full bg-background rounded-2xl px-6 py-4 text-on-surface ghost-border outline-none" placeholder="City" />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase tracking-widest text-on-surface-variant ml-2">Province</label>
              <input type="text" value={formData.province} onChange={(e) => setFormData({...formData, province: e.target.value})} className="w-full bg-background rounded-2xl px-6 py-4 text-on-surface ghost-border outline-none" placeholder="State/Province" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase tracking-widest text-on-surface-variant ml-2">Country</label>
              <input type="text" value={formData.country} onChange={(e) => setFormData({...formData, country: e.target.value})} className="w-full bg-background rounded-2xl px-6 py-4 text-on-surface ghost-border outline-none" placeholder="Indonesia" />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase tracking-widest text-on-surface-variant ml-2">Postal Code</label>
              <input type="text" value={formData.postal_code} onChange={(e) => setFormData({...formData, postal_code: e.target.value})} className="w-full bg-background rounded-2xl px-6 py-4 text-on-surface ghost-border outline-none" placeholder="12345" />
            </div>
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-black uppercase tracking-widest text-on-surface-variant ml-2">Phone Number</label>
            <div className="flex gap-3 h-[58px]">
              <div className="relative w-[60px] shrink-0">
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10">
                  <span className="text-[11px] font-black text-xl italic text-on-surface/40 tracking-tighter">{phonePrefix}</span>
                </div>
                <div className="absolute inset-0 rounded-2xl bg-background ghost-border pointer-events-none opacity-50 z-0" />
              </div>
              <input 
                type="tel" 
                value={formData.phone_number} 
                onChange={(e) => setFormData({...formData, phone_number: e.target.value})} 
                className="flex-1 min-w-0 bg-background rounded-2xl px-5 text-base font-black italic tracking-wide ghost-border focus:outline-none focus:bg-surface-container-highest transition-all text-on-surface placeholder:text-on-surface-variant/20" 
                placeholder="8123456789" 
              />
            </div>
          </div>
        </div>
      </section>

      {/* Email Marketing Preferences */}
      <section className="bg-surface-container-low p-8 rounded-[3rem] ghost-border shadow-ambient space-y-6">
        <div className="flex items-center gap-4">
          <div className="size-10 bg-primary/10 rounded-xl flex items-center justify-center">
            <span className="material-symbols-outlined text-primary text-xl">mail</span>
          </div>
          <div className="flex flex-col">
            <h3 className="text-lg font-black text-on-surface font-heading italic tracking-tight">Marketing Preferences</h3>
            <p className="text-[8px] font-bold text-on-surface-variant/40 uppercase tracking-[0.2em]">Manage your notifications</p>
          </div>
        </div>

        <div className="bg-background rounded-[2rem] p-6 ghost-border flex items-center justify-between group">
          <div className="space-y-1">
            <p className="text-xs font-black text-on-surface italic">Marketing Emails</p>
            <p className="text-[9px] text-on-surface-variant/60 font-bold max-w-[200px]">Receive promotional emails, product updates, and special offers from MiLog.</p>
          </div>
          <button 
            onClick={() => setFormData({...formData, marketing_emails: !formData.marketing_emails})}
            className={`relative w-14 h-8 rounded-full transition-all duration-500 ${formData.marketing_emails ? 'bg-primary shadow-[0_0_15px_rgba(255,175,215,0.4)]' : 'bg-surface-container-highest ghost-border'}`}
          >
            <div className={`absolute top-1 size-6 rounded-full bg-white transition-all duration-500 shadow-md ${formData.marketing_emails ? 'left-7' : 'left-1'}`} />
          </button>
        </div>
      </section>

      {/* Target Macros Section */}
      <section className="bg-surface-container-low p-10 rounded-[4rem] ghost-border space-y-10 shadow-ambient">
        <div className="flex justify-between items-end">
          <div className="space-y-2">
            <span className="text-[10px] font-black tracking-[0.4em] uppercase text-on-surface-variant italic block opacity-40">Nutrition Plan</span>
            <h3 className="text-3xl font-black text-on-surface font-heading italic tracking-tighter">Daily Goals</h3>
          </div>
        </div>
        
        <div className="space-y-8">
          <MacroProgress label="Protein" percent={40} weight={`${Math.round(computedMetrics.tdee * 0.4 / 4)}g`} color="bg-primary" />
          <MacroProgress label="Carbohydrates" percent={35} weight={`${Math.round(computedMetrics.tdee * 0.35 / 4)}g`} color="bg-secondary" />
          <MacroProgress label="Fats" percent={25} weight={`${Math.round(computedMetrics.tdee * 0.25 / 9)}g`} color="bg-tertiary" />
        </div>
      </section>

      {/* Action Suite */}
      <div className="flex flex-col gap-6 pt-6">
        <button 
          onClick={handleSave}
          disabled={isSaving || !hasChanges}
          className="w-full bg-primary text-on-primary font-black py-7 rounded-[2.5rem] shadow-[0_15px_35px_rgba(255,175,215,0.4)] active:scale-[0.98] transition-all text-sm tracking-[0.4em] uppercase flex items-center justify-center gap-4 disabled:opacity-30 disabled:grayscale disabled:scale-95 disabled:shadow-none"
        >
          {isSaving ? (
            <div className="size-6 border-4 border-on-primary border-t-transparent rounded-full animate-spin" />
          ) : (
            <>
              <span className="material-symbols-outlined font-black text-3xl">sync_saved_locally</span>
              Save Profile
            </>
          )}
        </button>
        
        {user?.subscription_tier !== 'premium' && (
          <button 
            onClick={() => router.push('/premium')}
            className="w-full bg-gradient-to-r from-primary/20 to-secondary/20 text-primary font-black py-6 rounded-[2.5rem] ghost-border active:scale-[0.98] transition-all text-[10px] tracking-[0.4em] uppercase flex items-center justify-center gap-3"
          >
            <span className="material-symbols-outlined font-black text-xl fill-[1]">workspace_premium</span>
            Upgrade to Premium
          </button>
        )}
      </div>

      <SuccessModal 
        isOpen={showSuccess}
        message="Profile Saved"
        subMessage="Updating your information..."
      />
    </div>
  );
}

function MetricCard({ label, value, unit, icon, color, bg, border }: any) {
  return (
    <div className={`${bg} p-8 rounded-[3rem] ${border ? 'ghost-border shadow-ambient' : ''} relative overflow-hidden group transition-all`}>
      <div className="absolute top-6 right-6 opacity-[0.05] group-hover:opacity-10 transition-opacity">
        <span className="material-symbols-outlined text-5xl italic fill-[1]">{icon}</span>
      </div>
      <span className={`text-[10px] font-black tracking-[0.3em] uppercase ${color} block mb-2 opacity-50 font-body italic`}>{label}</span>
      <div className="text-4xl font-black text-on-surface font-heading italic tracking-tighter leading-none tabular-nums">{value || '---'}</div>
      <div className="text-[10px] text-on-surface-variant mt-3 font-bold uppercase tracking-[0.2em] opacity-40">{unit}</div>
    </div>
  );
}

function MacroProgress({ label, percent, weight, color }: { label: string, percent: number, weight: string, color: string }) {
  return (
    <div className="space-y-4">
      <div className="flex justify-between items-end px-1">
        <span className="text-[11px] font-black text-on-surface-variant uppercase tracking-[0.3em] font-body italic opacity-60">{label}</span>
        <span className="text-[12px] font-black text-on-surface font-heading italic">{weight} • {percent}%</span>
      </div>
      <div className="h-3 w-full bg-background/50 rounded-full overflow-hidden ghost-border p-0.5">
        <div 
          className={`h-full ${color} rounded-full transition-all duration-1000 ease-out shadow-[0_0_15px_rgba(255,175,215,0.3)]`}
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}
