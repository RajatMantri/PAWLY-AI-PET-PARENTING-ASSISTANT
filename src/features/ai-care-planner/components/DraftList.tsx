import { useState } from 'react';
import { FileText, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import type { CarePlanRow } from '../types';
import { useDeleteDraft } from '../hooks/usePlanner';

interface DraftListProps {
  petId: string;
  drafts: CarePlanRow[];
  onResume: (draft: CarePlanRow) => void;
  disabled?: boolean;
}

export function DraftList({ petId, drafts, onResume, disabled }: DraftListProps) {
  const remove = useDeleteDraft();
  const [pendingId, setPendingId] = useState<string | null>(null);

  if (drafts.length === 0) return null;

  return (
    <section className="space-y-3">
      <h3 className="font-display text-lg font-semibold tracking-[-0.02em] text-foreground">
        Saved drafts
      </h3>
      <ul className="space-y-2">
        {drafts.map((draft) => (
          <li
            key={draft.id}
            className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-border bg-card px-4 py-3"
          >
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-secondary/20">
                <FileText className="h-4 w-4 text-primary" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-foreground">
                  {draft.plan_title}
                </p>
                <p className="text-xs text-muted-foreground">
                  Saved {new Date(draft.created_at).toLocaleString()} ·{' '}
                  {draft.items.length} task{draft.items.length === 1 ? '' : 's'}
                </p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={disabled}
                onClick={() => onResume(draft)}
                className="min-h-[44px] rounded-full px-4"
              >
                Resume
              </Button>
              <ConfirmDialog
                trigger={
                  <Button
                    type="button"
                    variant="ghost"
                    disabled={disabled || remove.isPending}
                    aria-label={`Delete draft ${draft.plan_title}`}
                    className="min-h-[44px] w-11 rounded-full px-0 text-destructive hover:bg-destructive/10 hover:text-destructive"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </Button>
                }
                title="Delete this draft?"
                description={`“${draft.plan_title}” will be removed. Tasks already activated are not affected.`}
                confirmLabel="Delete draft"
                onConfirm={() => remove.mutate({ planId: draft.id, petId })}
              />
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
