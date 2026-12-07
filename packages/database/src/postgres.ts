import postgres from 'postgres';

export type Sql = postgres.Sql;

export function getDatabaseUrl() {
  const url = process.env.DATABASE_URL;

  if (!url) {
    throw new Error('Set DATABASE_URL before connecting to Postgres.');
  }

  return url;
}

export function createPostgresClient(url: string = getDatabaseUrl()): Sql {
  return postgres(url, {
    // Supabase's transaction pooler (port 6543) does not support prepared statements.
    prepare: false,
    max: 10,
    idle_timeout: 20,
    connect_timeout: 5,
  });
}

export type DatabaseHealth =
  | { status: 'ok'; latencyMs: number }
  | { status: 'error'; latencyMs: number; error: string };

export async function checkDatabaseHealth(sql: Sql): Promise<DatabaseHealth> {
  const startedAt = performance.now();

  try {
    await sql`select 1`;
    return {
      status: 'ok',
      latencyMs: Math.round(performance.now() - startedAt),
    };
  } catch (error) {
    return {
      status: 'error',
      latencyMs: Math.round(performance.now() - startedAt),
      error: error instanceof Error ? error.message : String(error),
    };
  }
}
