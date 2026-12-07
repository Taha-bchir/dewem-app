import type { OpenAPIV3 } from 'openapi-types';
import { getApiBaseUrl } from './api-client';

export const openApiDocument: OpenAPIV3.Document = {
  openapi: '3.0.3',
  info: {
    title: 'Dewem API',
    version: '0.1.0',
    description:
      'HTTP API for Dewem. Product endpoints will be documented here as they are introduced.',
  },
  servers: [
    { url: getApiBaseUrl(), description: 'Configured Dewem backend API' },
  ],
  tags: [{ name: 'System', description: 'Service status endpoints' }],
  paths: {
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
  },
};
