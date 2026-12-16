import type { Localized } from '@/lib/i18n';

export type { Localized };

export type Role = 'guest' | 'member' | 'coach' | 'admin';

export type Difficulty = 'beginner' | 'intermediate' | 'advanced';

export type MuscleGroup =
  | 'chest'
  | 'back'
  | 'shoulders'
  | 'biceps'
  | 'triceps'
  | 'legs'
  | 'glutes'
  | 'core'
  | 'full_body'
  | 'cardio';

export type MuscleId =
  | 'pectorals'
  | 'upper_back'
  | 'lats'
  | 'front_delts'
  | 'side_delts'
  | 'rear_delts'
  | 'biceps'
  | 'triceps'
  | 'forearms'
  | 'quads'
  | 'hamstrings'
  | 'glutes'
  | 'calves'
  | 'abs'
  | 'obliques'
  | 'lower_back';

export type Equipment =
  | 'dumbbells'
  | 'barbells'
  | 'machines'
  | 'bands'
  | 'bodyweight'
  | 'cable'
  | 'kettlebell';

export type Environment = 'gym' | 'home' | 'outdoor';

export type ExerciseType = 'compound' | 'isolation' | 'mobility' | 'cardio';

export type MembershipPlan = 'free' | 'plus' | 'ultimate';

export type ProgrammeType =
  | 'full_body'
  | 'upper_lower'
  | 'ppl'
  | 'strength'
  | 'hypertrophy'
  | 'fat_loss'
  | 'home'
  | 'custom';

export type ProgrammeStatus = 'draft' | 'published' | 'archived';

export type AccountStatus = 'active' | 'suspended' | 'archived';

export type ApplicationStatus = 'pending' | 'approved' | 'rejected';

export type RelationshipStatus = 'pending' | 'active' | 'suspended' | 'ended';

export interface Muscle {
  id: MuscleId;
  name: Localized;
  view: 'front' | 'back';
}

export interface Exercise {
  id: string;
  name: Localized;
  category: MuscleGroup;
  primaryMuscles: MuscleId[];
  secondaryMuscles: MuscleId[];
  equipment: Equipment;
  difficulty: Difficulty;
  type: ExerciseType;
  environments: Environment[];
  instructions: Localized[];
  mistakes: Localized[];
  safety: Localized[];
  published: boolean;
}

export interface PlannedExercise {
  exerciseId: string;
  sets: number;
  reps: string;
  restSec: number;
  tempo: string;
  coachNote?: Localized;
}

export interface ProgrammeDay {
  id: string;
  name: Localized;
  isRest: boolean;
  exercises: PlannedExercise[];
}

export interface ProgrammeVersion {
  version: number;
  publishedOn: string;
  note: Localized;
}

export interface Programme {
  id: string;
  name: Localized;
  description: Localized;
  type: ProgrammeType;
  durationWeeks: number;
  sessionsPerWeek: number;
  difficulty: Difficulty;
  coachId: string;
  status: ProgrammeStatus;
  days: ProgrammeDay[];
  versions: ProgrammeVersion[];
}

export interface WorkoutLog {
  id: string;
  memberId: string;
  dayName: Localized;
  date: string;
  status: 'planned' | 'completed' | 'partial' | 'skipped';
  durationMin: number;
  setsDone: number;
  setsTotal: number;
  exercisesDone: number;
  volumeKg: number;
  effort: number | null;
  programmeId: string;
  dayId: string;
  exercises: {
    exerciseId: string;
    sets: { reps: number; weightKg: number }[];
  }[];
}

export interface Member {
  id: string;
  name: string;
  email: string;
  age: number;
  initials: string;
  goal:
    | 'weight_loss'
    | 'muscle_building'
    | 'strength'
    | 'endurance'
    | 'general_fitness'
    | 'mobility';
  experience: Difficulty;
  environment: 'gym' | 'home' | 'outdoor' | 'mixed';
  plan: MembershipPlan;
  coachId: string | null;
  relationship: RelationshipStatus;
  programmeId: string | null;
  status: AccountStatus;
  joined: string;
  lastActivity: string;
  progressPct: number;
  weightKg: number;
  heightCm: number;
}

export interface Coach {
  id: string;
  name: string;
  initials: string;
  status: ApplicationStatus | 'suspended';
  experienceYears: number;
  specialties: Localized[];
  coachingType: 'remote' | 'hybrid' | 'in_person';
  bio: Localized;
  approach: Localized;
  packages: Localized[];
  memberIds: string[];
  email: string;
}

export interface CoachApplication {
  id: string;
  name: string;
  email: string;
  specialties: Localized[];
  experienceYears: number;
  submitted: string;
  status: ApplicationStatus;
  bio: Localized;
}

export interface Measurement {
  date: string;
  weightKg: number;
  chestCm: number;
  waistCm: number;
  hipsCm: number;
  armsCm: number;
  thighsCm: number;
  bodyFatPct: number | null;
}

export interface Strength {
  date: string;
  exerciseId: string;
  estimatedOneRepMaxKg: number;
}

export interface Meal {
  id: string;
  name: Localized;
  category: 'breakfast' | 'lunch' | 'dinner' | 'snacks';
  time: string;
  portionG: number;
  kcal: number | null;
  proteinG: number | null;
  carbsG: number | null;
  fatsG: number | null;
  day: string;
}

export interface Recipe {
  id: string;
  name: Localized;
  servings: number;
  ingredients: Localized[];
  preparation: Localized[];
  kcalPerServing: number | null;
  proteinG: number | null;
  carbsG: number | null;
  fatsG: number | null;
  tone: 'warm' | 'green' | 'blue' | 'sand';
}

export interface Regime {
  id: string;
  name: Localized;
  description: Localized;
}

export interface Plan {
  id: MembershipPlan;
  name: Localized;
  aiMessagesPerMonth: number | null;
  features: Localized[];
  coaching: Localized;
  analytics: Localized;
  billingAvailable: false;
}

export interface NotificationItem {
  id: string;
  kind:
    | 'programme'
    | 'reminder'
    | 'message'
    | 'coaching'
    | 'subscription'
    | 'achievement'
    | 'announcement';
  title: Localized;
  body: Localized;
  time: string;
  read: boolean;
}

export interface AuditEntry {
  id: string;
  admin: string;
  action: Localized;
  resource: string;
  timestamp: string;
  details: Localized;
}

export interface Announcement {
  id: string;
  title: Localized;
  body: Localized;
  audience: 'all' | 'ultimate' | 'coaches';
  published: string;
}

export interface CalendarEvent {
  id: string;
  date: string;
  time: string;
  kind: 'training' | 'rest' | 'checkin' | 'reminder';
  title: Localized;
  memberId?: string;
}

export interface ChatMessage {
  id: string;
  from: 'member' | 'coach';
  body: Localized;
  time: string;
  status?: 'sent' | 'delivered' | 'read';
}

export interface Conversation {
  id: string;
  memberId: string;
  unread: number;
  messages: ChatMessage[];
}

export interface AiConversation {
  id: string;
  title: Localized;
  updated: string;
  messages: {
    id: string;
    role: 'user' | 'assistant';
    body: Localized;
    refersToCoach?: boolean;
  }[];
}
