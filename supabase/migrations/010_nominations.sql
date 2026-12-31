-- Member nominations for professionals who are not yet on Inner Circle.
-- Apply after 009_pricing_optional.sql. Commit only. Do not run this from the app.
-- Invite tokens are stored hashed. Contact details are cleared on claim, decline, expiry, or cancel.
-- Live SMS or email sending is not implemented. TODO: send the invite from a server function only.

create extension if not exists pgcrypto;

create table if not exists public.nominations (
  id uuid primary key default gen_random_uuid(),
  nominator_id uuid not null references public.profiles (id) on delete cascade,
  name text not null,
  category text not null,
  business_name text,
  town text,
  slot_id uuid references public.life_team_slots (id) on delete set null,
  trust_note text not null,
  status text not null default 'invited' check (status in ('invited', 'claimed', 'applied', 'approved', 'declined', 'expired', 'cancelled')),
  invite_token_hash text not null unique,
  email text,
  phone text,
  claimed_by uuid references public.profiles (id) on delete set null,
  professional_id uuid references public.professionals (id) on delete set null,
  expires_at timestamptz not null,
  created_at timestamptz not null default now(),
  claimed_at timestamptz,
  constraint nominations_contact_check check (
    status <> 'invited' or email is not null or phone is not null
  )
);

create index if not exists nominations_nominator_idx on public.nominations (nominator_id, created_at desc);
create index if not exists nominations_open_contact_idx on public.nominations (email, phone) where status in ('invited', 'claimed', 'applied');

alter table public.nominations enable row level security;

create or replace function public.nomination_token_hash(token text)
returns text
language sql
immutable
as $$
  select encode(digest(token, 'sha256'), 'hex');
$$;

create or replace function public.expire_nominations()
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.nominations
  set status = 'expired', email = null, phone = null
  where status = 'invited' and expires_at <= now();
end;
$$;

create or replace function public.create_nomination(
  p_name text,
  p_category text,
  p_email text,
  p_phone text,
  p_business_name text,
  p_town text,
  p_slot_id uuid,
  p_trust_note text,
  p_consent boolean
) returns table (nomination_id uuid, invite_token text)
language plpgsql
security definer
set search_path = public
as $$
declare
  token text := encode(gen_random_bytes(18), 'hex');
  saved_id uuid;
  open_count integer;
  clean_email text := nullif(lower(trim(coalesce(p_email, ''))), '');
  clean_phone text := nullif(regexp_replace(coalesce(p_phone, ''), '\D', '', 'g'), '');
begin
  if auth.uid() is null then
    raise exception 'Not authorized';
  end if;
  perform public.expire_nominations();
  if coalesce(trim(p_name), '') = '' or coalesce(trim(p_trust_note), '') = '' or p_consent is not true then
    raise exception 'Name, trust note, and consent are required';
  end if;
  if clean_email is null and clean_phone is null then
    raise exception 'Add a phone number or an email address';
  end if;
  select count(*) into open_count
  from public.nominations
  where nominator_id = auth.uid() and status in ('invited', 'claimed', 'applied');
  if open_count >= 10 then
    raise exception 'You already have 10 open nominations';
  end if;
  if exists (
    select 1 from public.nominations
    where status in ('invited', 'claimed', 'applied')
      and ((clean_email is not null and email = clean_email) or (clean_phone is not null and phone = clean_phone))
  ) then
    raise exception 'That email or phone already has an open nomination';
  end if;
  if p_slot_id is not null and not exists (
    select 1 from public.life_team_slots where id = p_slot_id and owner_id = auth.uid()
  ) then
    raise exception 'That Life Team slot is not yours';
  end if;
  insert into public.nominations (
    nominator_id, name, category, business_name, town, slot_id, trust_note, status,
    invite_token_hash, email, phone, expires_at
  ) values (
    auth.uid(), trim(p_name), p_category, nullif(trim(coalesce(p_business_name, '')), ''),
    nullif(trim(coalesce(p_town, '')), ''), p_slot_id, trim(p_trust_note), 'invited',
    public.nomination_token_hash(token), clean_email, clean_phone, now() + interval '14 days'
  ) returning id into saved_id;
  -- TODO: send the invite by SMS or email from a server-side function only. Do not send from the app.
  nomination_id := saved_id;
  invite_token := token;
  return next;
end;
$$;

create or replace function public.preview_nomination(p_token text)
returns table (name text, category text, town text, status text, nominator text)
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.expire_nominations();
  return query
  select n.name, n.category, n.town, n.status, p.full_name
  from public.nominations n
  join public.profiles p on p.id = n.nominator_id
  where n.invite_token_hash = public.nomination_token_hash(p_token);
end;
$$;

create or replace function public.claim_nomination(p_token text)
returns public.nominations
language plpgsql
security definer
set search_path = public
as $$
declare
  saved public.nominations;
begin
  if auth.uid() is null then
    raise exception 'Not authorized';
  end if;
  perform public.expire_nominations();
  select * into saved from public.nominations where invite_token_hash = public.nomination_token_hash(p_token);
  if not found then
    raise exception 'This invite could not be found';
  end if;
  if saved.status = 'expired' or (saved.status = 'invited' and saved.expires_at <= now()) then
    update public.nominations set status = 'expired', email = null, phone = null where id = saved.id;
    raise exception 'This invite has expired';
  end if;
  if saved.status <> 'invited' then
    raise exception 'This invite is no longer open';
  end if;
  if saved.nominator_id = auth.uid() then
    raise exception 'You cannot claim your own nomination';
  end if;
  update public.nominations
  set status = 'claimed', claimed_by = auth.uid(), claimed_at = now(), email = null, phone = null
  where id = saved.id
  returning * into saved;
  insert into public.notifications (recipient_id, type, title, body, reference_id)
  values (saved.nominator_id, 'application_update', saved.name || ' accepted your nomination', 'They can now apply. You will hear when an admin has reviewed them.', saved.id);
  return saved;
end;
$$;

create or replace function public.decline_nomination(p_token text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  saved public.nominations;
begin
  perform public.expire_nominations();
  select * into saved from public.nominations where invite_token_hash = public.nomination_token_hash(p_token);
  if not found or saved.status <> 'invited' then
    raise exception 'This invite is no longer open';
  end if;
  update public.nominations
  set status = 'declined', email = null, phone = null
  where id = saved.id;
end;
$$;

create or replace function public.cancel_nomination(p_nomination_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.nominations
  set status = 'cancelled', email = null, phone = null
  where id = p_nomination_id
    and nominator_id = auth.uid()
    and status in ('invited', 'claimed', 'applied');
  if not found then
    raise exception 'That nomination cannot be cancelled';
  end if;
end;
$$;

create or replace function public.attach_nomination(p_professional_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  saved public.nominations;
  owns boolean;
begin
  select exists (
    select 1 from public.professionals
    where id = p_professional_id and (created_by = auth.uid() or owner_user_id = auth.uid())
  ) into owns;
  if not owns then
    raise exception 'Not authorized';
  end if;
  select * into saved
  from public.nominations
  where claimed_by = auth.uid() and status = 'claimed'
  order by claimed_at desc
  limit 1;
  if not found then
    return;
  end if;
  update public.nominations
  set professional_id = p_professional_id, status = 'applied'
  where id = saved.id;
  if not exists (
    select 1 from public.professional_references
    where professional_id = p_professional_id and referee_id = saved.nominator_id
  ) then
    insert into public.professional_references (professional_id, applicant_id, referee_id, status, note, responded_at)
    values (p_professional_id, auth.uid(), saved.nominator_id, 'confirmed', saved.trust_note, now());
  else
    update public.professional_references
    set status = 'confirmed', responded_at = coalesce(responded_at, now()), note = coalesce(note, saved.trust_note)
    where professional_id = p_professional_id and referee_id = saved.nominator_id;
  end if;
end;
$$;

create or replace function public.admin_decide_application(
  p_professional_id uuid,
  p_decision text,
  p_reason text default null
) returns public.professionals
language plpgsql
security definer
set search_path = public
as $$
declare
  saved public.professionals;
  nomination public.nominations;
  slot_taken boolean;
begin
  if auth.uid() is null or not public.is_admin() then
    raise exception 'Not authorized';
  end if;
  if p_decision not in ('approved', 'rejected') then
    raise exception 'Decision must be approved or rejected';
  end if;
  if p_decision = 'rejected' and coalesce(trim(p_reason), '') = '' then
    raise exception 'A rejection reason is required';
  end if;
  update public.professionals
  set application_status = p_decision,
      application_rejection_reason = case when p_decision = 'rejected' then trim(p_reason) else null end
  where id = p_professional_id
  returning * into saved;
  if not found then
    raise exception 'Application not found';
  end if;

  select * into nomination
  from public.nominations
  where professional_id = saved.id and status = 'applied'
  limit 1;
  if found and p_decision = 'approved' then
    update public.nominations set status = 'approved' where id = nomination.id;
    if nomination.slot_id is not null then
      select exists (
        select 1 from public.life_team_picks where slot_id = nomination.slot_id and rank = 1
      ) into slot_taken;
      if not slot_taken then
        insert into public.life_team_picks (slot_id, professional_id, rank)
        values (nomination.slot_id, saved.id, 1);
      end if;
    end if;
    if not exists (
      select 1 from public.recommendations
      where recommender_id = nomination.nominator_id and professional_id = saved.id and status = 'active'
    ) then
      insert into public.recommendations (recommender_id, professional_id, note, visibility, status)
      values (nomination.nominator_id, saved.id, nomination.trust_note, 'private', 'active');
    end if;
    insert into public.notifications (recipient_id, type, title, body, reference_id)
    values
      (nomination.nominator_id, 'application_update', 'Your nominee was approved', saved.name || ' is now on Inner Circle.', saved.id),
      (coalesce(saved.owner_user_id, saved.created_by), 'application_update', 'Your nomination was approved', 'You can now be found by the person who nominated you.', saved.id);
  elsif found and p_decision = 'rejected' then
    update public.nominations set status = 'declined', email = null, phone = null where id = nomination.id;
  end if;
  return saved;
end;
$$;

drop policy if exists nominations_select on public.nominations;
create policy nominations_select on public.nominations
for select to authenticated
using (nominator_id = auth.uid() or claimed_by = auth.uid() or public.is_admin());

revoke all on function public.create_nomination(text, text, text, text, text, text, uuid, text, boolean) from public;
revoke all on function public.claim_nomination(text) from public;
revoke all on function public.decline_nomination(text) from public;
revoke all on function public.cancel_nomination(uuid) from public;
revoke all on function public.attach_nomination(uuid) from public;
grant execute on function public.create_nomination(text, text, text, text, text, text, uuid, text, boolean) to authenticated;
grant execute on function public.preview_nomination(text) to anon, authenticated;
grant execute on function public.claim_nomination(text) to authenticated;
grant execute on function public.decline_nomination(text) to anon, authenticated;
grant execute on function public.cancel_nomination(uuid) to authenticated;
grant execute on function public.attach_nomination(uuid) to authenticated;
grant execute on function public.admin_decide_application(uuid, text, text) to authenticated;

-- Contact columns are readable only while the invite is open, and only by the nominator or an admin.
-- The select policy returns the row. The claim, decline, expiry, and cancel paths null the contacts.
