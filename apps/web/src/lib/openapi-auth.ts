import type { OpenAPIV3 } from 'openapi-types';
import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from '@dewem/validators';

/**
 * OpenAPI description of `/v1/auth`: registration, sign-in, sign-out and sessions, plus
 * email verification and password recovery. Merged into the main document in `openapi.ts`.
 */

const ref = (name: string) => ({ $ref: `#/components/schemas/${name}` });
const errorRef = (name: string) => ({ $ref: `#/components/responses/${name}` });

const jsonBody = (schema: string): OpenAPIV3.RequestBodyObject => ({
  required: true,
  content: { 'application/json': { schema: ref(schema) } },
});

const jsonResponse = (
  description: string,
  schema: string,
  headers?: OpenAPIV3.ResponseObject['headers'],
): OpenAPIV3.ResponseObject => ({
  description,
  ...(headers ? { headers } : {}),
  content: { 'application/json': { schema: ref(schema) } },
});

const sessionCookies: OpenAPIV3.ResponseObject['headers'] = {
  'Set-Cookie': {
    description:
      '`dewem_access_token` (path `/`) and `dewem_refresh_token` (path `/v1/auth`), both `HttpOnly; SameSite=Lax`, `Secure` in production, and kept for 30 days. The access token inside expires after about an hour; an expired one gets `SESSION_EXPIRED`, so the client refreshes.',
    schema: { type: 'string' },
  },
};

const sessionStarted = (description: string) =>
  jsonResponse(description, 'AuthSessionResponse', sessionCookies);

const emailAccepted = jsonResponse(
  'Accepted. The same answer is given whether or not an account exists.',
  'AuthMessageResponse',
);

const commonErrors = {
  '400': errorRef('BadRequest'),
  '422': errorRef('ValidationFailed'),
  '429': errorRef('RateLimited'),
  '503': errorRef('ServiceUnavailable'),
};

export const authTag: OpenAPIV3.TagObject = {
  name: 'Auth',
  description: [
    'Registration, sign-in, sign-out and sessions, plus email verification and password recovery, backed by Supabase Auth.',
    '',
    '**Sessions.** Registration (without email confirmation), sign-in, email verification, password reset and refresh set two',
    '`HttpOnly` cookies. Tokens never appear in response bodies. Browsers must send requests with',
    "`credentials: 'include'` from the web app's origin (the only origin CORS allows). API clients",
    'can send `Authorization: Bearer <access token>` instead of the cookie.',
    '',
    '**Access tokens expire** (usually after an hour). When an endpoint answers `SESSION_EXPIRED`,',
    'call `POST /v1/auth/refresh` once and retry; if that also fails, ask the user to sign in.',
    '',
    '**Email links** open web app pages: `/auth/confirm` (verification, only when the Supabase project',
    'requires email confirmation) and `/auth/reset-password`. Each page reads `token_hash` from its URL',
    'and sends it to the matching endpoint.',
  ].join('\n'),
};

export const authPaths: OpenAPIV3.PathsObject = {
  '/v1/auth/register': {
    post: {
      operationId: 'register',
      summary: 'Create an account',
      description:
        'Creates an account with the `member` role. If the Supabase project does not require email confirmation, the user is signed in at once (`201`). If it does, a verification link is emailed (`202`) and the session starts at `POST /v1/auth/verify-email`; an already-registered address then gets the same `202`.',
      tags: ['Auth'],
      requestBody: jsonBody('RegisterRequest'),
      responses: {
        '201': sessionStarted('Account created; the session has started.'),
        '202': jsonResponse(
          'Verification email sent. Only when email confirmation is required.',
          'AuthMessageResponse',
        ),
        ...commonErrors,
        '403': errorRef('Forbidden'),
        '409': errorRef('Conflict'),
      },
    },
  },
  '/v1/auth/verify-email': {
    post: {
      operationId: 'verifyEmail',
      summary: 'Verify an email address',
      description:
        'Confirms the address with the `token_hash` from the verification link, and signs the user in.',
      tags: ['Auth'],
      requestBody: jsonBody('TokenHashRequest'),
      responses: {
        '200': sessionStarted('Email verified; the session has started.'),
        '400': errorRef('LinkExpiredOrBadRequest'),
        '403': errorRef('Forbidden'),
        '422': errorRef('ValidationFailed'),
        '503': errorRef('ServiceUnavailable'),
      },
    },
  },
  '/v1/auth/verify-email/resend': {
    post: {
      operationId: 'resendVerificationEmail',
      summary: 'Send a new verification link',
      tags: ['Auth'],
      requestBody: jsonBody('EmailRequest'),
      responses: { '202': emailAccepted, ...commonErrors },
    },
  },
  '/v1/auth/sign-in': {
    post: {
      operationId: 'signIn',
      summary: 'Sign in with email and password',
      description:
        'Wrong email and wrong password give the same `INVALID_CREDENTIALS` error. Unverified accounts get `EMAIL_NOT_VERIFIED`; suspended accounts get `FORBIDDEN`.',
      tags: ['Auth'],
      requestBody: jsonBody('SignInRequest'),
      responses: {
        '200': sessionStarted('Signed in.'),
        '401': errorRef('InvalidCredentials'),
        '403': errorRef('EmailNotVerifiedOrForbidden'),
        ...commonErrors,
      },
    },
  },
  '/v1/auth/refresh': {
    post: {
      operationId: 'refreshSession',
      summary: 'Refresh the session',
      description:
        'Uses the `dewem_refresh_token` cookie to start a new session. Each refresh token works once. When it no longer works, the cookies are cleared and the answer is `SESSION_EXPIRED`.',
      tags: ['Auth'],
      responses: {
        '200': sessionStarted('New session.'),
        '401': errorRef('SessionExpired'),
        '403': errorRef('Forbidden'),
        '503': errorRef('ServiceUnavailable'),
      },
    },
  },
  '/v1/auth/sign-out': {
    post: {
      operationId: 'signOut',
      summary: 'Sign out',
      description:
        'Ends the session on the server and clears the cookies. Always succeeds, even if the session had already ended.',
      tags: ['Auth'],
      parameters: [
        {
          name: 'everywhere',
          in: 'query',
          required: false,
          description:
            'With `true`, ends every session of the user on all devices.',
          schema: { type: 'string', enum: ['true', 'false'] },
        },
      ],
      responses: {
        '204': {
          description: 'Signed out. The response clears the session cookies.',
          headers: sessionCookies,
        },
        '422': errorRef('ValidationFailed'),
      },
    },
  },
  '/v1/auth/password/forgot': {
    post: {
      operationId: 'requestPasswordReset',
      summary: 'Email a password reset link',
      tags: ['Auth'],
      requestBody: jsonBody('EmailRequest'),
      responses: { '202': emailAccepted, ...commonErrors },
    },
  },
  '/v1/auth/password/reset': {
    post: {
      operationId: 'resetPassword',
      summary: 'Set a new password from a reset link',
      description:
        "Sets the new password with the `token_hash` from the reset link, signs the user out of every other device, and signs them in here. The password is checked before the link is used, so a refused password doesn't spend the link.",
      tags: ['Auth'],
      requestBody: jsonBody('ResetPasswordRequest'),
      responses: {
        '200': sessionStarted('Password changed; the session has started.'),
        '400': errorRef('LinkExpiredOrBadRequest'),
        '403': errorRef('Forbidden'),
        '422': errorRef('ValidationFailed'),
        '503': errorRef('ServiceUnavailable'),
      },
    },
  },
  '/v1/auth/session': {
    get: {
      operationId: 'getSession',
      summary: 'Get the signed-in user',
      tags: ['Auth'],
      security: [{ cookieAuth: [] }, { bearerAuth: [] }],
      responses: {
        '200': jsonResponse('The signed-in user.', 'AuthSessionResponse'),
        '401': errorRef('UnauthenticatedOrSessionExpired'),
        '403': errorRef('Forbidden'),
        '503': errorRef('ServiceUnavailable'),
      },
    },
  },
};

const email: OpenAPIV3.SchemaObject = {
  type: 'string',
  format: 'email',
  maxLength: 254,
  description: 'Trimmed and lowercased by the API.',
  example: 'alex@example.com',
};

const newPassword: OpenAPIV3.SchemaObject = {
  type: 'string',
  format: 'password',
  minLength: PASSWORD_MIN_LENGTH,
  maxLength: PASSWORD_MAX_LENGTH,
};

const tokenHash: OpenAPIV3.SchemaObject = {
  type: 'string',
  minLength: 1,
  maxLength: 512,
  description: 'The `token_hash` query parameter of the email link.',
};

export const authSchemas: Record<string, OpenAPIV3.SchemaObject> = {
  Profile: {
    type: 'object',
    description:
      'A user’s profile, as stored in `public.profiles`, with their roles.',
    required: [
      'id',
      'displayName',
      'status',
      'roles',
      'createdAt',
      'updatedAt',
    ],
    properties: {
      id: { type: 'string', format: 'uuid', description: 'The user id.' },
      displayName: { type: 'string', nullable: true, maxLength: 50 },
      status: {
        type: 'string',
        enum: ['active', 'suspended'],
        description:
          'Suspended accounts cannot sign in or use protected endpoints.',
      },
      roles: {
        type: 'array',
        description:
          '`member` (every account, a regular user), `coach`, `admin`. Sorted, no duplicates. Only trusted server-side code grants or revokes roles.',
        items: { type: 'string', enum: ['member', 'coach', 'admin'] },
        example: ['member'],
      },
      createdAt: { type: 'string', format: 'date-time' },
      updatedAt: { type: 'string', format: 'date-time' },
    },
  },
  UpdateProfileRequest: {
    type: 'object',
    additionalProperties: false,
    required: ['displayName'],
    properties: {
      displayName: {
        type: 'string',
        nullable: true,
        minLength: 1,
        maxLength: 50,
        description: 'Trimmed. `null` clears it.',
        example: 'Alex',
      },
    },
  },
  RegisterRequest: {
    type: 'object',
    additionalProperties: false,
    required: ['email', 'password'],
    properties: {
      email,
      password: newPassword,
      displayName: {
        type: 'string',
        minLength: 1,
        maxLength: 50,
        description: 'Optional. Trimmed; shown on the profile.',
      },
    },
  },
  SignInRequest: {
    type: 'object',
    additionalProperties: false,
    required: ['email', 'password'],
    properties: {
      email,
      password: { type: 'string', format: 'password', minLength: 1 },
    },
  },
  EmailRequest: {
    type: 'object',
    additionalProperties: false,
    required: ['email'],
    properties: { email },
  },
  TokenHashRequest: {
    type: 'object',
    additionalProperties: false,
    required: ['tokenHash'],
    properties: { tokenHash },
  },
  ResetPasswordRequest: {
    type: 'object',
    additionalProperties: false,
    required: ['tokenHash', 'password'],
    properties: { tokenHash, password: newPassword },
  },
  AuthMessageResponse: {
    type: 'object',
    required: ['message'],
    properties: {
      message: {
        type: 'string',
        example: 'Check your email for a link to verify your account.',
      },
    },
  },
  AuthSessionResponse: {
    type: 'object',
    required: ['user', 'profile', 'session'],
    properties: {
      user: {
        type: 'object',
        required: ['id', 'email'],
        properties: {
          id: { type: 'string', format: 'uuid' },
          email: { type: 'string', format: 'email', nullable: true },
        },
      },
      profile: {
        nullable: true,
        description:
          'The user’s profile and roles; `null` if it does not exist yet.',
        allOf: [ref('Profile')],
      },
      session: {
        type: 'object',
        required: ['expiresAt'],
        properties: {
          expiresAt: {
            type: 'string',
            format: 'date-time',
            description: 'When the access token expires. Refresh before then.',
          },
        },
      },
    },
  },
};

const error = (description: string): OpenAPIV3.ResponseObject => ({
  description,
  content: { 'application/json': { schema: ref('ErrorResponse') } },
});

export const authResponses: Record<string, OpenAPIV3.ResponseObject> = {
  BadRequest: error('`BAD_REQUEST`: the body is not JSON, or is too large.'),
  ValidationFailed: error(
    '`VALIDATION_FAILED`: `error.fields` lists each invalid input, such as an invalid email or a weak password.',
  ),
  Conflict: error(
    '`CONFLICT`: an account cannot be created with these details (for example, the email is already registered). The message never says which.',
  ),
  RateLimited: error('`RATE_LIMITED`: wait for the `Retry-After` seconds.'),
  ServiceUnavailable: error(
    '`SERVICE_UNAVAILABLE`: Supabase Auth could not be reached. Retry later.',
  ),
  Forbidden: error(
    '`FORBIDDEN`: the account is suspended, or sign-ups are closed.',
  ),
  AccountForbidden: error(
    '`FORBIDDEN`: the account is suspended or not set up, or (on endpoints that need a role) the user lacks the role. The message never lists roles.',
  ),
  InvalidCredentials: error(
    '`INVALID_CREDENTIALS`: the email or the password is wrong (never says which).',
  ),
  EmailNotVerifiedOrForbidden: error(
    '`EMAIL_NOT_VERIFIED`: verify the email first. `FORBIDDEN`: the account is suspended.',
  ),
  LinkExpiredOrBadRequest: error(
    '`LINK_EXPIRED`: the link was already used or is too old; request a new one.',
  ),
  SessionExpired: error(
    '`UNAUTHENTICATED`: no refresh cookie. `SESSION_EXPIRED`: sign in again.',
  ),
  UnauthenticatedOrSessionExpired: error(
    '`UNAUTHENTICATED`: no access token. `SESSION_EXPIRED`: refresh the session, then retry.',
  ),
};

export const profileTag: OpenAPIV3.TagObject = {
  name: 'Profile',
  description: [
    'The signed-in user’s own profile. There is no user id in these paths: each user can only',
    'read and change their own profile, which the database also enforces with row-level security.',
    '',
    '**Roles.** Every account gets `member` when it is created. `coach` and `admin` are granted only',
    'by trusted server-side code; users can never change their own roles or status. Endpoints that',
    'need a role check it on the server against the database and answer `FORBIDDEN` otherwise.',
  ].join('\n'),
};

const signedIn: OpenAPIV3.SecurityRequirementObject[] = [
  { cookieAuth: [] },
  { bearerAuth: [] },
];

export const profilePaths: OpenAPIV3.PathsObject = {
  '/v1/me/profile': {
    get: {
      operationId: 'getMyProfile',
      summary: 'Get my profile',
      description: 'The signed-in user’s profile and roles.',
      tags: ['Profile'],
      security: signedIn,
      responses: {
        '200': jsonResponse('The profile.', 'Profile'),
        '401': errorRef('UnauthenticatedOrSessionExpired'),
        '403': errorRef('AccountForbidden'),
        '503': errorRef('ServiceUnavailable'),
      },
    },
    patch: {
      operationId: 'updateMyProfile',
      summary: 'Update my profile',
      description:
        'Changes the display name. Any other field, such as `status` or `roles`, is refused with `VALIDATION_FAILED`.',
      tags: ['Profile'],
      security: signedIn,
      requestBody: jsonBody('UpdateProfileRequest'),
      responses: {
        '200': jsonResponse('The updated profile.', 'Profile'),
        '400': errorRef('BadRequest'),
        '401': errorRef('UnauthenticatedOrSessionExpired'),
        '403': errorRef('AccountForbidden'),
        '404': errorRef('NotFound'),
        '422': errorRef('ValidationFailed'),
        '503': errorRef('ServiceUnavailable'),
      },
    },
  },
};

export const authSecuritySchemes: Record<
  string,
  OpenAPIV3.SecuritySchemeObject
> = {
  cookieAuth: {
    type: 'apiKey',
    in: 'cookie',
    name: 'dewem_access_token',
    description: 'Set by the sign-in endpoints. Used by the web app.',
  },
  bearerAuth: {
    type: 'http',
    scheme: 'bearer',
    bearerFormat: 'JWT',
    description: 'A Supabase access token. For API clients and tools.',
  },
};
