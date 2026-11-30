-- Optional social links for professionals only. Apply after 007_job_media.sql.
-- Commit only. Do not run this against the hosted database from the app.
-- Demo mode ignores this column until the migration is applied.

alter table public.professionals
  add column if not exists social_links jsonb not null default '{}'::jsonb;

comment on column public.professionals.social_links is
  'Optional public profile links. Keys are instagram, facebook, tiktok, linkedin, youtube, x, website. Values are https URLs on the official domain. They do not affect Life Team ranking.';

create or replace function public.social_links_valid(links jsonb)
returns boolean
language plpgsql
immutable
as $$
declare
  entry record;
  host text;
  path text;
begin
  if links is null or links = '{}'::jsonb then
    return true;
  end if;
  if jsonb_typeof(links) <> 'object' then
    return false;
  end if;
  for entry in select key, value from jsonb_each_text(links) loop
    if entry.key not in ('instagram', 'facebook', 'tiktok', 'linkedin', 'youtube', 'x', 'website') then
      return false;
    end if;
    if entry.value !~ '^https://' then
      return false;
    end if;
    if entry.value ~* '^(javascript|data|file|blob|vbscript|about):' then
      return false;
    end if;
    host := lower(split_part(regexp_replace(entry.value, '^https://', ''), '/', 1));
    host := split_part(host, ':', 1);
    host := regexp_replace(host, '^www\.', '');
    path := regexp_replace(entry.value, '^https://[^/]+', '');
    if entry.key = 'instagram' and host <> 'instagram.com' then return false; end if;
    if entry.key = 'facebook' and host <> 'facebook.com' then return false; end if;
    if entry.key = 'tiktok' and host <> 'tiktok.com' then return false; end if;
    if entry.key = 'linkedin' and host <> 'linkedin.com' then return false; end if;
    if entry.key = 'youtube' and host <> 'youtube.com' then return false; end if;
    if entry.key = 'x' and host <> 'x.com' then return false; end if;
    if entry.key <> 'website' and (path is null or path = '' or path = '/') then
      return false;
    end if;
    if entry.key = 'website' and host !~ '^[a-z0-9.-]+\.[a-z]{2,}$' then
      return false;
    end if;
  end loop;
  return true;
end;
$$;

alter table public.professionals drop constraint if exists professionals_social_links_check;
alter table public.professionals
  add constraint professionals_social_links_check
  check (public.social_links_valid(social_links));

grant update (social_links) on public.professionals to authenticated;
