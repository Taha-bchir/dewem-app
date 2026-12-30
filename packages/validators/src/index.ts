import { z } from 'zod';

export const emailSchema = z.email();

export * from './users';
export * from './auth';
export * from './fitness-goals';
export * from './coaches';
export * from './routines';
export * from './favorites';
export * from './workout-sessions';
export * from './foods';
export * from './meal-entries';
export * from './settings';
export * from './calorie-targets';
