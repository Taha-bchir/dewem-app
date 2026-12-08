import { describe, expect, it } from 'vitest';
import { app } from '../src/app';
import { loadEnv } from '../src/config/env';

const productionEnv = {
  APP_ENV: 'production',
  DATABASE_URL: 'postgres://user:secret@db.example.com:6543/postgres',
  SUPABASE_URL: 'https://project.supabase.co',
  SUPABASE_SECRET_KEY: 'sb_secret_example',
  SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_example',
  WEB_APP_URL: 'https://app.example.com',
};

describe('loadEnv', () => {
  it('defaults to development on port 8787', () => {
    expect(loadEnv({})).toMatchObject({ APP_ENV: 'development', PORT: 8787 });
  });

  it('treats empty values as unset', () => {
    expect(loadEnv({ DATABASE_URL: '' }).DATABASE_URL).toBeUndefined();
  });

  it('rejects unknown environments and bad ports', () => {
    expect(() => loadEnv({ APP_ENV: 'staging' })).toThrow(/APP_ENV/);
    expect(() => loadEnv({ PORT: 'eighty' })).toThrow(/PORT/);
  });

  it('accepts a complete production configuration', () => {
    expect(loadEnv(productionEnv).APP_ENV).toBe('production');
  });

  it('lists every credential missing in production', () => {
    expect(() => loadEnv({ APP_ENV: 'production' })).toThrow(
      /DATABASE_URL[\s\S]*SUPABASE_URL[\s\S]*SUPABASE_SECRET_KEY[\s\S]*SUPABASE_PUBLISHABLE_KEY[\s\S]*WEB_APP_URL/,
    );
  });

  it('never puts values in its error message', () => {
    const run = () =>
      loadEnv({ ...productionEnv, DATABASE_URL: 'not a url with secret' });

    expect(run).toThrow(/DATABASE_URL/);
    expect(run).not.toThrow(/secret/);
  });
});

describe('/health', () => {
  it('reports the active environment', async () => {
    const response = await app.request('/health');

    expect(await response.json()).toMatchObject({
      status: 'ok',
      environment: 'test',
    });
  });
});
