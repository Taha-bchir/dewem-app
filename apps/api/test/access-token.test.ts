import { exportJWK, generateKeyPair, SignJWT, type CryptoKey } from 'jose';
import { beforeAll, describe, expect, it } from 'vitest';
import { AppError } from '@dewem/utils';
import {
  createAccessTokenVerifier,
  type JsonWebKeySet,
} from '../src/auth/access-token';

const PROJECT_URL = 'https://project.supabase.co';
const ISSUER = `${PROJECT_URL}/auth/v1`;
const USER_ID = '6f1c2a3b-4d5e-4f60-8a7b-9c0d1e2f3a4b';

let projectKey: CryptoKey;
let otherKey: CryptoKey;
let jwks: JsonWebKeySet;

beforeAll(async () => {
  const project = await generateKeyPair('ES256');
  const other = await generateKeyPair('ES256');
  projectKey = project.privateKey;
  otherKey = other.privateKey;
  jwks = {
    keys: [
      {
        ...(await exportJWK(project.publicKey)),
        kid: 'project-key',
        alg: 'ES256',
        use: 'sig',
      },
    ],
  } as JsonWebKeySet;
});

/** A Supabase-style access token. */
function token(
  options: {
    key?: CryptoKey;
    kid?: string;
    issuer?: string;
    expiresIn?: number;
    subject?: string | null;
  } = {},
) {
  const now = Math.floor(Date.now() / 1000);
  const jwt = new SignJWT({
    email: 'alex@example.com',
    role: 'authenticated',
    aal: 'aal1',
    session_id: 'session-1',
  })
    .setProtectedHeader({ alg: 'ES256', kid: options.kid ?? 'project-key' })
    .setIssuer(options.issuer ?? ISSUER)
    .setAudience('authenticated')
    .setIssuedAt(now)
    .setExpirationTime(now + (options.expiresIn ?? 3600));
  if (options.subject !== null) jwt.setSubject(options.subject ?? USER_ID);
  return jwt.sign(options.key ?? projectKey);
}

async function errorCode(promise: Promise<unknown>) {
  try {
    await promise;
  } catch (error) {
    expect(error).toBeInstanceOf(AppError);
    return (error as AppError).code;
  }
  throw new Error('Expected the token to be rejected.');
}

describe('createAccessTokenVerifier', () => {
  const verify = () => createAccessTokenVerifier({ url: PROJECT_URL, jwks });

  it('accepts a valid token from this project and returns its user', async () => {
    const user = await verify()(await token());

    expect(user).toEqual({
      id: USER_ID,
      email: 'alex@example.com',
      expiresAt: expect.any(Number),
    });
    expect(user.expiresAt).toBeGreaterThan(Date.now() / 1000);
  });

  it('rejects expired tokens, so the client refreshes', async () => {
    expect(await errorCode(verify()(await token({ expiresIn: -60 })))).toBe(
      'SESSION_EXPIRED',
    );
  });

  it('rejects tokens signed with a key the project does not publish', async () => {
    expect(await errorCode(verify()(await token({ key: otherKey })))).toBe(
      'SESSION_EXPIRED',
    );
  });

  it('rejects tokens issued by another Supabase project', async () => {
    const foreign = await token({
      issuer: 'https://other.supabase.co/auth/v1',
    });

    expect(await errorCode(verify()(foreign))).toBe('SESSION_EXPIRED');
  });

  it('rejects tokens without a user, such as API keys signed as JWTs', async () => {
    expect(await errorCode(verify()(await token({ subject: null })))).toBe(
      'SESSION_EXPIRED',
    );
  });

  it('rejects tampered tokens', async () => {
    const [header, , signature] = (await token()).split('.');
    const forgedPayload = Buffer.from(
      JSON.stringify({ sub: 'someone-else', iss: ISSUER, exp: 9999999999 }),
    ).toString('base64url');

    expect(
      await errorCode(verify()(`${header}.${forgedPayload}.${signature}`)),
    ).toBe('SESSION_EXPIRED');
  });

  it('rejects garbage', async () => {
    expect(await errorCode(verify()('not-a-jwt'))).toBe('SESSION_EXPIRED');
  });

  it('is unavailable, not open, when Supabase is not configured', async () => {
    const unconfigured = createAccessTokenVerifier({});

    expect(await errorCode(unconfigured(await token()))).toBe(
      'SERVICE_UNAVAILABLE',
    );
  });
});
