import type { Metadata } from 'next';
import { ExerciseLibrary } from '@/components/exercises/exercise-library';

export const metadata: Metadata = { title: 'Exercise library' };

export default function PublicExercisesPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-14 md:px-6">
      <ExerciseLibrary />
    </div>
  );
}
