-- Professional pricing is no longer collected or required.
-- Columns stay in place and remain nullable. Do not drop them.
-- Apply after 003 and 005. This file is committed only and is not applied by the app.

alter table public.professionals
  alter column price_min drop not null,
  alter column price_max drop not null,
  alter column pricing_unit drop not null,
  alter column pricing_notes drop not null;

comment on column public.professionals.price_min is
  'Unused public price. Kept nullable so older rows are not rewritten.';
comment on column public.professionals.price_max is
  'Unused public price. Kept nullable so older rows are not rewritten.';

create or replace function public.protect_professional()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  privileged boolean := current_user in ('service_role', 'postgres', 'supabase_admin')
    or coalesce(current_setting('request.jwt.claim.role', true), '') = 'service_role';
  reference_count integer;
  confirmed_count integer;
  open_count integer;
begin
  if new.currency is null or new.currency = '' then
    new.currency := 'GBP';
  end if;

  if not privileged then
    if tg_op = 'INSERT' then
      new.verification_status := 'unverified';
      new.is_verified := false;
      new.verified_at := null;
      new.application_rejection_reason := null;
      new.application_reviewed_at := null;
      if new.application_status is distinct from 'draft' then
        new.application_status := 'draft';
      end if;
      new.application_submitted_at := null;
      if new.created_by is distinct from auth.uid() then
        raise exception 'Not authorized';
      end if;
      if new.owner_user_id is not null and new.owner_user_id <> auth.uid() then
        raise exception 'Not authorized';
      end if;
      return new;
    end if;

    new.id := old.id;
    new.created_by := old.created_by;
    new.created_at := old.created_at;
    new.verification_status := old.verification_status;
    new.is_verified := old.is_verified;
    new.verified_at := old.verified_at;
    new.application_rejection_reason := old.application_rejection_reason;
    new.application_reviewed_at := old.application_reviewed_at;

    if old.application_status in ('approved', 'rejected') then
      new.application_status := old.application_status;
      new.application_submitted_at := old.application_submitted_at;
      return new;
    end if;

    if new.application_status in ('approved', 'rejected') then
      new.application_status := old.application_status;
    end if;

    if old.application_status = 'pending' then
      raise exception 'Application is pending review';
    end if;

    if old.application_status = 'draft' and new.application_status = 'pending' then
      if new.years_experience is null or new.years_experience < 0 then
        raise exception 'Years of experience is required';
      end if;
      if coalesce(trim(new.licence_number), '') = '' or coalesce(trim(new.licence_issuer), '') = '' then
        raise exception 'Licence number and issuing body are required';
      end if;
      if coalesce(trim(new.service_area), '') = '' then
        raise exception 'Service area is required';
      end if;
      if coalesce(trim(new.photo_id_path), '') = '' then
        raise exception 'Photo ID is required';
      end if;
      if coalesce(trim(new.insurance_doc_path), '') = '' and coalesce(trim(new.qualification_doc_path), '') = '' then
        raise exception 'Proof of insurance or a qualification document is required';
      end if;
      if new.conduct_accepted_at is null then
        raise exception 'Code of conduct must be accepted';
      end if;
      select count(*) into reference_count
      from public.professional_references r
      where r.professional_id = new.id;
      if reference_count < 1 or reference_count > 2 then
        raise exception 'Request 1 or 2 references before submitting';
      end if;
      new.application_submitted_at := now();
    else
      new.application_submitted_at := old.application_submitted_at;
    end if;
    return new;
  end if;

  if new.application_status = 'approved'
    and (tg_op = 'INSERT' or (tg_op = 'UPDATE' and old.application_status is distinct from 'approved')) then
    select count(*) filter (where status = 'confirmed'),
           count(*) filter (where status = 'requested')
      into confirmed_count, open_count
    from public.professional_references
    where professional_id = new.id;
    if confirmed_count < 1 then
      raise exception 'At least one confirmed reference is required before approval';
    end if;
    if open_count > 0 then
      raise exception 'Outstanding reference requests must be confirmed before approval';
    end if;
    if new.application_reviewed_at is null then
      new.application_reviewed_at := now();
    end if;
  elsif new.application_status = 'rejected' then
    new.is_verified := false;
    new.verified_at := null;
    new.verification_status := 'unverified';
    if new.application_reviewed_at is null then
      new.application_reviewed_at := now();
    end if;
  end if;

  if new.application_status is distinct from 'approved' then
    new.is_verified := false;
    new.verified_at := null;
    if new.verification_status = 'verified' then
      new.verification_status := 'unverified';
    end if;
  elsif new.is_verified and new.verified_at is null then
    new.verified_at := case when tg_op = 'UPDATE' then coalesce(old.verified_at, now()) else now() end;
  elsif not coalesce(new.is_verified, false) then
    new.is_verified := false;
    new.verified_at := null;
  end if;

  return new;
end;
$$;

create or replace function public.protect_service_request()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  pro public.professionals;
  owns boolean;
begin
  select * into pro from public.professionals where id = new.professional_id;
  if not found then
    raise exception 'Professional not found';
  end if;
  owns := pro.created_by = auth.uid() or pro.owner_user_id = auth.uid();
  if new.budget is not null and new.budget < 0 then
    raise exception 'Budget cannot be negative';
  end if;

  if tg_op = 'INSERT' then
    if new.member_id is distinct from auth.uid() then
      raise exception 'Not authorized';
    end if;
    if pro.application_status is distinct from 'approved' then
      raise exception 'You can only request a quote from an approved professional';
    end if;
    new.status := 'pending';
    new.proposed_time := null;
    new.updated_at := now();
    return new;
  end if;

  new.id := old.id;
  new.professional_id := old.professional_id;
  new.member_id := old.member_id;
  new.created_at := old.created_at;
  new.updated_at := now();

  if owns and old.status = 'pending' and new.status in ('accepted', 'declined', 'proposed') then
    if new.status = 'proposed' and coalesce(trim(new.proposed_time), '') = '' then
      raise exception 'Propose a time';
    end if;
    return new;
  end if;
  if owns and old.status in ('accepted', 'proposed') and new.status = 'completed' then
    return new;
  end if;
  if new.member_id = auth.uid() and old.status = 'pending' and new.status = 'cancelled' then
    return new;
  end if;
  if new.member_id = auth.uid() and old.status in ('accepted', 'proposed') and new.status = 'completed' then
    return new;
  end if;
  raise exception 'Not authorized to update this request';
end;
$$;
