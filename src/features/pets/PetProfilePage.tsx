import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Cat,
  Dog,
  Loader2,
  Pencil,
  PawPrint,
  Trash2,
} from 'lucide-react';
import { useArchivePet, usePet, usePetPhotoUrl } from './hooks';
import {
  ACTIVITY_LABELS,
  petAgeLabel,
  SEX_LABELS,
  SPECIES_LABELS,
  type Pet,
} from './types';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-1 rounded-xl bg-secondary/10 px-4 py-3">
      <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </span>
      <span className="text-sm font-medium text-foreground">{value}</span>
    </div>
  );
}

function PetAvatar({ pet, className }: { pet: Pet; className?: string }) {
  const { data: photoUrl, isPending } = usePetPhotoUrl(pet.photo_path);

  return (
    <div
      className={
        className ??
        'flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-secondary/30'
      }
    >
      {photoUrl ? (
        <img
          src={photoUrl}
          alt={`Photo of ${pet.name}`}
          className="h-full w-full object-cover"
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center">
          {isPending ? null : pet.species === 'cat' ? (
            <Cat className="h-10 w-10 text-muted-foreground" aria-hidden="true" />
          ) : pet.species === 'dog' ? (
            <Dog className="h-10 w-10 text-muted-foreground" aria-hidden="true" />
          ) : (
            <PawPrint className="h-10 w-10 text-muted-foreground" aria-hidden="true" />
          )}
        </div>
      )}
    </div>
  );
}

export function PetProfilePage() {
  const { petId } = useParams<{ petId: string }>();
  const navigate = useNavigate();
  const { data: pet, isPending, isError } = usePet(petId ?? '');
  const archivePet = useArchivePet();
  const [confirmOpen, setConfirmOpen] = useState(false);

  if (isPending) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <div className="h-8 w-32 animate-pulse rounded-lg bg-secondary/40" />
        <div className="mt-6 h-40 animate-pulse rounded-2xl bg-secondary/20" />
        <div className="mt-4 h-28 animate-pulse rounded-2xl bg-secondary/20" />
      </div>
    );
  }

  if (isError || !pet) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <h1 className="font-display text-3xl font-semibold tracking-[-0.02em] text-foreground">
          Pet not found
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          This pet may have been archived or doesn't belong to your account.
        </p>
        <Link
          to="/app/pets"
          className="mt-6 inline-flex min-h-[44px] items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
        >
          Back to My Pets
        </Link>
      </div>
    );
  }

  async function handleArchive() {
    if (!pet) return;
    await archivePet.mutateAsync(pet.id);
    navigate('/app/pets', { replace: true });
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <Link
        to="/app/pets"
        className="inline-flex min-h-[44px] items-center gap-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to My Pets
      </Link>

      <div className="mt-6 flex flex-col gap-6 sm:flex-row sm:items-center">
        <PetAvatar pet={pet} />
        <div className="min-w-0 flex-1">
          <h1 className="font-display text-3xl font-semibold tracking-[-0.02em] text-foreground">
            {pet.name}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {SPECIES_LABELS[pet.species]}
            {pet.breed ? ` · ${pet.breed}` : ''} · {petAgeLabel(pet.birth_date)} old
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button asChild className="min-h-[40px] rounded-full">
              <Link to={`/app/pets/${pet.id}/edit`}>
                <Pencil className="h-4 w-4" aria-hidden="true" />
                Edit profile
              </Link>
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => setConfirmOpen(true)}
              className="min-h-[40px] rounded-full text-destructive hover:bg-destructive/10 hover:text-destructive"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              Archive
            </Button>
          </div>
        </div>
      </div>

      <section className="mt-10">
        <h2 className="font-display text-lg font-semibold tracking-[-0.02em] text-foreground">
          Details
        </h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <DetailRow label="Species" value={SPECIES_LABELS[pet.species]} />
          <DetailRow label="Sex" value={SEX_LABELS[pet.sex]} />
          <DetailRow label="Birth date" value={pet.birth_date} />
          <DetailRow
            label="Weight"
            value={pet.weight_kg != null ? `${pet.weight_kg} kg` : 'Not set'}
          />
          <DetailRow label="Activity level" value={ACTIVITY_LABELS[pet.activity_level]} />
          <DetailRow label="Breed" value={pet.breed || 'Not set'} />
        </div>
      </section>

      {pet.notes ? (
        <section className="mt-8">
          <h2 className="font-display text-lg font-semibold tracking-[-0.02em] text-foreground">
            Notes
          </h2>
          <p className="mt-3 whitespace-pre-wrap rounded-2xl border border-border bg-card p-5 text-sm leading-relaxed text-foreground">
            {pet.notes}
          </p>
        </section>
      ) : null}

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent className="max-w-md rounded-2xl">
          <DialogHeader>
            <DialogTitle>Archive {pet.name}?</DialogTitle>
            <DialogDescription>
              Their profile will be hidden from your pets list. Nothing is deleted
              permanently — you can contact support to restore an archived pet.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-3 sm:flex-row-reverse">
            <Button
              type="button"
              variant="destructive"
              onClick={handleArchive}
              disabled={archivePet.isPending}
              className="min-h-[44px] rounded-full"
            >
              {archivePet.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Archiving…
                </>
              ) : (
                'Archive pet'
              )}
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={() => setConfirmOpen(false)}
              className="min-h-[44px] rounded-full"
            >
              Cancel
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
