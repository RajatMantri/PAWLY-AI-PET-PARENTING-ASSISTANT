import { Wrench } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { EmptyState } from '@/components/shared/EmptyState';

interface PlaceholderPageProps {
  title: string;
  description: string;
}

/** Temporary shell demonstration page; replaced as features land in later phases. */
export function PlaceholderPage({ title, description }: PlaceholderPageProps) {
  return (
    <AppShell>
      <EmptyState
        icon={Wrench}
        title={title}
        description={description}
        actionLabel="Back to dashboard"
        actionTo="/app/dashboard"
      />
    </AppShell>
  );
}
