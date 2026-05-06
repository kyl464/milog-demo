import { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { getRank } from '@/lib/utils';
import { usePwa } from '@/contexts/PwaContext';
import { ComingSoonModal } from '@/components/modals/ComingSoonModal';

export function TopBarMobile() {
  const { user, logout } = useAuth();
  const { isInstallable, installApp, isStandalone } = usePwa();
  const router = useRouter();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isComingSoonOpen, setIsComingSoonOpen] = useState(false);
  const [activeFeature, setActiveFeature] = useState('');

  const menuItems = [
    { label: 'Profile', icon: 'person', href: '/profile' },
    { label: 'Shop', icon: 'shopping_cart', href: '/shop', comingSoon: true },
    { label: 'Settings', icon: 'settings', href: '/settings', comingSoon: true },
  ];

  const handleMenuClick = (item: any) => {
    if (item.comingSoon) {
      setActiveFeature(item.label);
      setIsComingSoonOpen(true);
      return;
    }
    setIsMenuOpen(false);
    router.push(item.href);
  };

  const handleLogout = async () => {
    await logout();
    router.push('/');
  };

  const currentRank = user ? getRank(user.level) : 'Novice';

  return (
    <>
      <header className="fixed top-0 left-0 w-full h-[calc(4.5rem+env(safe-area-inset-top))] pt-[env(safe-area-inset-top)] flex justify-between items-center px-6 bg-background/80 backdrop-blur-2xl z-[100] border-b border-white/5 shadow-[0_12px_32px_rgba(0,0,0,0.5)]">
        <div 
          className="flex items-center gap-3 active:scale-95 transition-transform cursor-pointer group"
          onClick={() => router.push('/dashboard')}
        >
          <div className="size-10 bg-surface-container-low rounded-xl flex items-center justify-center ghost-border group-hover:bg-surface-container-high transition-colors overflow-hidden">
            <img src="/logo.png" alt="Milog Logo" className="size-7 object-contain" />
          </div>
          <div className="flex flex-col">
            <h1 className="text-primary font-black text-2xl tracking-tighter leading-none italic font-heading">MiLog</h1>
          </div>
        </div>
        
        <div className="flex items-center gap-3">

          
          {/* Coin Display */}
          <div className="flex items-center gap-2 bg-secondary/10 px-3 py-1.5 rounded-full border border-secondary/20 shadow-inner">
            <span className="material-symbols-outlined text-secondary text-sm fill-[1]">monetization_on</span>
            <span className="text-[11px] font-black text-secondary tabular-nums opacity-80">{user?.coins || 0}</span>
          </div>

          <button 
            onClick={() => setIsMenuOpen(true)}
            className="size-11 rounded-xl bg-surface-container-high ghost-border flex items-center justify-center active:scale-90 transition-all hover:bg-surface-container-highest"
          >
            <span className="material-symbols-outlined text-on-surface font-black text-2xl">menu</span>
          </button>
        </div>
      </header>

      {/* Hamburger Menu Overlay */}
      {isMenuOpen && (
        <div className="fixed inset-0 z-[200] flex justify-end">
          <div 
            className="absolute inset-0 bg-background/80 backdrop-blur-md animate-in fade-in duration-300"
            onClick={() => setIsMenuOpen(false)}
          />
          <div className="relative w-72 h-full bg-surface-container border-l border-white/10 shadow-[-20px_0_50px_rgba(0,0,0,0.5)] flex flex-col p-8 animate-in slide-in-from-right duration-500">

            {/* User Profile Summary */}
            <div className="flex items-center gap-4 mb-12 p-2 rounded-2xl bg-white/5 border border-white/5">
              <div className="size-14 rounded-full overflow-hidden ghost-border p-1 bg-surface-container-high">
                {user?.avatar_url ? (
                  <img src={user.avatar_url} alt="Profile" className="w-full h-full object-cover rounded-full" />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-secondary/30 to-primary/30 flex items-center justify-center text-lg font-black text-on-surface italic font-heading">
                    {user?.first_name?.charAt(0).toUpperCase() || user?.last_name?.charAt(0).toUpperCase() || 'M'}
                  </div>
                )}
              </div>
              <div className="flex-grow min-w-0">
                <h4 className="text-on-surface font-black truncate italic leading-none">
                  {user?.first_name} <span className="text-primary not-italic">{user?.last_name}</span>
                </h4>
                <div className="flex items-center gap-2 mt-1">
                  <p className="text-[9px] text-on-surface-variant font-bold uppercase tracking-widest opacity-40">Rank: {currentRank}</p>
                  {user?.subscription_tier === 'premium' ? (
                    <span className="text-[8px] font-black bg-primary/10 text-primary px-2 py-0.5 rounded-full uppercase tracking-widest border border-primary/20">Pro</span>
                  ) : (
                    <span className="text-[8px] font-black bg-white/10 text-white/40 px-2 py-0.5 rounded-full uppercase tracking-widest">Free</span>
                  )}
                </div>
              </div>
            </div>

            {/* Menu Links */}
            <div className="flex-grow space-y-2">
              {menuItems.map((item) => (
                <button 
                  key={item.href}
                  onClick={() => handleMenuClick(item)}
                  className="w-full flex items-center gap-4 p-4 rounded-2xl hover:bg-primary/10 text-on-surface-variant hover:text-primary transition-all group font-body"
                >
                  <span className="material-symbols-outlined text-2xl group-hover:scale-110 transition-transform">{item.icon}</span>
                  <span className="text-sm font-black uppercase tracking-[0.2em]">{item.label}</span>
                </button>
              ))}

              {user?.subscription_tier !== 'premium' && (
                <Link 
                  href="/premium"
                  onClick={() => setIsMenuOpen(false)}
                  className="flex items-center gap-4 p-4 rounded-2xl bg-primary/5 text-primary border border-primary/10 transition-all hover:bg-primary/10 group font-body"
                >
                  <span className="material-symbols-outlined text-2xl fill-[1] group-hover:scale-110 transition-transform">workspace_premium</span>
                  <span className="text-sm font-black uppercase tracking-[0.2em]">Go Premium</span>
                </Link>
              )}

              {isInstallable && !isStandalone && (
                <button 
                  onClick={async () => {
                    await installApp();
                    setIsMenuOpen(false);
                  }}
                  className="w-full flex items-center gap-4 p-4 rounded-2xl bg-secondary/10 text-secondary border border-secondary/10 transition-all hover:bg-secondary/15 group font-body"
                >
                  <span className="material-symbols-outlined text-2xl group-hover:scale-110 transition-transform">download_for_offline</span>
                  <span className="text-sm font-black uppercase tracking-[0.2em]">Install App</span>
                </button>
              )}
            </div>

            {/* Logout Footer */}
            <div className="mt-auto pt-8 border-t border-white/5">
              <button 
                onClick={handleLogout}
                className="w-full flex items-center justify-center gap-3 p-5 rounded-2xl bg-error/10 text-error font-black uppercase tracking-widest text-[9px] hover:bg-error/20 active:scale-95 transition-all"
              >
                <span className="material-symbols-outlined text-sm">logout</span>
                Logout
              </button>
            </div>
          </div>
        </div>
      )}

      <ComingSoonModal 
        isOpen={isComingSoonOpen}
        onClose={() => setIsComingSoonOpen(false)}
        featureName={activeFeature}
      />
    </>
  );
}

