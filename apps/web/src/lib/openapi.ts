import type { OpenAPIV3 } from 'openapi-types';
import { ERROR_CODES, ERROR_DEFINITIONS } from '@dewem/utils';
import { getApiBaseUrl } from './api-client';
import {
  authPaths,
  authResponses,
  authSchemas,
  authSecuritySchemes,
  authTag,
  profilePaths,
  profileTag,
} from './openapi-auth';
import {
  routinePaths,
  routineSchemas,
  routinesTag,
} from './openapi-routines';

const errorCodeTable = ERROR_CODES.map(
  (code) =>
    `| \`${code}\` | ${ERROR_DEFINITIONS[code].status} | ${ERROR_DEFINITIONS[code].retryable ? 'yes' : 'no'} |`,
).join('\n');

const errorResponse = (description: string): OpenAPIV3.ResponseObject => ({
  description,
  content: {
    'application/json': {
      schema: { $ref: '#/components/schemas/ErrorResponse' },
    },
  },
});

export const openApiDocument: OpenAPIV3.Document = {
  openapi: '3.0.3',
  info: {
    title: 'Dewem API',
    version: '0.1.0',
    description: [
      'HTTP API for Dewem. Product endpoints will be documented here as they are introduced.',
      '',
      '## Errors',
      '',
      'Every error response has the same JSON body (see the `ErrorResponse` schema). Branch on',
      '`error.code`, which is stable; `error.message` is safe to show to users. Each code always',
      'uses the same HTTP status. Include `error.requestId` when reporting a problem.',
      '',
      '| Code | Status | Retryable |',
      '| ---- | ------ | --------- |',
      errorCodeTable,
    ].join('\n'),
  },
  servers: [
    { url: getApiBaseUrl(), description: 'Configured Dewem backend API' },
  ],
  tags: [
    { name: 'System', description: 'Service status endpoints' },
    authTag,
    profileTag,
    routinesTag,
  ],
  paths: {
    ...authPaths,
    ...profilePaths,
    ...routinePaths,
    '/api/health': {
      get: {
        servers: [{ url: '/', description: 'Dewem web application' }],
        operationId: 'getHealth',
        summary: 'Check service availability',
        description:
          'Returns a basic liveness response for the web application.',
        tags: ['System'],
        responses: {
          '200': {
            description: 'The application is available.',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['status'],
                  properties: {
                    status: { type: 'string', enum: ['ok'] },
                  },
                },
              },
            },
          },
        },
      },
    },
    '/api/health/supabase': {
      get: {
        servers: [{ url: '/', description: 'Dewem web application' }],
        operationId: 'getSupabaseHealth',
        summary: 'Check Supabase connectivity',
        description:
          'Checks whether the configured hosted Supabase Auth service is reachable. No credentials are returned.',
        tags: ['System'],
        responses: {
          '200': {
            description: 'The configured Supabase project is reachable.',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['status'],
                  properties: {
                    status: { type: 'string', enum: ['ok'] },
                  },
                },
              },
            },
          },
          '503': {
            description: 'The configured Supabase Auth service is unavailable.',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['status'],
                  properties: {
                    status: { type: 'string', enum: ['unavailable'] },
                  },
                },
              },
            },
          },
        },
      },
    },
    '/health': {
      get: {
        operationId: 'getApiHealth',
        summary: 'Check API availability',
        description: 'Returns a liveness response for the backend API.',
        tags: ['System'],
        responses: {
          '200': {
            description: 'The API is running.',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['status', 'uptime', 'timestamp'],
                  properties: {
                    status: { type: 'string', enum: ['ok'] },
                    uptime: {
                      type: 'number',
                      description: 'Seconds since start.',
                    },
                    timestamp: { type: 'string', format: 'date-time' },
                  },
                },
              },
            },
          },
        },
      },
    },
    '/health/db': {
      get: {
        operationId: 'getApiDatabaseHealth',
        summary: 'Check database connectivity',
        description:
          'Runs a trivial query against Postgres. Failure details are logged on the server, never returned.',
        tags: ['System'],
        responses: {
          '200': {
            description: 'The database answered.',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['status', 'latencyMs', 'timestamp'],
                  properties: {
                    status: { type: 'string', enum: ['ok'] },
                    latencyMs: { type: 'integer' },
                    timestamp: { type: 'string', format: 'date-time' },
                  },
                },
              },
            },
          },
          '503': {
            description: 'The database is unavailable.',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['status', 'timestamp'],
                  properties: {
                    status: { type: 'string', enum: ['unavailable'] },
                    timestamp: { type: 'string', format: 'date-time' },
                  },
                },
              },
            },
          },
        },
      },
    },
  },
  components: {
    schemas: {
      ErrorCode: {
        type: 'string',
        enum: [...ERROR_CODES],
        description: 'Stable, machine-readable error code.',
      },
      FieldError: {
        type: 'object',
        required: ['field', 'message'],
        properties: {
          field: {
            type: 'string',
            description: 'Dot-separated path to the input, such as `email`.',
            example: 'email',
          },
          message: { type: 'string', example: 'Enter a valid email address.' },
        },
      },
      ErrorResponse: {
        type: 'object',
        required: ['error'],
        properties: {
          error: {
            type: 'object',
            required: ['code', 'message', 'retryable'],
            properties: {
              code: { $ref: '#/components/schemas/ErrorCode' },
              message: {
                type: 'string',
                description:
                  'User-safe message. Never contains internal details.',
                example: 'Email or password is incorrect.',
              },
              retryable: {
                type: 'boolean',
                description:
                  'Whether sending the same request again later may succeed.',
              },
              requestId: {
                type: 'string',
                description: 'Matches the `X-Request-Id` response header.',
              },
              fields: {
                type: 'array',
                description:
                  'Present for `VALIDATION_FAILED`: one entry per invalid input.',
                items: { $ref: '#/components/schemas/FieldError' },
              },
            },
          },
        },
      },
      ...authSchemas,
      ...routineSchemas,
    },
    responses: {
      NotFound: errorResponse('No route or resource matches the request.'),
      InternalError: errorResponse('An unexpected error occurred.'),
      ...authResponses,
    },
    securitySchemes: authSecuritySchemes,
  },
};
