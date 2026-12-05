import { ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Bell, CircleUserRound, Leaf } from 'lucide-react';
import { useAuth } from '@/features/auth/AuthProvider';
import { NAV_ITEMS } from './navigation';

export function Topbar({ actions }: { actions?: ReactNode }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { signOut } = useAuth();
  const current = NAV_ITEMS.find((item) => item.to === pathname);

  async function handleLogout() {
    try {
      await signOut();
      navigate('/login', { replace: true });
    } catch (cause) {
      console.error('sign out failed', cause);
    }
  }

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-background/90 backdrop-blur-xl">
      <div className="flex min-h-16 items-center justify-between gap-4 px-4 py-2 sm:px-6 lg:px-10">
        <div className="flex min-w-0 items-center gap-3"><div className="hidden h-8 w-8 items-center justify-center rounded-full bg-secondary/20 text-primary sm:flex"><Leaf className="h-4 w-4" aria-hidden="true" /></div><div className="min-w-0"><p className="truncate text-sm text-foreground/60">Your care space</p><h1 className="truncate font-display text-lg font-semibold tracking-[-0.02em] text-primary">{current?.label ?? 'Pawly'}</h1></div></div>
        <div className="flex items-center gap-1 sm:gap-3">{actions}<button type="button" aria-label="View notifications" className="hidden h-10 w-10 items-center justify-center rounded-full text-foreground/70 transition-colors hover:bg-secondary/10 hover:text-foreground sm:inline-flex"><Bell className="h-[18px] w-[18px]" aria-hidden="true" /></button><button type="button" onClick={handleLogout} aria-label="Sign out" title="Sign out" className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-card text-muted-foreground shadow-card transition-colors hover:text-foreground"><CircleUserRound className="h-6 w-6" aria-hidden="true" /></button></div>
      </div>
    </header>
  );
}
