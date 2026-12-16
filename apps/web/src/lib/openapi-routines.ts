import type { OpenAPIV3 } from 'openapi-types';
import { difficultyLevelValues } from '@dewem/validators';

const ref = (name: string) => ({ $ref: `#/components/schemas/${name}` });
const errorRef = (name: string) => ({ $ref: `#/components/responses/${name}` });

const signedIn: OpenAPIV3.SecurityRequirementObject[] = [
  { cookieAuth: [] },
  { bearerAuth: [] },
];

export const routinesTag: OpenAPIV3.TagObject = {
  name: 'Routines',
  description:
    'Published workout routines and ordered exercises with instructions and prescription targets.',
};

export const routineSchemas: Record<string, OpenAPIV3.SchemaObject> = {
  RoutineExercise: {
    type: 'object',
    required: [
      'id',
      'exerciseId',
      'slug',
      'name',
      'summary',
      'primaryMuscle',
      'secondaryMuscles',
      'equipment',
      'difficulty',
      'instructions',
      'safetyNotes',
      'sortOrder',
      'sets',
      'reps',
      'durationSeconds',
      'restSeconds',
      'tempo',
      'prescriptionNotes',
    ],
    properties: {
      id: { type: 'string', format: 'uuid' },
      exerciseId: { type: 'string', format: 'uuid' },
      slug: { type: 'string' },
      name: { type: 'string' },
      summary: { type: 'string', nullable: true },
      primaryMuscle: { type: 'string' },
      secondaryMuscles: { type: 'array', items: { type: 'string' } },
      equipment: { type: 'string' },
      difficulty: { type: 'string', enum: [...difficultyLevelValues] },
      instructions: { type: 'array', items: { type: 'string' } },
      safetyNotes: { type: 'string', nullable: true },
      sortOrder: { type: 'integer', minimum: 1 },
      sets: { type: 'integer', minimum: 1, nullable: true },
      reps: { type: 'string', nullable: true },
      durationSeconds: { type: 'integer', minimum: 1, nullable: true },
      restSeconds: { type: 'integer', minimum: 0, nullable: true },
      tempo: { type: 'string', nullable: true },
      prescriptionNotes: { type: 'string', nullable: true },
    },
  },
  RoutineSummary: {
    type: 'object',
    required: [
      'id',
      'slug',
      'title',
      'summary',
      'goal',
      'level',
      'focusArea',
      'estimatedMinutes',
      'equipmentRequired',
      'exerciseCount',
      'status',
      'publishedAt',
    ],
    properties: {
      id: { type: 'string', format: 'uuid' },
      slug: { type: 'string' },
      title: { type: 'string' },
      summary: { type: 'string', nullable: true },
      goal: { type: 'string', nullable: true },
      level: { type: 'string', enum: [...difficultyLevelValues] },
      focusArea: { type: 'string', nullable: true },
      estimatedMinutes: { type: 'integer', minimum: 1, nullable: true },
      equipmentRequired: { type: 'array', items: { type: 'string' } },
      exerciseCount: { type: 'integer', minimum: 0 },
      status: { type: 'string', enum: ['published'] },
      publishedAt: { type: 'string', format: 'date-time', nullable: true },
    },
  },
  RoutineDetail: {
    allOf: [
      ref('RoutineSummary'),
      {
        type: 'object',
        required: ['coachNote', 'exercises'],
        properties: {
          coachNote: { type: 'string', nullable: true },
          exercises: { type: 'array', items: ref('RoutineExercise') },
        },
      },
    ],
  },
  RoutineListResponse: {
    type: 'object',
    required: ['routines'],
    properties: {
      routines: { type: 'array', items: ref('RoutineSummary') },
    },
  },
  RoutineDetailResponse: {
    type: 'object',
    required: ['routine'],
    properties: {
      routine: ref('RoutineDetail'),
    },
  },
};

export const routinePaths: OpenAPIV3.PathsObject = {
  '/v1/routines': {
    get: {
      operationId: 'listPublishedRoutines',
      summary: 'List published routines',
      description:
        'Returns published routines visible to the signed-in member. Draft and archived routines are never returned.',
      tags: ['Routines'],
      security: signedIn,
      parameters: [
        {
          name: 'level',
          in: 'query',
          schema: { type: 'string', enum: [...difficultyLevelValues] },
        },
        {
          name: 'focus',
          in: 'query',
          schema: { type: 'string' },
        },
        {
          name: 'q',
          in: 'query',
          schema: { type: 'string' },
        },
      ],
      responses: {
        '200': {
          description: 'Published routines list.',
          content: {
            'application/json': { schema: ref('RoutineListResponse') },
          },
        },
        '401': errorRef('UnauthenticatedOrSessionExpired'),
        '403': errorRef('AccountForbidden'),
        '422': errorRef('ValidationFailed'),
        '503': errorRef('ServiceUnavailable'),
      },
    },
  },
  '/v1/routines/{routineId}': {
    get: {
      operationId: 'getPublishedRoutineDetail',
      summary: 'Get published routine details',
      description:
        'Returns routine metadata and its exercises ordered strictly by sortOrder ascending. Returns 404 for missing or unpublished routines.',
      tags: ['Routines'],
      security: signedIn,
      parameters: [
        {
          name: 'routineId',
          in: 'path',
          required: true,
          schema: { type: 'string', format: 'uuid' },
        },
      ],
      responses: {
        '200': {
          description: 'Published routine details with ordered exercises.',
          content: {
            'application/json': { schema: ref('RoutineDetailResponse') },
          },
        },
        '401': errorRef('UnauthenticatedOrSessionExpired'),
        '403': errorRef('AccountForbidden'),
        '404': errorRef('NotFound'),
        '422': errorRef('ValidationFailed'),
        '503': errorRef('ServiceUnavailable'),
      },
    },
  },
};
