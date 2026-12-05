import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Leaf } from 'lucide-react';

interface AuthLayoutProps {
  children: ReactNode;
}

/** Shared centered card layout for the auth screens, in the Botanical Calm style. */
export function AuthLayout({ children }: AuthLayoutProps) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-10">
      <div className="w-full max-w-md">
        <div className="rounded-3xl border border-border bg-card p-6 shadow-card sm:p-8">
          {children}
        </div>
        <p className="mt-6 text-center text-sm text-foreground/60">
          <Link to="/" className="inline-flex items-center gap-1.5 font-medium text-primary underline-offset-4 hover:underline">
            <Leaf className="h-4 w-4" aria-hidden="true" />
            Back to the Pawly home page
          </Link>
        </p>
      </div>
    </div>
  );
}
