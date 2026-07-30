-- ============================================================================
-- 008_trip_planner.sql
-- Wanderly — structured trip-planner briefs on enquiries.
--
-- The planner collects far more than the contact form: departure city, dates
-- and flexibility, a traveller breakdown with children's ages, budget basis,
-- accommodation and flight preferences, required inclusions, pace, climate and
-- accessibility needs.
--
-- Those live in a single `trip_brief` jsonb column rather than forty columns.
-- The shape is owned by lib/validations/trip-planner.ts and validated there
-- before it is ever written, so the database stores a document it can index
-- but does not need to model.
--
-- The handful of fields an admin actually filters and sorts by are promoted to
-- real columns, because filtering on jsonb across a growing table is how a
-- fast list becomes a slow one.
--
-- Idempotent: safe to re-run.
-- ============================================================================

alter table public.enquiries
  add column if not exists trip_brief jsonb,
  -- Promoted for filtering: flight cost, visa rules and package pricing all
  -- depend on where the traveller starts.
  add column if not exists departure_city text,
  -- Promoted for segmentation: honeymoon and corporate briefs are handled by
  -- different specialists.
  add column if not exists trip_type text,
  -- Promoted so "budget" is never ambiguous in a list view. A figure without
  -- its basis is worse than no figure at all.
  add column if not exists budget_basis text,
  add column if not exists number_of_infants integer not null default 0;

comment on column public.enquiries.trip_brief is
  'Structured trip-planner brief. Shape owned by lib/validations/trip-planner.ts; validated before write. Never contains contact details — those are the enquiry''s own columns.';

comment on column public.enquiries.budget_basis is
  'per_person | total. estimated_budget is meaningless without it.';

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'enquiries_budget_basis_allowed'
  ) then
    alter table public.enquiries add constraint enquiries_budget_basis_allowed
      check (budget_basis is null or budget_basis in ('per_person', 'total'));
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'enquiries_infants_non_negative'
  ) then
    alter table public.enquiries add constraint enquiries_infants_non_negative
      check (number_of_infants between 0 and 20);
  end if;

  -- A brief is a JSON object, never an array or a bare scalar.
  if not exists (
    select 1 from pg_constraint where conname = 'enquiries_trip_brief_is_object'
  ) then
    alter table public.enquiries add constraint enquiries_trip_brief_is_object
      check (trip_brief is null or jsonb_typeof(trip_brief) = 'object');
  end if;
end
$$;

-- ---------------------------------------------------------------------------
-- Indexes
-- ---------------------------------------------------------------------------
create index if not exists enquiries_departure_city_idx
  on public.enquiries (departure_city) where deleted_at is null;

create index if not exists enquiries_trip_type_idx
  on public.enquiries (trip_type) where deleted_at is null;

-- Only enquiries that came through the planner, newest first — the view a
-- specialist opens when working the planner queue.
create index if not exists enquiries_planner_idx
  on public.enquiries (created_at desc)
  where trip_brief is not null and deleted_at is null;

-- ---------------------------------------------------------------------------
-- submit_trip_plan
--
-- The planner's write path. Mirrors submit_enquiry (rate limited, consent
-- required, SECURITY DEFINER so no anon INSERT policy is needed) and adds the
-- brief. Kept separate rather than adding twenty parameters to submit_enquiry,
-- so the contact form's signature stays small.
-- ---------------------------------------------------------------------------
create or replace function public.submit_trip_plan(
  p_full_name       text,
  p_email           text,
  p_message         text,
  p_brief           jsonb,
  p_phone           text default null,
  p_country         text default null,
  p_package_id      uuid default null,
  p_destination_id  uuid default null,
  p_travel_start    date default null,
  p_travel_end      date default null,
  p_adults          integer default 1,
  p_children        integer default 0,
  p_infants         integer default 0,
  p_budget          numeric default null,
  p_budget_basis    text default null,
  p_currency        text default 'AED',
  p_departure_city  text default null,
  p_trip_type       text default null,
  p_contact_method  text default 'email',
  p_consent         boolean default false,
  p_rate_key        text default null,
  p_ip              text default null,
  p_user_agent      text default null
)
returns table (enquiry_number text)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_row public.enquiries;
begin
  if not p_consent then
    raise exception 'Consent is required before a plan can be submitted'
      using errcode = '23514';
  end if;

  if jsonb_typeof(p_brief) is distinct from 'object' then
    raise exception 'The trip brief was not in the expected format'
      using errcode = '22023';
  end if;

  if p_rate_key is not null then
    if not public.check_submission_rate_limit(p_rate_key, 'trip_plan', 5, interval '1 hour') then
      raise exception 'Too many requests from this sender. Please try again later.'
        using errcode = '53400';
    end if;
  end if;

  insert into public.enquiries (
    package_id, destination_id, customer_id,
    full_name, email, phone, country,
    travel_start_date, travel_end_date,
    number_of_adults, number_of_children, number_of_infants,
    estimated_budget, budget_basis, currency, message,
    preferred_contact_method, source,
    trip_brief, departure_city, trip_type,
    consent_given, consent_given_at,
    submitted_ip, submitted_user_agent
  )
  values (
    p_package_id, p_destination_id, auth.uid(),
    trim(p_full_name), lower(trim(p_email)),
    nullif(trim(coalesce(p_phone, '')), ''),
    nullif(trim(coalesce(p_country, '')), ''),
    p_travel_start, p_travel_end,
    greatest(coalesce(p_adults, 1), 1),
    greatest(coalesce(p_children, 0), 0),
    greatest(coalesce(p_infants, 0), 0),
    p_budget, p_budget_basis, coalesce(nullif(p_currency, ''), 'AED'),
    trim(p_message),
    p_contact_method, 'trip-planner',
    p_brief, p_departure_city, p_trip_type,
    true, now(),
    case when p_ip ~ '^[0-9a-fA-F:.]+$' then p_ip::inet else null end,
    left(p_user_agent, 500)
  )
  returning * into v_row;

  insert into public.notification_outbox (event, recipient_email, payload, idempotency_key)
  values (
    'enquiry_received',
    v_row.email,
    jsonb_build_object(
      'enquiry_number', v_row.enquiry_number,
      'full_name', v_row.full_name,
      'source', 'trip-planner'
    ),
    'enquiry_received:' || v_row.id::text
  )
  on conflict (idempotency_key) do nothing;

  return query select v_row.enquiry_number;
end;
$$;

revoke all on function public.submit_trip_plan(
  text, text, text, jsonb, text, text, uuid, uuid, date, date,
  integer, integer, integer, numeric, text, text, text, text, text,
  boolean, text, text, text
) from public;

grant execute on function public.submit_trip_plan(
  text, text, text, jsonb, text, text, uuid, uuid, date, date,
  integer, integer, integer, numeric, text, text, text, text, text,
  boolean, text, text, text
) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- dashboard_summary — add the planner stream
--
-- Replaces the function from migration 003 with one extra figure. Planner
-- briefs convert at a different rate to contact-form enquiries, so counting
-- them together hides the thing worth knowing.
-- ---------------------------------------------------------------------------
create or replace function public.dashboard_summary(
  p_from timestamptz default null,
  p_to   timestamptz default null
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_from timestamptz := coalesce(p_from, '-infinity'::timestamptz);
  v_to   timestamptz := coalesce(p_to, 'infinity'::timestamptz);
  v_base jsonb;
begin
  if not public.is_staff() then
    raise exception 'Not authorised' using errcode = '42501';
  end if;

  select jsonb_build_object(
    'total_enquiries', (
      select count(*) from public.enquiries
      where deleted_at is null and created_at between v_from and v_to
    ),
    'new_enquiries', (
      select count(*) from public.enquiries
      where deleted_at is null and status = 'new' and created_at between v_from and v_to
    ),
    'converted_enquiries', (
      select count(*) from public.enquiries
      where deleted_at is null and status = 'converted' and created_at between v_from and v_to
    ),
    'planner_briefs', (
      select count(*) from public.enquiries
      where deleted_at is null and trip_brief is not null
        and created_at between v_from and v_to
    ),
    'planner_converted', (
      select count(*) from public.enquiries
      where deleted_at is null and trip_brief is not null
        and status = 'converted' and created_at between v_from and v_to
    ),
    'total_bookings', (
      select count(*) from public.bookings
      where deleted_at is null and created_at between v_from and v_to
    ),
    'pending_bookings', (
      select count(*) from public.bookings
      where deleted_at is null and booking_status in ('pending','under_review')
        and created_at between v_from and v_to
    ),
    'confirmed_bookings', (
      select count(*) from public.bookings
      where deleted_at is null and booking_status = 'confirmed'
        and created_at between v_from and v_to
    ),
    'cancelled_bookings', (
      select count(*) from public.bookings
      where deleted_at is null and booking_status in ('cancelled','rejected')
        and created_at between v_from and v_to
    ),
    'completed_bookings', (
      select count(*) from public.bookings
      where deleted_at is null and booking_status = 'completed'
        and created_at between v_from and v_to
    ),
    'total_customers', (
      select count(*) from public.profiles
      where role = 'customer' and deleted_at is null
    ),
    'active_packages', (
      select count(*) from public.tour_packages
      where deleted_at is null and is_active
    ),
    'active_destinations', (
      select count(*) from public.destinations
      where deleted_at is null and is_active
    ),
    'upcoming_departures', (
      select count(*) from public.bookings
      where deleted_at is null
        and booking_status in ('confirmed','pending','under_review')
        and travel_start_date between current_date and current_date + 30
    ),
    'gross_booking_value', coalesce((
      select sum(total_amount) from public.bookings
      where deleted_at is null
        and booking_status not in ('cancelled','rejected')
        and created_at between v_from and v_to
    ), 0),
    'amount_received', coalesce((
      select sum(amount_paid) from public.bookings
      where deleted_at is null and created_at between v_from and v_to
    ), 0),
    'outstanding_amount', coalesce((
      select sum(total_amount - amount_paid) from public.bookings
      where deleted_at is null
        and booking_status not in ('cancelled','rejected','refunded')
        and created_at between v_from and v_to
    ), 0)
  ) into v_base;

  return v_base;
end;
$$;

grant execute on function public.dashboard_summary(timestamptz, timestamptz) to authenticated;
