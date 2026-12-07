/**
 * Database migration runner for the hosted Supabase project.
 *
 *   pnpm db:status            List applied, pending and modified migrations.
 *   pnpm db:migrate           Apply pending migrations, each in its own transaction.
 *   pnpm db:migrate:dry-run   Apply pending migrations and run their checks, then roll back.
 *   pnpm db:test              Run every check script in supabase/tests (always rolled back).
 *
 * Reads DATABASE_URL from the environment (loaded from apps/api/.env by the scripts).
 */
import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import postgres from 'postgres';
import { getDatabaseUrl } from '../src/postgres';

const ROOT = fileURLToPath(new URL('../../../', import.meta.url));
const MIGRATIONS_DIR = join(ROOT, 'supabase', 'migrations');
const TESTS_DIR = join(ROOT, 'supabase', 'tests');
const MIGRATION_FILE = /^(\d{14})_([a-z0-9_]+)\.sql$/;
const TEST_FILE = /^(\d{14})_[a-z0-9_]+\.test\.sql$/;

type Migration = {
  version: string;
  name: string;
  file: string;
  sql: string;
  checksum: string;
};

type AppliedMigration = { version: string; name: string; checksum: string };

class Rollback extends Error {}

const USAGE = 'Usage: db.ts <status | migrate [--dry-run] | test>';
const COMMAND_NAMES = ['status', 'migrate', 'test'];

if (!COMMAND_NAMES.includes(process.argv[2] ?? '')) {
  console.error(USAGE);
  process.exit(1);
}

let databaseUrl: string;
try {
  databaseUrl = getDatabaseUrl();
} catch {
  console.error(
    'Error: DATABASE_URL is not set. Add it to apps/api/.env (see .env.example).',
  );
  process.exit(1);
}

const sql = postgres(databaseUrl, {
  prepare: false, // Supabase's transaction pooler does not support prepared statements.
  max: 1,
  connect_timeout: 10,
  onnotice: (notice) => {
    // Skip "already exists, skipping" from the idempotent tracking-table setup.
    if (notice.code === '42P06' || notice.code === '42P07') return;
    console.log(`  notice: ${notice.message}`);
  },
});

// Windows checkouts may use CRLF; hash the same content on every machine.
const checksumOf = (text: string) =>
  createHash('sha256').update(text.replace(/\r\n/g, '\n')).digest('hex');

async function readMigrations(): Promise<Migration[]> {
  const files = (await readdir(MIGRATIONS_DIR))
    .filter((file) => file.endsWith('.sql'))
    .sort();

  return Promise.all(
    files.map(async (file) => {
      const match = MIGRATION_FILE.exec(file);
      if (!match) {
        throw new Error(
          `Migration file "${file}" must be named <14-digit timestamp>_<snake_case_name>.sql`,
        );
      }
      const text = await readFile(join(MIGRATIONS_DIR, file), 'utf8');
      return {
        version: match[1]!,
        name: match[2]!,
        file,
        sql: text,
        checksum: checksumOf(text),
      };
    }),
  );
}

async function readTests(): Promise<
  { version: string; file: string; sql: string }[]
> {
  const files = (await readdir(TESTS_DIR).catch(() => []))
    .filter((file) => TEST_FILE.test(file))
    .sort();

  return Promise.all(
    files.map(async (file) => ({
      version: TEST_FILE.exec(file)![1]!,
      file,
      // The scripts open and roll back their own transaction so they can be pasted into the
      // SQL editor. Here the runner owns the transaction, so those two lines are dropped.
      sql: (await readFile(join(TESTS_DIR, file), 'utf8'))
        .replace(/^\s*begin\s*;\s*$/im, '')
        .replace(/^\s*rollback\s*;\s*$/im, ''),
    })),
  );
}

const TRACKING_TABLE_SQL = `
  create schema if not exists app_migrations;
  revoke all on schema app_migrations from public;
  create table if not exists app_migrations.schema_migrations (
    version text primary key,
    name text not null,
    checksum text not null,
    applied_at timestamptz not null default now()
  );
`;

/** Creates the tracking table. A separate schema keeps it out of Supabase's public API. */
async function ensureTrackingTable(
  executor: postgres.Sql | postgres.TransactionSql = sql,
) {
  await executor.unsafe(TRACKING_TABLE_SQL);
}

/** Read-only: an empty history when the tracking table does not exist yet. */
async function readApplied(): Promise<Map<string, AppliedMigration>> {
  const [table] = await sql<{ exists: boolean }[]>`
    select to_regclass('app_migrations.schema_migrations') is not null as exists
  `;
  if (!table?.exists) return new Map();

  const rows = await sql<AppliedMigration[]>`
    select version, name, checksum from app_migrations.schema_migrations order by version
  `;
  return new Map(rows.map((row) => [row.version, row]));
}

/** Splits migrations into pending ones, and fails if an applied one was edited or deleted. */
async function plan() {
  const [migrations, applied] = await Promise.all([
    readMigrations(),
    readApplied(),
  ]);

  const modified = migrations.filter(
    (m) =>
      applied.has(m.version) && applied.get(m.version)!.checksum !== m.checksum,
  );
  const missing = [...applied.values()].filter(
    (a) => !migrations.some((m) => m.version === a.version),
  );
  const pending = migrations.filter((m) => !applied.has(m.version));

  return { migrations, applied, modified, missing, pending };
}

function assertHistoryIntact(
  modified: Migration[],
  missing: AppliedMigration[],
) {
  if (modified.length === 0 && missing.length === 0) return;

  for (const m of modified)
    console.error(`  ✗ modified after being applied: ${m.file}`);
  for (const m of missing)
    console.error(
      `  ✗ applied but file is missing: ${m.version}_${m.name}.sql`,
    );
  throw new Error(
    'Applied migrations must not change. Revert the edit and add a new migration instead.',
  );
}

async function applyMigration(
  tx: postgres.TransactionSql,
  migration: Migration,
) {
  await tx.unsafe(migration.sql);
  await tx`
    insert into app_migrations.schema_migrations (version, name, checksum)
    values (${migration.version}, ${migration.name}, ${migration.checksum})
  `;
}

async function status() {
  const { migrations, applied, modified, missing } = await plan();

  if (migrations.length === 0 && missing.length === 0) {
    console.log('No migrations found.');
    return;
  }

  for (const m of migrations) {
    const state = !applied.has(m.version)
      ? 'pending '
      : modified.includes(m)
        ? 'MODIFIED'
        : 'applied ';
    console.log(`  ${state}  ${m.file}`);
  }
  for (const m of missing)
    console.log(`  MISSING   ${m.version}_${m.name}.sql`);
}

async function migrate() {
  await ensureTrackingTable();
  const { pending, modified, missing } = await plan();
  assertHistoryIntact(modified, missing);

  if (pending.length === 0) {
    console.log('Database is up to date.');
    return;
  }

  for (const migration of pending) {
    process.stdout.write(`  applying ${migration.file} ... `);
    const applied = await sql.begin(async (tx) => {
      // Serialize concurrent runs. If another run already applied this version, skip it.
      await tx`select pg_advisory_xact_lock(hashtext('dewem:migrations'))`;
      const [done] = await tx`
        select 1 from app_migrations.schema_migrations where version = ${migration.version}
      `;
      if (done) return false;
      await applyMigration(tx, migration);
      return true;
    });
    console.log(applied ? 'done' : 'already applied by another run');
  }

  console.log(`Applied ${pending.length} migration(s).`);
}

async function dryRun() {
  const { pending, modified, missing } = await plan();
  assertHistoryIntact(modified, missing);

  if (pending.length === 0) {
    console.log('Database is up to date. Nothing to try.');
    return;
  }

  const tests = await readTests();

  try {
    await sql.begin(async (tx) => {
      await ensureTrackingTable(tx);
      for (const migration of pending) {
        console.log(`  applying ${migration.file}`);
        await applyMigration(tx, migration);

        for (const test of tests.filter(
          (t) => t.version === migration.version,
        )) {
          console.log(`  checking ${test.file}`);
          await tx.unsafe(test.sql);
        }
      }
      throw new Rollback();
    });
  } catch (error) {
    if (!(error instanceof Rollback)) throw error;
  }

  console.log(
    `Dry run succeeded for ${pending.length} migration(s). Nothing was saved.`,
  );
}

async function test() {
  const { pending } = await plan();
  const tests = await readTests();
  const runnable = tests.filter(
    (t) => !pending.some((m) => m.version === t.version),
  );

  for (const t of tests.filter((t) => !runnable.includes(t))) {
    console.log(
      `  skipped   ${t.file} (its migration is not applied; try pnpm db:migrate:dry-run)`,
    );
  }
  if (runnable.length === 0) {
    console.log('No checks to run.');
    return;
  }

  for (const t of runnable) {
    console.log(`  checking  ${t.file}`);
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(t.sql);
        throw new Rollback();
      });
    } catch (error) {
      if (!(error instanceof Rollback)) throw error;
    }
  }

  console.log(`${runnable.length} check script(s) passed. Nothing was saved.`);
}

/** Shows which environment and database host a command is about to touch. */
function printTarget() {
  const host = new URL(databaseUrl).hostname;
  const environment = process.env.APP_ENV ?? 'development';
  console.log(`Target: ${environment} database at ${host}\n`);
}

const commands: Record<string, () => Promise<void>> = {
  status,
  migrate: () => (process.argv.includes('--dry-run') ? dryRun() : migrate()),
  test,
};

try {
  printTarget();
  await commands[process.argv[2]!]!();
} catch (error) {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`\nError: ${message}`);
  process.exitCode = 1;
} finally {
  await sql.end();
}
