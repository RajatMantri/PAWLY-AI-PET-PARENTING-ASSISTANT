import { Link } from 'react-router-dom';
import { Cat, Dog, PawPrint, Plus, Sparkles } from 'lucide-react';
import { usePetPhotoUrl, usePets } from './hooks';
import { petAgeLabel, SPECIES_LABELS, type Pet } from './types';
import { cn } from '@/lib/utils';

function PetCard({ pet }: { pet: Pet }) {
  const { data: photoUrl, isPending } = usePetPhotoUrl(pet.photo_path);

  return (
    <Link
      to={`/app/pets/${pet.id}`}
      className="group flex items-center gap-4 rounded-2xl border border-border bg-card p-4 shadow-xs transition-all duration-200 ease-calm hover:-translate-y-0.5 hover:shadow-md sm:p-5"
    >
      <div className="relative flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-secondary/30">
        {photoUrl ? (
          <img
            src={photoUrl}
            alt={`Photo of ${pet.name}`}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center">
            {isPending ? null : pet.species === 'cat' ? (
              <Cat className="h-7 w-7 text-muted-foreground" aria-hidden="true" />
            ) : pet.species === 'dog' ? (
              <Dog className="h-7 w-7 text-muted-foreground" aria-hidden="true" />
            ) : (
              <PawPrint className="h-7 w-7 text-muted-foreground" aria-hidden="true" />
            )}
          </div>
        )}
      </div>

      <div className="min-w-0 flex-1">
        <p className="truncate font-display text-lg font-semibold tracking-[-0.02em] text-foreground">
          {pet.name}
        </p>
        <p className="mt-0.5 truncate text-sm text-muted-foreground">
          {SPECIES_LABELS[pet.species]}
          {pet.breed ? ` · ${pet.breed}` : ''}
        </p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          <span className="inline-flex items-center rounded-full bg-secondary/20 px-2.5 py-0.5 text-xs font-medium text-foreground/80">
            {petAgeLabel(pet.birth_date)}
          </span>
          {pet.weight_kg ? (
            <span className="inline-flex items-center rounded-full bg-secondary/20 px-2.5 py-0.5 text-xs font-medium text-foreground/80">
              {pet.weight_kg} kg
            </span>
          ) : null}
        </div>
      </div>
    </Link>
  );
}

export function MyPetsPage() {
  const { data: pets, isPending, isError, error } = usePets();

  if (isPending) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <div className="h-9 w-40 animate-pulse rounded-lg bg-secondary/40" />
        <div className="mt-6 space-y-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-24 animate-pulse rounded-2xl bg-secondary/20" />
          ))}
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <h1 className="font-display text-3xl font-semibold tracking-[-0.02em] text-foreground">
          My Pets
        </h1>
        <div className="mt-6 rounded-2xl border border-destructive/30 bg-destructive/5 p-6">
          <p className="text-sm font-medium text-destructive">
            We couldn't load your pets right now. Please try again in a moment.
          </p>
          {error instanceof Error && error.message ? (
            <p className="mt-2 text-xs text-muted-foreground">
              Details: {error.message}
            </p>
          ) : null}
        </div>
      </div>
    );
  }

  const hasPets = (pets?.length ?? 0) > 0;

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-[-0.02em] text-foreground">
            My Pets
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {hasPets
              ? `You're caring for ${pets?.length === 1 ? '1 pet' : `${pets?.length} pets`}.`
              : 'Every great care routine starts with a profile.'}
          </p>
        </div>
        <Link
          to="/app/pets/new"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground shadow-sm transition-colors duration-200 ease-calm hover:bg-primary/90"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add a pet
        </Link>
      </div>

      {hasPets ? (
        <div className={cn('mt-8 grid gap-3 sm:grid-cols-2')}>
          {pets?.map((pet) => <PetCard key={pet.id} pet={pet} />)}
        </div>
      ) : (
        <div className="mt-8 rounded-2xl border border-dashed border-border bg-card/60 px-6 py-14 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-secondary/20">
            <PawPrint className="h-7 w-7 text-muted-foreground" aria-hidden="true" />
          </div>
          <h2 className="mt-4 font-display text-xl font-semibold tracking-[-0.02em] text-foreground">
            No pets yet
          </h2>
          <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">
            Add your first pet and Pawly will tailor feeding, walks, and health
            records around them.
          </p>
          <Link
            to="/app/pets/new"
            className="mt-6 inline-flex min-h-[44px] items-center gap-2 rounded-full bg-primary px-6 py-2.5 text-sm font-medium text-primary-foreground shadow-sm transition-colors duration-200 ease-calm hover:bg-primary/90"
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            Add your first pet
          </Link>
        </div>
      )}
    </div>
  );
}
