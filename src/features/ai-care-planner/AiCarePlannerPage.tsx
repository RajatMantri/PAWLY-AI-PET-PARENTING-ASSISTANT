import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ListChecks, PawPrint, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/shared/EmptyState';
import { ErrorState } from '@/components/shared/ErrorState';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { usePets } from '@/features/pets/hooks';
import {
  useActivatePlan,
  useDeleteDraft,
  useDrafts,
  useGeneratePlan,
  useSaveDraft,
} from './hooks/usePlanner';
import type { GeneratedPlan } from './schemas';
import type { CarePlanRow, PlannerError } from './types';
import { PlannerForm } from './components/PlannerForm';
import { PlanReview } from './components/PlanReview';
import { DraftList } from './components/DraftList';

interface ReviewState {
  planId: string | null;
  petId: string;
  instructionText: string;
  preferences: string;
  plan: GeneratedPlan;
}

const EMPTY_FORM = { petId: '', instructions: '', preferences: '' };

export function AiCarePlannerPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { data: pets, isPending: petsPending, isError: petsError, refetch: refetchPets } = usePets();
  const generate = useGeneratePlan();
  const saveDraft = useSaveDraft();
  const activate = useActivatePlan();
  const removeDraft = useDeleteDraft();

  const [form, setForm] = useState(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState<{ petId?: string; instructions?: string; preferences?: string }>({});
  const [review, setReview] = useState<ReviewState | null>(null);
  const [confirm, setConfirm] = useState<'discard' | 'regenerate' | 'pet-change' | null>(null);
  const [nextPetId, setNextPetId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [activation, setActivation] = useState<{ inserted: number; skipped: number } | null>(null);

  const petId = form.petId;
  const draftsQuery = useDrafts(petId);
  const drafts = useMemo(() => draftsQuery.data ?? [], [draftsQuery.data]);

  // Preselect the pet from ?petId= once pets have loaded.
  useEffect(() => {
    const urlPetId = searchParams.get('petId');
    if (!urlPetId || petId) return;
    const exists = (pets ?? []).some((pet) => pet.id === urlPetId);
    if (exists) setForm((prev) => ({ ...prev, petId: urlPetId }));
    const rest = new URLSearchParams(searchParams);
    rest.delete('petId');
    setSearchParams(rest, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pets, searchParams]);

  const dirty =
    review !== null &&
    (review.plan.items.some((item) => item.needsReview) || true);

  function hasUnsavedWork(): boolean {
    return review !== null;
  }

  function handleGenerate() {
    setActionError(null);
    setActivation(null);
    generate.mutate(
      { petId: form.petId, instructions: form.instructions.trim(), preferences: form.preferences.trim() },
      {
        onSuccess: (plan) => {
          setReview({
            planId: null,
            petId: form.petId,
            instructionText: form.instructions.trim(),
            preferences: form.preferences.trim(),
            plan,
          });
          window.scrollTo({ top: 0, behavior: 'smooth' });
        },
        onError: (error) =>
          setActionError((error as PlannerError).message ?? 'Something went wrong. Please try again.'),
      },
    );
  }

  function handleSaveDraft() {
    if (!review) return;
    setActionError(null);
    saveDraft.mutate(
      {
        planId: review.planId,
        petId: review.petId,
        instructionText: review.instructionText,
        preferences: review.preferences,
        plan: review.plan,
      },
      {
        onSuccess: (planId) => {
          setReview({ ...review, planId });
          draftsQuery.refetch();
        },
        onError: () => setActionError('We could not save the draft. Please try again.'),
      },
    );
  }

  function handleActivate() {
    if (!review) return;
    setActionError(null);
    activate.mutate(
      {
        planId: review.planId,
        petId: review.petId,
        instructionText: review.instructionText,
        preferences: review.preferences,
        plan: review.plan,
      },
      {
        onSuccess: (result) => {
          setActivation(result);
          setReview(null);
          setForm(EMPTY_FORM);
          draftsQuery.refetch();
          window.scrollTo({ top: 0, behavior: 'smooth' });
        },
        onError: (error) =>
          setActionError((error as PlannerError).message ?? 'We could not activate the plan. Please try again.'),
      },
    );
  }

  function discardReview() {
    setReview(null);
    setActionError(null);
  }

  function handlePetChange(petId: string) {
    if (hasUnsavedWork()) {
      setNextPetId(petId);
      setConfirm('pet-change');
      return;
    }
    setForm((prev) => ({ ...prev, petId }));
  }

  function handleResume(draft: CarePlanRow) {
    setReview({
      planId: draft.id,
      petId: draft.pet_id,
      instructionText: draft.instruction_text,
      preferences: draft.preferences ?? '',
      plan: {
        planTitle: draft.plan_title,
        summary: draft.summary ?? '',
        items: draft.items,
        notAdded: [],
      },
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleDeleteDraft(draft: CarePlanRow) {
    removeDraft.mutate({ planId: draft.id, petId: draft.pet_id });
  }

  if (petsPending) {
    return (
      <div className="mx-auto max-w-3xl space-y-4 px-4 py-10 sm:px-6">
        <div className="h-8 w-64 animate-pulse rounded-lg bg-secondary/40" />
        <div className="h-64 animate-pulse rounded-card bg-secondary/20" />
      </div>
    );
  }

  if (petsError) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <ErrorState
          title="We could not load your pets"
          description="Check your connection and try again."
          onRetry={() => refetchPets()}
        />
      </div>
    );
  }

  if (!pets || pets.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <EmptyState
          icon={PawPrint}
          title="Add a pet first"
          description="The care planner builds a routine for one of your pets. Add a pet to get started."
          actionLabel="Add a pet"
          actionTo="/app/pets/new"
        />
      </div>
    );
  }

  const running = generate.isPending;

  return (
    <div className="mx-auto max-w-3xl space-y-10 px-4 py-10 sm:px-6">
      <header className="space-y-1">
        <h1 className="font-display text-3xl font-semibold tracking-[-0.02em] text-foreground">
          Your pet's care, made simpler.
        </h1>
        <p className="text-sm text-muted-foreground">
          Tell Pawly what your pet needs. We'll turn your instructions into an organised
          care routine.
        </p>
      </header>

      {activation ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-success/40 bg-success/10 p-4">
          <p className="text-sm font-medium text-foreground">
            Added {activation.inserted} task{activation.inserted === 1 ? '' : 's'}.{' '}
            {activation.skipped} {activation.skipped === 1 ? 'was' : 'were'} already there.
          </p>
          <Button asChild variant="outline" className="min-h-[44px] rounded-full">
            <Link to="/app/care">
              <ListChecks className="h-4 w-4" aria-hidden="true" />
              Go to daily checklist
            </Link>
          </Button>
        </div>
      ) : null}

      {actionError ? (
        <div
          role="alert"
          className="rounded-card border border-destructive/30 bg-destructive/5 p-4"
        >
          <p className="text-sm font-medium text-destructive">{actionError}</p>
        </div>
      ) : null}

      {review ? (
        <section className="space-y-6" aria-label="Review plan">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-accent" aria-hidden="true" />
            <h2 className="font-display text-xl font-semibold tracking-[-0.02em] text-foreground">
              Review your plan
            </h2>
          </div>
          <PlanReview plan={review.plan} onChange={(plan) => setReview({ ...review, plan })} />
          <div className="flex flex-wrap gap-3">
            <Button
              type="button"
              onClick={handleActivate}
              disabled={activate.isPending || saveDraft.isPending}
              className="min-h-[48px] min-w-[160px] rounded-full"
            >
              {activate.isPending ? 'Activating…' : 'Activate plan'}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={handleSaveDraft}
              disabled={activate.isPending || saveDraft.isPending}
              className="min-h-[48px] rounded-full"
            >
              {saveDraft.isPending ? 'Saving…' : 'Save draft'}
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={() => setConfirm('discard')}
              disabled={activate.isPending || saveDraft.isPending}
              className="min-h-[48px] rounded-full"
            >
              Discard
            </Button>
          </div>
          {review.planId ? (
            <p className="text-xs text-muted-foreground">Draft saved. You can safely leave this page.</p>
          ) : (
            <p className="text-xs text-muted-foreground">
              Nothing is saved yet — use “Save draft” to keep it.
            </p>
          )}
        </section>
      ) : (
        <section className="space-y-6" aria-label="Describe your pet's care">
          <PlannerForm
            values={form}
            errors={formErrors}
            onChange={(next) => setForm(next)}
            onSubmit={handleGenerate}
            running={running}
          />
          {running ? (
            <p className="rounded-card bg-secondary/10 p-4 text-sm text-muted-foreground" role="status">
              Creating your plan. This can take up to 30 seconds.
            </p>
          ) : null}
          <DraftList petId={petId} drafts={drafts} onResume={handleResume} disabled={running} />
        </section>
      )}

      <ConfirmDialog
        trigger={<span hidden aria-hidden="true" />}
        title="Discard this plan?"
        description="Your plan has not been saved. Discarding writes nothing — the text you typed stays on the form."
        confirmLabel="Discard plan"
        onConfirm={discardReview}
      />
    </div>
  );
}
