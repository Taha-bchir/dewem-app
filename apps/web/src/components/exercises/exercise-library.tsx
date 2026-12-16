'use client';

import { Heart } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  Badge,
  EmptyState,
  PageHeader,
  Panel,
  inputClassName,
} from '@/components/dewem/primitives';
import { Button } from '@/components/ui/button';
import { exercises, muscleName, muscles } from '@/lib/demo/exercises';
import { useI18n } from '@/lib/demo/session';
import type {
  Difficulty,
  Equipment,
  MuscleGroup,
  MuscleId,
} from '@/lib/demo/types';
import { localize } from '@/lib/i18n';
import { cn } from '@/lib/utils';

const categories: MuscleGroup[] = [
  'chest',
  'back',
  'shoulders',
  'biceps',
  'triceps',
  'legs',
  'glutes',
  'core',
  'full_body',
  'cardio',
];
const difficulties: Difficulty[] = ['beginner', 'intermediate', 'advanced'];
const equipmentOptions: Equipment[] = [
  'dumbbells',
  'barbells',
  'machines',
  'bands',
  'bodyweight',
  'cable',
  'kettlebell',
];

export function ExerciseLibrary() {
  const { t, lang } = useI18n();
  const copy = t.member.exercises;
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<MuscleGroup | ''>('');
  const [difficulty, setDifficulty] = useState<Difficulty | ''>('');
  const [equipment, setEquipment] = useState<Equipment | ''>('');
  const [muscle, setMuscle] = useState<MuscleId | null>(null);
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [favorites, setFavorites] = useState<Set<string>>(() => new Set());
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const results = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return exercises.filter((exercise) => {
      if (!exercise.published) return false;
      if (
        needle &&
        !localize(exercise.name, lang).toLowerCase().includes(needle)
      )
        return false;
      if (category && exercise.category !== category) return false;
      if (difficulty && exercise.difficulty !== difficulty) return false;
      if (equipment && exercise.equipment !== equipment) return false;
      if (
        muscle &&
        !exercise.primaryMuscles.includes(muscle) &&
        !exercise.secondaryMuscles.includes(muscle)
      )
        return false;
      if (favoritesOnly && !favorites.has(exercise.id)) return false;
      return true;
    });
  }, [
    query,
    category,
    difficulty,
    equipment,
    muscle,
    favoritesOnly,
    favorites,
    lang,
  ]);

  const selected =
    results.find((exercise) => exercise.id === selectedId) ?? results[0];
  const related = selected
    ? results
        .filter(
          (exercise) =>
            exercise.id !== selected.id &&
            exercise.category === selected.category,
        )
        .slice(0, 3)
    : [];

  const toggleFavorite = (id: string) =>
    setFavorites((previous) => {
      const next = new Set(previous);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const toggleMuscle = (id: MuscleId) =>
    setMuscle((current) => (current === id ? null : id));

  const resetFilters = () => {
    setQuery('');
    setCategory('');
    setDifficulty('');
    setEquipment('');
    setMuscle(null);
    setFavoritesOnly(false);
  };

  return (
    <div className="grid gap-6">
      <PageHeader title={copy.title} description={copy.body} />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <div className="grid gap-4">
          <Panel>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="grid gap-1.5 sm:col-span-2">
                <label
                  htmlFor="exercise-search"
                  className="text-sm font-medium"
                >
                  {copy.searchLabel}
                </label>
                <input
                  id="exercise-search"
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder={t.common.searchPlaceholder}
                  className={inputClassName}
                />
              </div>
              <div className="grid gap-1.5">
                <label
                  htmlFor="filter-category"
                  className="text-sm font-medium"
                >
                  {copy.muscle}
                </label>
                <select
                  id="filter-category"
                  value={category}
                  onChange={(event) =>
                    setCategory(event.target.value as MuscleGroup | '')
                  }
                  className={inputClassName}
                >
                  <option value="">{t.common.all}</option>
                  {categories.map((item) => (
                    <option key={item} value={item}>
                      {copy.categories[item]}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid gap-1.5">
                <label
                  htmlFor="filter-equipment"
                  className="text-sm font-medium"
                >
                  {copy.equipment}
                </label>
                <select
                  id="filter-equipment"
                  value={equipment}
                  onChange={(event) =>
                    setEquipment(event.target.value as Equipment | '')
                  }
                  className={inputClassName}
                >
                  <option value="">{t.common.all}</option>
                  {equipmentOptions.map((item) => (
                    <option key={item} value={item}>
                      {copy.equipments[item]}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid gap-1.5">
                <label
                  htmlFor="filter-difficulty"
                  className="text-sm font-medium"
                >
                  {copy.difficulty}
                </label>
                <select
                  id="filter-difficulty"
                  value={difficulty}
                  onChange={(event) =>
                    setDifficulty(event.target.value as Difficulty | '')
                  }
                  className={inputClassName}
                >
                  <option value="">{t.common.all}</option>
                  {difficulties.map((item) => (
                    <option key={item} value={item}>
                      {copy.difficulties[item]}
                    </option>
                  ))}
                </select>
              </div>
              <label className="flex items-center gap-2 self-end text-sm">
                <input
                  type="checkbox"
                  checked={favoritesOnly}
                  onChange={(event) => setFavoritesOnly(event.target.checked)}
                  className="size-4 accent-[var(--primary)]"
                />
                {copy.favorites}
              </label>
            </div>
          </Panel>

          <Panel title={copy.mapTitle} description={copy.mapBody}>
            <div className="grid gap-4 sm:grid-cols-2">
              {(['front', 'back'] as const).map((view) => (
                <div key={view} className="grid gap-2">
                  <p className="text-muted-foreground text-xs font-semibold uppercase tracking-widest">
                    {copy[view]}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {muscles
                      .filter((item) => item.view === view)
                      .map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          aria-pressed={muscle === item.id}
                          onClick={() => toggleMuscle(item.id)}
                          className={cn(
                            'focus-visible:ring-ring rounded-full border px-3 py-1 text-xs transition-colors focus-visible:ring-2',
                            muscle === item.id
                              ? 'border-primary bg-primary text-primary-foreground'
                              : 'border-border text-muted-foreground hover:text-foreground',
                          )}
                        >
                          {localize(item.name, lang)}
                        </button>
                      ))}
                  </div>
                </div>
              ))}
            </div>
            {muscle && (
              <p className="text-muted-foreground mt-4 text-sm">
                {copy.selectedMuscle}:{' '}
                <span className="text-foreground">
                  {localize(muscleName(muscle), lang)}
                </span>
              </p>
            )}
          </Panel>

          {results.length === 0 ? (
            <EmptyState
              title={t.common.noResults}
              action={
                <Button variant="outline" onClick={resetFilters}>
                  {t.common.clearFilters}
                </Button>
              }
            />
          ) : (
            <ul
              className="grid gap-2"
              aria-label={`${results.length} ${copy.resultCount}`}
            >
              {results.map((exercise) => {
                const isSelected = selected?.id === exercise.id;
                return (
                  <li key={exercise.id} className="flex items-center gap-2">
                    <button
                      type="button"
                      aria-current={isSelected ? 'true' : undefined}
                      onClick={() => setSelectedId(exercise.id)}
                      className={cn(
                        'focus-visible:ring-ring flex-1 rounded-xl border p-4 text-left transition-colors focus-visible:ring-2',
                        isSelected
                          ? 'border-primary bg-card'
                          : 'border-border bg-card hover:border-primary/60',
                      )}
                    >
                      <span className="block font-medium">
                        {localize(exercise.name, lang)}
                      </span>
                      <span className="text-muted-foreground mt-1 block text-sm">
                        {copy.categories[exercise.category]} ·{' '}
                        {copy.equipments[exercise.equipment]} ·{' '}
                        {copy.difficulties[exercise.difficulty]}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleFavorite(exercise.id)}
                      aria-pressed={favorites.has(exercise.id)}
                      aria-label={
                        favorites.has(exercise.id)
                          ? copy.unfavorite
                          : copy.favorite
                      }
                      className="border-border text-muted-foreground hover:text-primary focus-visible:ring-ring grid size-10 shrink-0 place-items-center rounded-lg border focus-visible:ring-2"
                    >
                      <Heart
                        className={cn(
                          'size-4',
                          favorites.has(exercise.id) &&
                            'fill-primary text-primary',
                        )}
                        aria-hidden="true"
                      />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {selected && (
          <Panel
            title={localize(selected.name, lang)}
            className="h-fit lg:sticky lg:top-24"
          >
            <div className="grid gap-5">
              <div className="flex flex-wrap gap-2">
                <Badge tone="primary">
                  {copy.categories[selected.category]}
                </Badge>
                <Badge>{copy.types[selected.type]}</Badge>
                <Badge>{copy.difficulties[selected.difficulty]}</Badge>
                {selected.environments.map((env) => (
                  <Badge key={env}>{copy.envs[env]}</Badge>
                ))}
              </div>
              <div className="grid gap-1 text-sm">
                <p>
                  <span className="text-muted-foreground">
                    {copy.primary}:{' '}
                  </span>
                  {selected.primaryMuscles
                    .map((id) => localize(muscleName(id), lang))
                    .join(', ')}
                </p>
                <p>
                  <span className="text-muted-foreground">
                    {copy.secondary}:{' '}
                  </span>
                  {selected.secondaryMuscles
                    .map((id) => localize(muscleName(id), lang))
                    .join(', ') || '—'}
                </p>
              </div>
              <div className="border-border text-muted-foreground grid aspect-video place-items-center rounded-lg border border-dashed p-4 text-center text-sm">
                {copy.mediaNote}
              </div>
              <section className="grid gap-2">
                <h3 className="font-semibold">{copy.instructions}</h3>
                <ol className="grid list-decimal gap-1.5 pl-5 text-sm leading-relaxed">
                  {selected.instructions.map((step) => (
                    <li key={step.en}>{localize(step, lang)}</li>
                  ))}
                </ol>
              </section>
              <section className="grid gap-2">
                <h3 className="font-semibold">{copy.mistakes}</h3>
                <ul className="grid list-disc gap-1.5 pl-5 text-sm leading-relaxed">
                  {selected.mistakes.map((item) => (
                    <li key={item.en}>{localize(item, lang)}</li>
                  ))}
                </ul>
              </section>
              <section className="bg-muted grid gap-2 rounded-lg p-4">
                <h3 className="font-semibold">{copy.safety}</h3>
                <ul className="grid list-disc gap-1.5 pl-5 text-sm leading-relaxed">
                  {selected.safety.map((item) => (
                    <li key={item.en}>{localize(item, lang)}</li>
                  ))}
                </ul>
              </section>
              {related.length > 0 && (
                <section className="grid gap-2">
                  <h3 className="font-semibold">{copy.related}</h3>
                  <div className="flex flex-wrap gap-2">
                    {related.map((item) => (
                      <Button
                        key={item.id}
                        variant="outline"
                        size="sm"
                        onClick={() => setSelectedId(item.id)}
                      >
                        {localize(item.name, lang)}
                      </Button>
                    ))}
                  </div>
                </section>
              )}
            </div>
          </Panel>
        )}
      </div>
    </div>
  );
}
