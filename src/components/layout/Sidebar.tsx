import { NavLink, useNavigate } from 'react-router-dom';
import { Leaf, Loader2, LogOut, PawPrint, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { cn } from '@/lib/utils';
import { BRAND, NAV_ITEMS } from './navigation';
import { useAuth } from '@/features/auth/AuthProvider';

export function Sidebar() {
  const { signOut } = useAuth();
  const navigate = useNavigate();
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [logoutError, setLogoutError] = useState(false);

  async function handleLogout() {
    if (isSigningOut) return;
    setIsSigningOut(true);
    setLogoutError(false);
    try {
      await signOut();
      navigate('/login', { replace: true });
    } catch (cause) {
      console.error('sign out failed', cause);
      setLogoutError(true);
      setIsSigningOut(false);
    }
  }
  return (
    <aside className="flex h-full w-[248px] flex-col border-r border-border bg-card">
      <div className="px-6 pb-8 pt-7">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-[12px] bg-primary text-background"><PawPrint className="h-5 w-5" aria-hidden="true" /></div>
          <div><p className="font-display text-lg font-semibold leading-tight tracking-[-0.03em] text-primary">{BRAND.name}</p><p className="mt-0.5 text-[10px] font-semibold uppercase tracking-[0.13em] text-muted-foreground">Pet care, made calmer</p></div>
        </div>
      </div>

      <div className="px-6 pb-3 text-xs font-semibold uppercase tracking-[0.16em] text-foreground/60">Your home</div>
      <nav aria-label="Main navigation" className="flex-1 space-y-1 px-3">
        {NAV_ITEMS.map((item) => <NavLink key={item.to} to={item.to} className={({ isActive }) => cn('group flex items-center gap-3 rounded-[10px] px-3 py-2.5 text-sm font-medium transition-all duration-200 ease-calm', isActive ? 'bg-primary text-primary-foreground shadow-card' : 'text-foreground/70 hover:bg-secondary/10 hover:text-foreground')}><item.icon className="h-[17px] w-[17px] shrink-0" aria-hidden="true" />{item.label}{item.label === 'AI Care Planner' ? <Sparkles className="ml-auto h-3.5 w-3.5 opacity-60" aria-hidden="true" /> : null}</NavLink>)}
      </nav>

      <div className="mx-4 mb-5 rounded-[1rem] bg-secondary/15 p-4"><div className="flex items-center gap-2 text-primary"><Leaf className="h-4 w-4" aria-hidden="true" /><span className="text-xs font-semibold">A calmer day starts small.</span></div><p className="mt-2 text-xs leading-5 text-muted-foreground">Keep the care that matters close, and let the rest feel lighter.</p></div>
      <div className="border-t border-border px-5 py-4"><div className="flex items-center justify-between gap-3"><p className="text-sm text-muted-foreground">{logoutError ? 'Sign out failed. Try again.' : BRAND.tagline}</p><button type="button" onClick={handleLogout} disabled={isSigningOut} className="inline-flex min-h-[40px] shrink-0 items-center gap-2 rounded-full px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary/10 hover:text-foreground disabled:cursor-wait disabled:opacity-60" aria-label="Sign out">{isSigningOut ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <LogOut className="h-4 w-4" aria-hidden="true" />} <span>{isSigningOut ? 'Signing out…' : 'Sign out'}</span></button></div></div>
    </aside>
  );
}
