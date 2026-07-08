-- 0008: admin flag
-- Admin accounts bypass plan quotas and can manage users from /app/admin.

alter table public.profiles
  add column is_admin boolean not null default false;

-- Users must never be able to grant themselves admin. RLS allows users to
-- insert/update their own row, so restrict which COLUMNS the client roles
-- can touch; is_admin is writable by the service role only.
revoke insert, update on table public.profiles from authenticated, anon;
grant insert (id, email, name) on table public.profiles to authenticated;
grant update (name) on table public.profiles to authenticated;
