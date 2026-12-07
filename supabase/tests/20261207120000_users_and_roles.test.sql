-- Checks for 20261207120000_create_users_and_roles.sql.
--
-- Run it after applying the migration, for example in the Supabase SQL editor. Everything
-- happens inside one transaction that is rolled back, so no test data is left behind.
-- The script stops with an error at the first failed check; "all checks passed" means success.

begin;

-- Test users. Sign-up metadata tries to sneak in a role and an over-long, padded name.
insert into auth.users (id, email, raw_user_meta_data)
values
  ('00000000-0000-4000-8000-00000000000a', 'member-a@test.dewem.invalid',
   jsonb_build_object('display_name', '  ' || repeat('x', 60) || '  ', 'role', 'admin')),
  ('00000000-0000-4000-8000-00000000000b', 'member-b@test.dewem.invalid',
   '{"display_name": "Bea"}'),
  ('00000000-0000-4000-8000-00000000000c', 'admin-c@test.dewem.invalid',
   '{"display_name": "   "}');

-- An admin grants admin to user C, naming themselves through app.actor_id.
select set_config('app.actor_id', '00000000-0000-4000-8000-00000000000b', true);
insert into public.user_roles (user_id, role, granted_by)
values ('00000000-0000-4000-8000-00000000000c', 'admin', '00000000-0000-4000-8000-00000000000b');
select set_config('app.actor_id', '', true);

-- ---------------------------------------------------------------------------
-- Sign-up trigger and constraints (as the table owner)
-- ---------------------------------------------------------------------------

do $$
declare
  failed boolean;
begin
  -- Profiles are created, names cleaned, and metadata roles ignored.
  if (select display_name from public.profiles where id = '00000000-0000-4000-8000-00000000000a')
     is distinct from repeat('x', 50) then
    raise exception 'FAIL: display name was not trimmed and cut to 50 characters';
  end if;

  if (select display_name from public.profiles where id = '00000000-0000-4000-8000-00000000000c')
     is not null then
    raise exception 'FAIL: a blank display name should be stored as null';
  end if;

  if (select status from public.profiles where id = '00000000-0000-4000-8000-00000000000b')
     <> 'active' then
    raise exception 'FAIL: new profiles should be active';
  end if;

  if (select array_agg(role order by role) from public.user_roles
      where user_id = '00000000-0000-4000-8000-00000000000a') <> array['member']::public.app_role[] then
    raise exception 'FAIL: sign-up should grant only member, whatever the metadata says';
  end if;

  -- The same role cannot be granted twice.
  failed := false;
  begin
    insert into public.user_roles (user_id, role)
    values ('00000000-0000-4000-8000-00000000000a', 'member');
  exception when unique_violation then failed := true;
  end;
  if not failed then raise exception 'FAIL: duplicate role was accepted'; end if;

  -- Nobody can grant a role to themselves.
  failed := false;
  begin
    insert into public.user_roles (user_id, role, granted_by)
    values ('00000000-0000-4000-8000-00000000000a', 'coach', '00000000-0000-4000-8000-00000000000a');
  exception when check_violation then failed := true;
  end;
  if not failed then raise exception 'FAIL: self-granted role was accepted'; end if;

  -- Unknown roles are rejected by the enum.
  failed := false;
  begin
    execute $sql$insert into public.user_roles (user_id, role)
      values ('00000000-0000-4000-8000-00000000000a', 'superuser')$sql$;
  exception when invalid_text_representation then failed := true;
  end;
  if not failed then raise exception 'FAIL: unknown role was accepted'; end if;

  -- Roles cannot be edited in place.
  failed := false;
  begin
    update public.user_roles set role = 'admin'
    where user_id = '00000000-0000-4000-8000-00000000000a' and role = 'member';
  exception when restrict_violation then failed := true;
  end;
  if not failed then raise exception 'FAIL: user_roles row was updated'; end if;

  -- Roles must belong to an existing profile.
  failed := false;
  begin
    insert into public.user_roles (user_id, role)
    values ('00000000-0000-4000-8000-0000000000ff', 'member');
  exception when foreign_key_violation then failed := true;
  end;
  if not failed then raise exception 'FAIL: role for a missing profile was accepted'; end if;

  -- Display names must be trimmed and 1 to 50 characters long.
  failed := false;
  begin
    update public.profiles set display_name = ' padded '
    where id = '00000000-0000-4000-8000-00000000000b';
  exception when check_violation then failed := true;
  end;
  if not failed then raise exception 'FAIL: untrimmed display name was accepted'; end if;

  failed := false;
  begin
    update public.profiles set display_name = repeat('y', 51)
    where id = '00000000-0000-4000-8000-00000000000b';
  exception when check_violation then failed := true;
  end;
  if not failed then raise exception 'FAIL: 51-character display name was accepted'; end if;

  failed := false;
  begin
    update public.profiles set display_name = ''
    where id = '00000000-0000-4000-8000-00000000000b';
  exception when check_violation then failed := true;
  end;
  if not failed then raise exception 'FAIL: empty display name was accepted'; end if;

  -- Grants are audited with the right actor.
  if not exists (
    select 1 from public.user_role_events
    where user_id = '00000000-0000-4000-8000-00000000000c' and role = 'admin'
      and action = 'granted' and actor_id = '00000000-0000-4000-8000-00000000000b'
  ) then
    raise exception 'FAIL: admin grant was not audited with its actor';
  end if;

  if not exists (
    select 1 from public.user_role_events
    where user_id = '00000000-0000-4000-8000-00000000000a' and role = 'member' and action = 'granted'
  ) then
    raise exception 'FAIL: sign-up member grant was not audited';
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- Access rules, as signed-in member A
-- ---------------------------------------------------------------------------

set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-4000-8000-00000000000a", "role": "authenticated"}', true);

do $$
declare
  failed boolean;
  affected integer;
begin
  if (select count(*) from public.profiles) <> 1 then
    raise exception 'FAIL: a member can see profiles other than their own';
  end if;

  if (select count(*) from public.user_roles) <> 1 then
    raise exception 'FAIL: a member can see roles other than their own';
  end if;

  if (select count(*) from public.user_role_events) <> 0 then
    raise exception 'FAIL: a member can read the role audit log';
  end if;

  if public.has_role('admin') or not public.has_role('member') then
    raise exception 'FAIL: has_role gave the wrong answer for a member';
  end if;

  -- A member can rename themselves...
  update public.profiles set display_name = 'Alex' where id = '00000000-0000-4000-8000-00000000000a';
  if (select display_name from public.profiles where id = '00000000-0000-4000-8000-00000000000a') <> 'Alex' then
    raise exception 'FAIL: a member could not update their own display name';
  end if;

  -- ...but not someone else.
  update public.profiles set display_name = 'Hacked' where id = '00000000-0000-4000-8000-00000000000b';
  get diagnostics affected = row_count;
  if affected <> 0 then raise exception 'FAIL: a member updated another profile'; end if;

  -- A member cannot change their own status.
  failed := false;
  begin
    update public.profiles set status = 'active' where id = '00000000-0000-4000-8000-00000000000a';
  exception when insufficient_privilege then failed := true;
  end;
  if not failed then raise exception 'FAIL: a member changed their own status'; end if;

  -- A member cannot grant themselves a role.
  failed := false;
  begin
    insert into public.user_roles (user_id, role) values ('00000000-0000-4000-8000-00000000000a', 'admin');
  exception when insufficient_privilege then failed := true;
  end;
  if not failed then raise exception 'FAIL: a member granted themselves a role'; end if;

  -- A member cannot remove their roles or the audit trail.
  failed := false;
  begin
    delete from public.user_roles where user_id = '00000000-0000-4000-8000-00000000000a';
  exception when insufficient_privilege then failed := true;
  end;
  if not failed then raise exception 'FAIL: a member deleted a role'; end if;

  failed := false;
  begin
    delete from public.user_role_events;
  exception when insufficient_privilege then failed := true;
  end;
  if not failed then raise exception 'FAIL: a member deleted audit events'; end if;

  -- A member cannot create profiles directly.
  failed := false;
  begin
    insert into public.profiles (id) values ('00000000-0000-4000-8000-0000000000ff');
  exception when insufficient_privilege then failed := true;
  end;
  if not failed then raise exception 'FAIL: a member inserted a profile'; end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- Access rules, as signed-in admin C
-- ---------------------------------------------------------------------------

select set_config('request.jwt.claims', '{"sub": "00000000-0000-4000-8000-00000000000c", "role": "authenticated"}', true);

do $$
begin
  if (select count(*) from public.profiles
      where id in ('00000000-0000-4000-8000-00000000000a', '00000000-0000-4000-8000-00000000000b')) <> 2 then
    raise exception 'FAIL: an admin cannot read other profiles';
  end if;

  if not exists (select 1 from public.user_role_events
                 where user_id = '00000000-0000-4000-8000-00000000000c') then
    raise exception 'FAIL: an admin cannot read the role audit log';
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- Anonymous visitors see nothing
-- ---------------------------------------------------------------------------

reset role;
set local role anon;

do $$
declare
  failed boolean := false;
begin
  begin
    perform 1 from public.profiles;
  exception when insufficient_privilege then failed := true;
  end;
  if not failed then raise exception 'FAIL: anonymous visitors can query profiles'; end if;
end;
$$;

reset role;

-- ---------------------------------------------------------------------------
-- Revocations are audited, and deleting a user removes their profile and roles
-- ---------------------------------------------------------------------------

do $$
begin
  -- B granted C's admin role, so deleting B must clear granted_by without blocking the delete.
  delete from auth.users where id = '00000000-0000-4000-8000-00000000000b';

  if (select granted_by from public.user_roles
      where user_id = '00000000-0000-4000-8000-00000000000c' and role = 'admin') is not null then
    raise exception 'FAIL: deleting the granting user did not clear granted_by';
  end if;

  if exists (select 1 from public.profiles where id = '00000000-0000-4000-8000-00000000000b')
     or exists (select 1 from public.user_roles where user_id = '00000000-0000-4000-8000-00000000000b') then
    raise exception 'FAIL: deleting an auth user left their profile or roles behind';
  end if;

  if not exists (select 1 from public.user_role_events
                 where user_id = '00000000-0000-4000-8000-00000000000b') then
    raise exception 'FAIL: deleting a user erased their audit history';
  end if;

  delete from public.user_roles
  where user_id = '00000000-0000-4000-8000-00000000000c' and role = 'admin';

  if not exists (select 1 from public.user_role_events
                 where user_id = '00000000-0000-4000-8000-00000000000c'
                   and role = 'admin' and action = 'revoked') then
    raise exception 'FAIL: role revocation was not audited';
  end if;

  raise notice 'all checks passed';
end;
$$;

rollback;
