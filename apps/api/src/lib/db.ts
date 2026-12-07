import { createPostgresClient, type Sql } from '@dewem/database/postgres';

let client: Sql | undefined;

/** Lazily creates one shared Postgres pool, so the server still boots without DATABASE_URL. */
export function getDb(): Sql {
  client ??= createPostgresClient();
  return client;
}
