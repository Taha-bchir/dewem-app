import type { Enums, Tables } from '@dewem/database/types';
import { APP_ROLES, type AppRole, type Profile } from '@dewem/validators';

// Fails to compile if the database enums and the API contract drift apart.
type Same<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;
const rolesMatch: Same<Enums<'app_role'>, AppRole> = true;
const statusesMatch: Same<Enums<'account_status'>, Profile['status']> = true;
void rolesMatch;
void statusesMatch;

/** A `profiles` row as returned by supabase-js (strings) or postgres.js (Dates). */
export type ProfileRow = Omit<
  Tables<'profiles'>,
  'created_at' | 'updated_at'
> & {
  created_at: string | Date;
  updated_at: string | Date;
};

const toIsoString = (value: string | Date) => new Date(value).toISOString();

/** Converts a database profile and its roles into the API contract's camelCase shape. */
export function toProfileResponse(
  row: ProfileRow,
  roles: readonly AppRole[],
): Profile {
  return {
    id: row.id,
    displayName: row.display_name,
    status: row.status,
    // Stable order (member, coach, admin) without duplicates.
    roles: APP_ROLES.filter((role) => roles.includes(role)),
    createdAt: toIsoString(row.created_at),
    updatedAt: toIsoString(row.updated_at),
  };
}
