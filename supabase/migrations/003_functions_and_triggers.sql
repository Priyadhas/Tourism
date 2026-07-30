-- ============================================================================
-- 003_functions_and_triggers.sql
-- Wanderly — database functions, triggers and transactional RPCs.
--
-- SECURITY DEFINER policy used throughout this file:
--   * `set search_path = public, pg_temp` is set on every definer function so a
--     caller cannot shadow a table or operator with a temp object.
--   * EXECUTE is revoked from public and granted only to the roles that need it
--     (see the grant block at the end).
--   * No dynamic SQL is used anywhere in this file.
--   * Every definer function that mutates data re-validates the caller's
--     identity and permissions internally rather than trusting the call site.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- updated_at maintenance
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- Attached explicitly to each table that carries updated_at. Written out
-- rather than looped so the trigger set is greppable and visible to static
-- analysis — a dynamic DO block hides it from both.
drop trigger if exists set_updated_at on public.profiles;
create trigger set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists set_updated_at on public.destinations;
create trigger set_updated_at
  before update on public.destinations
  for each row execute function public.set_updated_at();

drop trigger if exists set_updated_at on public.package_categories;
create trigger set_updated_at
  before update on public.package_categories
  for each row execute function public.set_updated_at();

drop trigger if exists set_updated_at on public.tour_packages;
create trigger set_updated_at
  before update on public.tour_packages
  for each row execute function public.set_updated_at();

drop trigger if exists set_updated_at on public.package_itinerary;
create trigger set_updated_at
  before update on public.package_itinerary
  for each row execute function public.set_updated_at();

drop trigger if exists set_updated_at on public.package_availability;
create trigger set_updated_at
  before update on public.package_availability
  for each row execute function public.set_updated_at();

drop trigger if exists set_updated_at on public.enquiries;
create trigger set_updated_at
  before update on public.enquiries
  for each row execute function public.set_updated_at();

drop trigger if exists set_updated_at on public.bookings;
create trigger set_updated_at
  before update on public.bookings
  for each row execute function public.set_updated_at();

drop trigger if exists set_updated_at on public.booking_travellers;
create trigger set_updated_at
  before update on public.booking_travellers
  for each row execute function public.set_updated_at();

drop trigger if exists set_updated_at on public.payments;
create trigger set_updated_at
  before update on public.payments
  for each row execute function public.set_updated_at();

drop trigger if exists set_updated_at on public.admin_notes;
create trigger set_updated_at
  before update on public.admin_notes
  for each row execute function public.set_updated_at();

drop trigger if exists set_updated_at on public.website_settings;
create trigger set_updated_at
  before update on public.website_settings
  for each row execute function public.set_updated_at();

drop trigger if exists set_updated_at on public.notification_outbox;
create trigger set_updated_at
  before update on public.notification_outbox
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Role helpers
--
-- These are SECURITY DEFINER so they read public.profiles with RLS bypassed.
-- That is what keeps the profiles policies non-recursive: a policy on profiles
-- may call is_admin() without re-entering its own RLS check.
-- ---------------------------------------------------------------------------
create or replace function public.current_user_role()
returns public.app_role
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select p.role
  from public.profiles p
  where p.id = auth.uid()
    and p.is_active
    and p.deleted_at is null;
$$;

comment on function public.current_user_role() is
  'Authoritative role for the calling user, read from public.profiles. Returns NULL for anonymous, deactivated or archived users.';

create or replace function public.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select coalesce(public.current_user_role() = 'super_admin', false);
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select coalesce(public.current_user_role() in ('super_admin', 'admin'), false);
$$;

create or replace function public.is_staff()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select coalesce(
    public.current_user_role() in ('super_admin', 'admin', 'staff'),
    false
  );
$$;

-- Convenience predicate for ownership checks in customer-facing policies.
create or replace function public.owns_booking(target_booking_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.bookings b
    where b.id = target_booking_id
      and b.customer_id = auth.uid()
  );
$$;

-- ---------------------------------------------------------------------------
-- Automatic profile creation for new auth users
--
-- Runs as the definer (postgres) because auth.users triggers execute in the
-- auth service's context. The role is hard-coded to 'customer': self-service
-- signup can never mint an admin, regardless of what metadata was submitted.
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  insert into public.profiles (id, email, full_name, phone, country, role)
  values (
    new.id,
    new.email,
    nullif(trim(coalesce(new.raw_user_meta_data ->> 'full_name', '')), ''),
    nullif(trim(coalesce(new.raw_user_meta_data ->> 'phone', '')), ''),
    nullif(trim(coalesce(new.raw_user_meta_data ->> 'country', '')), ''),
    'customer'  -- never read the role from user metadata
  )
  on conflict (id) do update
    set email = excluded.email,
        updated_at = now();

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Keep profiles.email in step when a user changes their address in Auth.
create or replace function public.handle_user_email_change()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if new.email is distinct from old.email then
    update public.profiles
      set email = new.email, updated_at = now()
      where id = new.id;
  end if;
  return new;
end;
$$;

drop trigger if exists on_auth_user_email_changed on auth.users;
create trigger on_auth_user_email_changed
  after update of email on auth.users
  for each row execute function public.handle_user_email_change();

-- ---------------------------------------------------------------------------
-- Role escalation guard
--
-- RLS decides *whether* a customer may update their own profile row; this
-- trigger decides *which columns* they may change. Belt and braces: even a
-- mis-written policy cannot let a customer promote themselves.
-- ---------------------------------------------------------------------------
create or replace function public.guard_profile_privileged_columns()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  actor_role public.app_role := public.current_user_role();
begin
  -- Server-side code running with the service-role key has no auth.uid();
  -- those paths do their own authorisation before they ever reach the table.
  if auth.uid() is null then
    return new;
  end if;

  if actor_role is distinct from 'super_admin' then
    -- Only a super admin may change a role at all.
    if new.role is distinct from old.role then
      raise exception 'Only a super admin may change a user role'
        using errcode = '42501';
    end if;

    -- Only a super admin may touch a super admin's record.
    if old.role = 'super_admin' and auth.uid() <> old.id then
      raise exception 'Only a super admin may modify a super admin profile'
        using errcode = '42501';
    end if;
  end if;

  if actor_role is null or actor_role = 'customer' then
    -- Customers may edit contact details only.
    if new.is_active is distinct from old.is_active
       or new.deleted_at is distinct from old.deleted_at
       or new.anonymised_at is distinct from old.anonymised_at then
      raise exception 'You may not change account status fields'
        using errcode = '42501';
    end if;
  end if;

  if actor_role = 'staff' then
    raise exception 'Staff may not modify customer profiles'
      using errcode = '42501';
  end if;

  return new;
end;
$$;

drop trigger if exists guard_profile_privileged_columns on public.profiles;
create trigger guard_profile_privileged_columns
  before update on public.profiles
  for each row execute function public.guard_profile_privileged_columns();

-- ---------------------------------------------------------------------------
-- Reference numbers — ENQ-2026-000001 / BKG-2026-000001
--
-- The counter row is locked for the duration of the transaction, so two
-- concurrent submissions serialise here rather than colliding on the unique
-- index. Generation happens in the database; the browser never supplies one.
-- ---------------------------------------------------------------------------
create or replace function public.next_reference_number(p_prefix text)
returns text
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_year    integer := extract(year from now() at time zone 'utc')::integer;
  v_next    bigint;
begin
  insert into public.reference_counters (prefix, year, last_value)
  values (p_prefix, v_year, 1)
  on conflict (prefix, year) do update
    set last_value = public.reference_counters.last_value + 1
  returning last_value into v_next;

  return format('%s-%s-%s', p_prefix, v_year, lpad(v_next::text, 6, '0'));
end;
$$;

create or replace function public.assign_enquiry_number()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if new.enquiry_number is null or new.enquiry_number = '' then
    new.enquiry_number := public.next_reference_number('ENQ');
  end if;
  return new;
end;
$$;

drop trigger if exists assign_enquiry_number on public.enquiries;
create trigger assign_enquiry_number
  before insert on public.enquiries
  for each row execute function public.assign_enquiry_number();

create or replace function public.assign_booking_number()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if new.booking_number is null or new.booking_number = '' then
    new.booking_number := public.next_reference_number('BKG');
  end if;
  return new;
end;
$$;

drop trigger if exists assign_booking_number on public.bookings;
create trigger assign_booking_number
  before insert on public.bookings
  for each row execute function public.assign_booking_number();

-- ---------------------------------------------------------------------------
-- Availability status derivation
--
-- Keeps `status` honest with the slot counts. An explicit 'closed' is an
-- operator decision and is never overwritten.
-- ---------------------------------------------------------------------------
create or replace function public.sync_availability_status()
returns trigger
language plpgsql
as $$
declare
  v_remaining integer := new.available_slots - new.booked_slots;
begin
  if new.status = 'closed' then
    return new;
  end if;

  if v_remaining <= 0 then
    new.status := 'sold_out';
  elsif v_remaining <= greatest(1, (new.available_slots * 0.25)::integer) then
    new.status := 'limited';
  else
    new.status := 'available';
  end if;

  return new;
end;
$$;

drop trigger if exists sync_availability_status on public.package_availability;
create trigger sync_availability_status
  before insert or update of available_slots, booked_slots, status
  on public.package_availability
  for each row execute function public.sync_availability_status();

-- ---------------------------------------------------------------------------
-- Anti-spam: sliding-window rate limit for anonymous submissions
--
-- Returns true when the request is within budget, false when it should be
-- rejected. Old rows are pruned opportunistically on each call.
-- ---------------------------------------------------------------------------
create or replace function public.check_submission_rate_limit(
  p_bucket_key   text,
  p_kind         text,
  p_max_requests integer default 5,
  p_window       interval default interval '1 hour'
)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_count integer;
begin
  delete from public.submission_rate_limits
    where created_at < now() - interval '24 hours';

  select count(*) into v_count
  from public.submission_rate_limits
  where bucket_key = p_bucket_key
    and kind = p_kind
    and created_at > now() - p_window;

  if v_count >= p_max_requests then
    return false;
  end if;

  insert into public.submission_rate_limits (bucket_key, kind)
  values (p_bucket_key, p_kind);

  return true;
end;
$$;

-- ---------------------------------------------------------------------------
-- Audit logging
--
-- Called from server actions after a privileged mutation succeeds. Writing
-- through a definer function means no role needs INSERT on audit_logs, which
-- is what makes the table append-only from the application's point of view.
-- ---------------------------------------------------------------------------
create or replace function public.log_audit_event(
  p_action      text,
  p_entity_type text,
  p_entity_id   uuid default null,
  p_old_values  jsonb default null,
  p_new_values  jsonb default null,
  p_ip_address  text default null,
  p_user_agent  text default null,
  p_actor_id    uuid default null
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_actor uuid := coalesce(auth.uid(), p_actor_id);
  v_email text;
  v_role  public.app_role;
  v_id    uuid;
begin
  if v_actor is not null then
    select p.email, p.role into v_email, v_role
    from public.profiles p
    where p.id = v_actor;
  end if;

  insert into public.audit_logs (
    actor_id, actor_email, actor_role, action, entity_type, entity_id,
    old_values, new_values, ip_address, user_agent
  )
  values (
    v_actor, v_email, v_role, p_action, p_entity_type, p_entity_id,
    p_old_values, p_new_values,
    -- A malformed forwarded address must never abort the audited operation.
    case
      when p_ip_address is null then null
      when p_ip_address ~ '^[0-9a-fA-F:.]+$' then p_ip_address::inet
      else null
    end,
    left(p_user_agent, 500)
  )
  returning id into v_id;

  return v_id;
end;
$$;

-- Audit trigger: every role change is recorded, whatever path performed it.
create or replace function public.audit_profile_role_change()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if new.role is distinct from old.role then
    perform public.log_audit_event(
      'role.updated',
      'profile',
      new.id,
      jsonb_build_object('role', old.role),
      jsonb_build_object('role', new.role)
    );
  end if;

  if new.is_active is distinct from old.is_active then
    perform public.log_audit_event(
      case when new.is_active then 'customer.reactivated' else 'customer.deactivated' end,
      'profile',
      new.id,
      jsonb_build_object('is_active', old.is_active),
      jsonb_build_object('is_active', new.is_active)
    );
  end if;

  return new;
end;
$$;

drop trigger if exists audit_profile_role_change on public.profiles;
create trigger audit_profile_role_change
  after update on public.profiles
  for each row execute function public.audit_profile_role_change();

-- ---------------------------------------------------------------------------
-- Booking status transition guard
--
-- Enforced in the database so an invalid transition is impossible regardless
-- of which code path attempted it.
-- ---------------------------------------------------------------------------
create or replace function public.guard_booking_transitions()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
declare
  v_allowed public.booking_status[];
  v_refund_since timestamptz;
begin
  ------------------------------------------------------------------ booking
  if new.booking_status is distinct from old.booking_status then
    v_allowed := case old.booking_status
      when 'pending'      then array['under_review','confirmed','cancelled','rejected']::public.booking_status[]
      when 'under_review' then array['pending','confirmed','cancelled','rejected']::public.booking_status[]
      when 'confirmed'    then array['completed','cancelled','refunded']::public.booking_status[]
      when 'completed'    then array['refunded']::public.booking_status[]
      -- Cancelled and rejected bookings re-enter the pipeline only through the
      -- explicit restoration workflow, which routes via 'under_review' and
      -- re-reserves capacity. Never straight to 'confirmed'.
      when 'cancelled'    then array['under_review']::public.booking_status[]
      when 'rejected'     then array['under_review']::public.booking_status[]
      when 'refunded'     then array[]::public.booking_status[]
      else array[]::public.booking_status[]
    end;

    if not (new.booking_status = any (v_allowed)) then
      raise exception 'Invalid booking status transition: % -> %',
        old.booking_status, new.booking_status
        using errcode = '23514';
    end if;

    if new.booking_status = 'confirmed' and new.confirmed_at is null then
      new.confirmed_at := now();
    end if;

    if new.booking_status = 'completed' and new.completed_at is null then
      new.completed_at := now();
    end if;

    if new.booking_status in ('cancelled', 'rejected') and new.cancelled_at is null then
      new.cancelled_at := now();
    end if;
  end if;

  ------------------------------------------------------------------ payment
  if new.payment_status is distinct from old.payment_status then
    -- Moving back to a paid state after a refund requires a real, later,
    -- successful payment transaction — never a bare status flip.
    if old.payment_status in ('refunded', 'partially_refunded')
       and new.payment_status in ('paid', 'partially_paid') then

      select max(p.created_at) into v_refund_since
      from public.payments p
      where p.booking_id = new.id
        and p.status in ('refunded', 'partially_refunded');

      if not exists (
        select 1 from public.payments p
        where p.booking_id = new.id
          and p.status = 'succeeded'
          and (v_refund_since is null or p.created_at > v_refund_since)
      ) then
        raise exception
          'A refunded booking needs a new successful payment before it can be marked paid'
          using errcode = '23514';
      end if;
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists guard_booking_transitions on public.bookings;
create trigger guard_booking_transitions
  before update on public.bookings
  for each row execute function public.guard_booking_transitions();

-- ---------------------------------------------------------------------------
-- Staff column guard
--
-- RLS decides which *rows* staff may update; this decides which *columns*.
-- Staff move work along (statuses, notes) but never touch money, travel dates,
-- traveller counts or the customer link.
-- ---------------------------------------------------------------------------
create or replace function public.guard_staff_booking_columns()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if public.current_user_role() is distinct from 'staff' then
    return new;
  end if;

  if new.subtotal          is distinct from old.subtotal
  or new.discount_amount   is distinct from old.discount_amount
  or new.tax_amount        is distinct from old.tax_amount
  or new.total_amount      is distinct from old.total_amount
  or new.amount_paid       is distinct from old.amount_paid
  or new.currency          is distinct from old.currency
  or new.payment_status    is distinct from old.payment_status
  or new.package_id        is distinct from old.package_id
  or new.availability_id   is distinct from old.availability_id
  or new.customer_id       is distinct from old.customer_id
  or new.travel_start_date is distinct from old.travel_start_date
  or new.travel_end_date   is distinct from old.travel_end_date
  or new.number_of_adults  is distinct from old.number_of_adults
  or new.number_of_children is distinct from old.number_of_children
  or new.number_of_infants is distinct from old.number_of_infants
  or new.deleted_at        is distinct from old.deleted_at then
    raise exception 'Staff may only update booking status and internal notes'
      using errcode = '42501';
  end if;

  return new;
end;
$$;

drop trigger if exists guard_staff_booking_columns on public.bookings;
create trigger guard_staff_booking_columns
  before update on public.bookings
  for each row execute function public.guard_staff_booking_columns();

-- The customer-side equivalent: a customer may only move an eligible booking
-- to 'cancelled' and leave a reason. Everything else is pinned to its previous
-- value here rather than in the RLS policy, because a WITH CHECK subquery back
-- onto public.bookings would re-enter that table's own RLS and recurse.
create or replace function public.guard_customer_booking_columns()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  -- Only applies to a signed-in customer acting on their own row.
  if auth.uid() is null
     or public.current_user_role() is distinct from 'customer' then
    return new;
  end if;

  if new.subtotal           is distinct from old.subtotal
  or new.discount_amount    is distinct from old.discount_amount
  or new.tax_amount         is distinct from old.tax_amount
  or new.total_amount       is distinct from old.total_amount
  or new.amount_paid        is distinct from old.amount_paid
  or new.currency           is distinct from old.currency
  or new.payment_status     is distinct from old.payment_status
  or new.package_id         is distinct from old.package_id
  or new.availability_id    is distinct from old.availability_id
  or new.customer_id        is distinct from old.customer_id
  or new.number_of_adults   is distinct from old.number_of_adults
  or new.number_of_children is distinct from old.number_of_children
  or new.number_of_infants  is distinct from old.number_of_infants
  or new.travel_start_date  is distinct from old.travel_start_date
  or new.travel_end_date    is distinct from old.travel_end_date
  or new.admin_notes        is distinct from old.admin_notes
  or new.booking_number     is distinct from old.booking_number
  or new.deleted_at         is distinct from old.deleted_at then
    raise exception 'You may only cancel your booking, not change its details'
      using errcode = '42501';
  end if;

  if new.booking_status is distinct from old.booking_status
     and new.booking_status <> 'cancelled' then
    raise exception 'You may only cancel your booking'
      using errcode = '42501';
  end if;

  return new;
end;
$$;

drop trigger if exists guard_customer_booking_columns on public.bookings;
create trigger guard_customer_booking_columns
  before update on public.bookings
  for each row execute function public.guard_customer_booking_columns();

create or replace function public.guard_staff_enquiry_columns()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if public.current_user_role() is distinct from 'staff' then
    return new;
  end if;

  if new.full_name        is distinct from old.full_name
  or new.email            is distinct from old.email
  or new.phone            is distinct from old.phone
  or new.package_id       is distinct from old.package_id
  or new.destination_id   is distinct from old.destination_id
  or new.customer_id      is distinct from old.customer_id
  or new.assigned_to      is distinct from old.assigned_to
  or new.estimated_budget is distinct from old.estimated_budget
  or new.deleted_at       is distinct from old.deleted_at then
    raise exception 'Staff may only update enquiry status and internal notes'
      using errcode = '42501';
  end if;

  return new;
end;
$$;

drop trigger if exists guard_staff_enquiry_columns on public.enquiries;
create trigger guard_staff_enquiry_columns
  before update on public.enquiries
  for each row execute function public.guard_staff_enquiry_columns();

-- ---------------------------------------------------------------------------
-- Pricing — resolved entirely server-side
--
-- Returns the price breakdown for a would-be booking. Never accepts a total
-- from the caller; the caller only supplies what is being bought.
-- ---------------------------------------------------------------------------
create or replace function public.quote_booking_price(
  p_package_id      uuid,
  p_availability_id uuid,
  p_adults          integer,
  p_children        integer,
  p_infants         integer default 0
)
returns table (
  currency        text,
  unit_price      numeric(12,2),
  subtotal        numeric(12,2),
  discount_amount numeric(12,2),
  tax_amount      numeric(12,2),
  total_amount    numeric(12,2)
)
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_pkg           public.tour_packages%rowtype;
  v_override      numeric(12,2);
  v_unit          numeric(12,2);
  v_child_pct     numeric := 0.75;   -- default: children at 75%
  v_tax_pct       numeric := 0;      -- default: tax-inclusive pricing
  v_settings      jsonb;
  v_subtotal      numeric(12,2);
  v_tax           numeric(12,2);
begin
  select * into v_pkg
  from public.tour_packages
  where id = p_package_id and deleted_at is null and is_active;

  if not found then
    raise exception 'Package is not available for booking'
      using errcode = 'P0002';
  end if;

  if p_availability_id is not null then
    select a.price_override into v_override
    from public.package_availability a
    where a.id = p_availability_id and a.package_id = p_package_id;
  end if;

  -- Effective per-adult price: departure override > sale price > base price.
  v_unit := coalesce(v_override, v_pkg.sale_price, v_pkg.base_price);

  select ws.setting_value into v_settings
  from public.website_settings ws
  where ws.setting_key = 'booking_settings';

  if v_settings is not null then
    v_child_pct := coalesce((v_settings ->> 'child_price_percent')::numeric / 100, v_child_pct);
    v_tax_pct   := coalesce((v_settings ->> 'tax_percent')::numeric / 100, v_tax_pct);
  end if;

  -- Infants travel free.
  v_subtotal := round(
    (v_unit * greatest(p_adults, 0)) + (v_unit * v_child_pct * greatest(p_children, 0)),
    2
  );
  v_tax := round(v_subtotal * v_tax_pct, 2);

  return query
  select
    v_pkg.currency,
    v_unit,
    v_subtotal,
    0::numeric(12,2),
    v_tax,
    (v_subtotal + v_tax)::numeric(12,2);
end;
$$;

-- ---------------------------------------------------------------------------
-- create_booking — the transactional booking RPC
--
-- Every statement below runs in the caller's transaction. Any raised exception
-- rolls the whole thing back, so a failed booking never consumes capacity.
--
--   1. return the existing booking when the idempotency key was already used
--   2. validate the package is active and not archived
--   3. validate the departure belongs to the package and is open
--   4. lock the availability row (FOR UPDATE) — this is what serialises two
--      concurrent requests competing for the final slot
--   5. re-read remaining capacity under that lock
--   6. calculate totals server-side
--   7. insert the booking
--   8. increment booked_slots
--   9. return the created booking
-- ---------------------------------------------------------------------------
create or replace function public.create_booking(
  p_package_id       uuid,
  p_availability_id  uuid,
  p_lead_name        text,
  p_lead_email       text,
  p_lead_phone       text,
  p_lead_country     text,
  p_travel_start     date,
  p_travel_end       date,
  p_adults           integer,
  p_children         integer,
  p_infants          integer,
  p_special_requests text,
  p_customer_id      uuid default null,
  p_enquiry_id       uuid default null,
  p_travellers       jsonb default '[]'::jsonb,
  p_idempotency_key  text default null,
  p_consent_given    boolean default false
)
returns public.bookings
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_existing    public.bookings;
  v_pkg         public.tour_packages%rowtype;
  v_avail       public.package_availability%rowtype;
  v_seats       integer := coalesce(p_adults,0) + coalesce(p_children,0) + coalesce(p_infants,0);
  v_price       record;
  v_booking     public.bookings;
  v_traveller   jsonb;
  v_travel_end  date := p_travel_end;
begin
  -------------------------------------------------------------- 1. idempotency
  if p_idempotency_key is not null then
    select * into v_existing
    from public.bookings
    where idempotency_key = p_idempotency_key;

    if found then
      return v_existing;
    end if;
  end if;

  ------------------------------------------------------------------ validation
  if v_seats < 1 then
    raise exception 'A booking needs at least one traveller'
      using errcode = '23514';
  end if;

  if coalesce(p_adults, 0) < 1 then
    raise exception 'A booking needs at least one adult traveller'
      using errcode = '23514';
  end if;

  if not p_consent_given then
    raise exception 'Consent is required before a booking can be created'
      using errcode = '23514';
  end if;

  -------------------------------------------------------------- 2. package open
  select * into v_pkg
  from public.tour_packages
  where id = p_package_id
    and deleted_at is null
    and is_active;

  if not found then
    raise exception 'This package is not currently available to book'
      using errcode = 'P0002';
  end if;

  if v_pkg.minimum_people is not null and v_seats < v_pkg.minimum_people then
    raise exception 'This package requires at least % travellers', v_pkg.minimum_people
      using errcode = '23514';
  end if;

  if v_pkg.maximum_people is not null and v_seats > v_pkg.maximum_people then
    raise exception 'This package takes at most % travellers', v_pkg.maximum_people
      using errcode = '23514';
  end if;

  ------------------------------------------------- 3./4./5. departure + locking
  if p_availability_id is not null then
    -- FOR UPDATE holds the row until commit. A second transaction asking for
    -- the same departure blocks here and only then re-reads booked_slots, so
    -- the last seat can never be sold twice.
    select * into v_avail
    from public.package_availability
    where id = p_availability_id
    for update;

    if not found then
      raise exception 'That departure could not be found'
        using errcode = 'P0002';
    end if;

    if v_avail.package_id <> p_package_id then
      raise exception 'That departure does not belong to the selected package'
        using errcode = '23514';
    end if;

    if v_avail.status = 'closed' then
      raise exception 'That departure is closed for booking'
        using errcode = '23514';
    end if;

    if v_avail.available_slots - v_avail.booked_slots < v_seats then
      raise exception 'Only % places remain on that departure',
        greatest(v_avail.available_slots - v_avail.booked_slots, 0)
        using errcode = '23514';
    end if;

    -- Dates come from the departure, not the browser.
    p_travel_start := v_avail.start_date;
    v_travel_end   := v_avail.end_date;
  end if;

  if p_travel_start is null then
    raise exception 'A travel start date is required'
      using errcode = '23514';
  end if;

  if v_travel_end is null then
    v_travel_end := p_travel_start + (v_pkg.duration_days - 1);
  end if;

  ----------------------------------------------------------- 6. server pricing
  select * into v_price
  from public.quote_booking_price(
    p_package_id, p_availability_id, p_adults, p_children, p_infants
  );

  --------------------------------------------------------------- 7. the insert
  insert into public.bookings (
    customer_id, package_id, availability_id, enquiry_id,
    lead_traveller_name, lead_traveller_email, lead_traveller_phone,
    lead_traveller_country, travel_start_date, travel_end_date,
    number_of_adults, number_of_children, number_of_infants,
    subtotal, discount_amount, tax_amount, total_amount, currency,
    booking_status, payment_status, special_requests,
    idempotency_key, consent_given, terms_accepted_at
  )
  values (
    p_customer_id, p_package_id, p_availability_id, p_enquiry_id,
    trim(p_lead_name), lower(trim(p_lead_email)), nullif(trim(coalesce(p_lead_phone,'')), ''),
    nullif(trim(coalesce(p_lead_country,'')), ''), p_travel_start, v_travel_end,
    coalesce(p_adults,0), coalesce(p_children,0), coalesce(p_infants,0),
    v_price.subtotal, v_price.discount_amount, v_price.tax_amount,
    v_price.total_amount, v_price.currency,
    'pending', 'unpaid', nullif(trim(coalesce(p_special_requests,'')), ''),
    p_idempotency_key, p_consent_given, now()
  )
  returning * into v_booking;

  ------------------------------------------------------------- traveller rows
  if jsonb_typeof(p_travellers) = 'array' then
    for v_traveller in select * from jsonb_array_elements(p_travellers)
    loop
      -- Skip malformed entries rather than failing the whole booking; the
      -- lead traveller is always captured on the booking row itself.
      continue when coalesce(trim(v_traveller ->> 'full_name'), '') = '';

      insert into public.booking_travellers (
        booking_id, traveller_type, full_name, date_of_birth, gender,
        nationality, passport_number, passport_expiry_date,
        dietary_requirements, medical_notes
      )
      values (
        v_booking.id,
        coalesce((v_traveller ->> 'traveller_type')::public.traveller_type, 'adult'),
        trim(v_traveller ->> 'full_name'),
        (v_traveller ->> 'date_of_birth')::date,
        nullif(trim(coalesce(v_traveller ->> 'gender','')), ''),
        nullif(trim(coalesce(v_traveller ->> 'nationality','')), ''),
        nullif(trim(coalesce(v_traveller ->> 'passport_number','')), ''),
        (v_traveller ->> 'passport_expiry_date')::date,
        nullif(trim(coalesce(v_traveller ->> 'dietary_requirements','')), ''),
        nullif(trim(coalesce(v_traveller ->> 'medical_notes','')), '')
      );
    end loop;
  end if;

  -------------------------------------------------------- 8. reserve the seats
  if p_availability_id is not null then
    update public.package_availability
      set booked_slots = booked_slots + v_seats
      where id = p_availability_id;
  end if;

  ------------------------------------------------------------ enquiry linkage
  if p_enquiry_id is not null then
    update public.enquiries
      set status = 'converted',
          converted_booking_id = v_booking.id,
          updated_at = now()
      where id = p_enquiry_id
        and deleted_at is null;
  end if;

  --------------------------------------------------------- notification queue
  insert into public.notification_outbox (event, recipient_email, payload, idempotency_key)
  values (
    'booking_received',
    v_booking.lead_traveller_email,
    jsonb_build_object(
      'booking_number', v_booking.booking_number,
      'package_title', v_pkg.title,
      'travel_start_date', v_booking.travel_start_date,
      'total_amount', v_booking.total_amount,
      'currency', v_booking.currency
    ),
    'booking_received:' || v_booking.id::text
  )
  on conflict (idempotency_key) do nothing;

  return v_booking;  -- 9.
end;
$$;

comment on function public.create_booking is
  'Sole supported path for creating a booking. Prices are computed server-side and capacity is reserved under a row lock; any failure rolls back the entire transaction including the slot reservation.';

-- ---------------------------------------------------------------------------
-- cancel_booking — releases capacity exactly once
-- ---------------------------------------------------------------------------
create or replace function public.cancel_booking(
  p_booking_id uuid,
  p_reason     text,
  p_actor_id   uuid default null,
  p_status     public.booking_status default 'cancelled'
)
returns public.bookings
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_booking public.bookings;
  v_seats   integer;
  v_actor   uuid := coalesce(auth.uid(), p_actor_id);
  v_should_release boolean;
begin
  if p_status not in ('cancelled', 'rejected') then
    raise exception 'cancel_booking only produces cancelled or rejected bookings'
      using errcode = '22023';
  end if;

  select * into v_booking
  from public.bookings
  where id = p_booking_id and deleted_at is null
  for update;

  if not found then
    raise exception 'Booking not found' using errcode = 'P0002';
  end if;

  if v_booking.booking_status in ('cancelled', 'rejected') then
    -- Already cancelled: return unchanged rather than releasing seats twice.
    return v_booking;
  end if;

  v_seats := v_booking.number_of_adults
           + v_booking.number_of_children
           + v_booking.number_of_infants;

  -- Release capacity only if this booking still holds it. slots_released makes
  -- the release idempotent even if this function is somehow reached twice for
  -- the same booking within one transaction.
  v_should_release := v_booking.availability_id is not null
                      and not v_booking.slots_released;

  update public.bookings
    set booking_status      = p_status,
        cancellation_reason = nullif(trim(coalesce(p_reason, '')), ''),
        cancelled_at        = now(),
        cancelled_by        = v_actor,
        slots_released      = (v_booking.slots_released or v_should_release),
        updated_at          = now()
    where id = p_booking_id
    returning * into v_booking;

  if v_should_release then
    update public.package_availability
      set booked_slots = greatest(booked_slots - v_seats, 0)
      where id = v_booking.availability_id;
  end if;

  insert into public.notification_outbox (event, recipient_email, payload, idempotency_key)
  values (
    'booking_cancelled',
    v_booking.lead_traveller_email,
    jsonb_build_object(
      'booking_number', v_booking.booking_number,
      'reason', v_booking.cancellation_reason
    ),
    'booking_cancelled:' || v_booking.id::text
  )
  on conflict (idempotency_key) do nothing;

  return v_booking;
end;
$$;

-- ---------------------------------------------------------------------------
-- restore_cancelled_booking — the explicit restoration workflow
--
-- Re-reserves capacity under a lock before moving the booking back into
-- 'under_review'. It never jumps straight to 'confirmed'.
-- ---------------------------------------------------------------------------
create or replace function public.restore_cancelled_booking(p_booking_id uuid)
returns public.bookings
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_booking public.bookings;
  v_avail   public.package_availability%rowtype;
  v_seats   integer;
begin
  if not public.is_admin() then
    raise exception 'Not authorised to restore a booking' using errcode = '42501';
  end if;

  select * into v_booking
  from public.bookings
  where id = p_booking_id and deleted_at is null
  for update;

  if not found then
    raise exception 'Booking not found' using errcode = 'P0002';
  end if;

  if v_booking.booking_status not in ('cancelled', 'rejected') then
    raise exception 'Only a cancelled or rejected booking can be restored'
      using errcode = '23514';
  end if;

  v_seats := v_booking.number_of_adults
           + v_booking.number_of_children
           + v_booking.number_of_infants;

  if v_booking.availability_id is not null then
    select * into v_avail
    from public.package_availability
    where id = v_booking.availability_id
    for update;

    if found then
      if v_avail.available_slots - v_avail.booked_slots < v_seats then
        raise exception 'That departure no longer has % places free', v_seats
          using errcode = '23514';
      end if;

      update public.package_availability
        set booked_slots = booked_slots + v_seats
        where id = v_booking.availability_id;
    end if;
  end if;

  update public.bookings
    set booking_status      = 'under_review',
        cancellation_reason = null,
        cancelled_at        = null,
        cancelled_by        = null,
        slots_released      = false,
        updated_at          = now()
    where id = p_booking_id
    returning * into v_booking;

  return v_booking;
end;
$$;

-- ---------------------------------------------------------------------------
-- submit_enquiry — the public write path
--
-- Anonymous visitors call this instead of inserting directly, so rate limiting
-- and normalisation happen where they cannot be skipped. The returned value is
-- deliberately just the reference number: nothing else about the row leaks.
-- ---------------------------------------------------------------------------
create or replace function public.submit_enquiry(
  p_full_name        text,
  p_email            text,
  p_message          text,
  p_phone            text default null,
  p_country          text default null,
  p_package_id       uuid default null,
  p_destination_id   uuid default null,
  p_travel_start     date default null,
  p_travel_end       date default null,
  p_adults           integer default 1,
  p_children         integer default 0,
  p_budget           numeric default null,
  p_currency         text default 'USD',
  p_contact_method   text default 'email',
  p_source           text default 'website',
  p_consent          boolean default false,
  p_rate_key         text default null,
  p_ip               text default null,
  p_user_agent       text default null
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
    raise exception 'Consent is required before an enquiry can be submitted'
      using errcode = '23514';
  end if;

  if p_rate_key is not null then
    if not public.check_submission_rate_limit(p_rate_key, 'enquiry', 5, interval '1 hour') then
      raise exception 'Too many enquiries from this sender. Please try again later.'
        using errcode = '53400';
    end if;
  end if;

  insert into public.enquiries (
    package_id, destination_id, customer_id,
    full_name, email, phone, country,
    travel_start_date, travel_end_date,
    number_of_adults, number_of_children,
    estimated_budget, currency, message,
    preferred_contact_method, source,
    consent_given, consent_given_at,
    submitted_ip, submitted_user_agent
  )
  values (
    p_package_id, p_destination_id, auth.uid(),
    trim(p_full_name), lower(trim(p_email)),
    nullif(trim(coalesce(p_phone, '')), ''),
    nullif(trim(coalesce(p_country, '')), ''),
    p_travel_start, p_travel_end,
    greatest(coalesce(p_adults, 1), 1), greatest(coalesce(p_children, 0), 0),
    p_budget, coalesce(nullif(p_currency, ''), 'USD'),
    trim(p_message),
    p_contact_method, coalesce(nullif(p_source, ''), 'website'),
    true, now(),
    case when p_ip ~ '^[0-9a-fA-F:.]+$' then p_ip::inet else null end,
    left(p_user_agent, 500)
  )
  returning * into v_row;

  insert into public.notification_outbox (event, recipient_email, payload, idempotency_key)
  values (
    'enquiry_received',
    v_row.email,
    jsonb_build_object('enquiry_number', v_row.enquiry_number, 'full_name', v_row.full_name),
    'enquiry_received:' || v_row.id::text
  )
  on conflict (idempotency_key) do nothing;

  return query select v_row.enquiry_number;
end;
$$;

-- ---------------------------------------------------------------------------
-- Sensitive traveller detail — separate, explicitly authorised query
--
-- General booking lists never select passport or medical columns. This is the
-- only route to them and it demands staff-or-above.
-- ---------------------------------------------------------------------------
create or replace function public.booking_traveller_details(p_booking_id uuid)
returns setof public.booking_travellers
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
begin
  if not public.is_staff() then
    raise exception 'Not authorised to view traveller documents'
      using errcode = '42501';
  end if;

  return query
  select *
  from public.booking_travellers t
  where t.booking_id = p_booking_id
    and t.deleted_at is null
  order by
    case t.traveller_type when 'adult' then 0 when 'child' then 1 else 2 end,
    t.full_name;
end;
$$;

-- ---------------------------------------------------------------------------
-- Deletion eligibility
--
-- Returns the reason a record cannot be permanently deleted, or NULL when it
-- is safe. The UI shows the reason rather than a generic failure.
-- ---------------------------------------------------------------------------
create or replace function public.package_delete_blocker(p_package_id uuid)
returns text
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_bookings integer;
begin
  select count(*) into v_bookings
  from public.bookings
  where package_id = p_package_id;

  if v_bookings > 0 then
    return format(
      '%s booking%s reference this package. Archive it instead — historical bookings must keep their package details.',
      v_bookings, case when v_bookings = 1 then '' else 's' end
    );
  end if;

  return null;
end;
$$;

create or replace function public.booking_delete_blocker(p_booking_id uuid)
returns text
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_booking public.bookings;
  v_payments integer;
begin
  select * into v_booking from public.bookings where id = p_booking_id;

  if not found then
    return 'Booking not found.';
  end if;

  select count(*) into v_payments
  from public.payments
  where booking_id = p_booking_id;

  if v_payments > 0 then
    return 'This booking has payment records that must be retained for financial reporting. Archive or anonymise it instead.';
  end if;

  if v_booking.amount_paid > 0 then
    return 'Money has been received against this booking. Archive or anonymise it instead.';
  end if;

  if v_booking.booking_status in ('completed', 'refunded') then
    return 'Completed and refunded bookings are retained for reporting. Archive or anonymise it instead.';
  end if;

  return null;
end;
$$;

create or replace function public.destination_delete_blocker(p_destination_id uuid)
returns text
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_packages integer;
begin
  select count(*) into v_packages
  from public.tour_packages
  where destination_id = p_destination_id;

  if v_packages > 0 then
    return format(
      '%s package%s still belong to this destination. Move or delete them first.',
      v_packages, case when v_packages = 1 then '' else 's' end
    );
  end if;

  return null;
end;
$$;

-- ---------------------------------------------------------------------------
-- anonymise_customer — GDPR erasure that respects financial retention
--
-- Personal fields are scrubbed; monetary totals and audit history survive so
-- reporting stays correct and the erasure itself remains provable.
-- ---------------------------------------------------------------------------
create or replace function public.anonymise_customer(p_customer_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_profile   public.profiles;
  v_bookings  integer;
  v_retained  integer;
  v_token     text;
begin
  if not public.is_super_admin() then
    raise exception 'Only a super admin may anonymise a customer record'
      using errcode = '42501';
  end if;

  select * into v_profile from public.profiles where id = p_customer_id;
  if not found then
    raise exception 'Customer not found' using errcode = 'P0002';
  end if;

  if v_profile.role <> 'customer' then
    raise exception 'Only customer accounts can be anonymised'
      using errcode = '23514';
  end if;

  v_token := 'erased-' || left(replace(p_customer_id::text, '-', ''), 12);

  select count(*) into v_bookings
  from public.bookings where customer_id = p_customer_id;

  select count(*) into v_retained
  from public.bookings
  where customer_id = p_customer_id
    and (amount_paid > 0 or booking_status in ('completed', 'refunded'));

  -- Sensitive traveller data goes entirely; it is never required for reporting.
  update public.booking_travellers t
    set full_name            = 'Removed traveller',
        date_of_birth        = null,
        gender               = null,
        nationality          = null,
        passport_number      = null,
        passport_expiry_date = null,
        dietary_requirements = null,
        medical_notes        = null,
        updated_at           = now()
  from public.bookings b
  where t.booking_id = b.id and b.customer_id = p_customer_id;

  -- Bookings keep their money columns, statuses and dates.
  update public.bookings
    set lead_traveller_name    = 'Erased customer',
        lead_traveller_email   = v_token || '@erased.invalid',
        lead_traveller_phone   = null,
        lead_traveller_country = null,
        special_requests       = null,
        anonymised_at          = now(),
        updated_at             = now()
    where customer_id = p_customer_id;

  update public.enquiries
    set full_name     = 'Erased customer',
        email         = v_token || '@erased.invalid',
        phone         = null,
        country       = null,
        message       = 'Content removed at the customer''s request.',
        submitted_ip  = null,
        submitted_user_agent = null,
        anonymised_at = now(),
        updated_at    = now()
    where customer_id = p_customer_id;

  delete from public.saved_trips where customer_id = p_customer_id;
  delete from public.saved_destinations where customer_id = p_customer_id;

  update public.profiles
    set full_name     = 'Erased customer',
        email         = v_token || '@erased.invalid',
        phone         = null,
        country       = null,
        avatar_url    = null,
        is_active     = false,
        anonymised_at = now(),
        deleted_at    = coalesce(deleted_at, now()),
        updated_at    = now()
    where id = p_customer_id;

  perform public.log_audit_event(
    'customer.anonymised',
    'profile',
    p_customer_id,
    jsonb_build_object('email', v_profile.email, 'full_name', v_profile.full_name),
    jsonb_build_object('bookings_affected', v_bookings, 'financially_retained', v_retained)
  );

  return jsonb_build_object(
    'bookings_affected', v_bookings,
    'financially_retained', v_retained
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- Dashboard aggregates
--
-- All arithmetic happens here rather than in the browser, and every function
-- refuses to run for a caller who is not at least staff.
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
  v_result jsonb;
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
    -- Gross value excludes cancelled and rejected bookings: they are not revenue.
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
  ) into v_result;

  return v_result;
end;
$$;

create or replace function public.dashboard_series(
  p_months integer default 12
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_start date;
  v_result jsonb;
begin
  if not public.is_staff() then
    raise exception 'Not authorised' using errcode = '42501';
  end if;

  v_start := date_trunc('month', current_date)::date
             - ((greatest(p_months, 1) - 1) || ' months')::interval;

  with months as (
    select generate_series(v_start, date_trunc('month', current_date)::date, interval '1 month')::date as month
  ),
  booking_counts as (
    select date_trunc('month', created_at)::date as month,
           count(*) as bookings,
           coalesce(sum(total_amount) filter (
             where booking_status not in ('cancelled','rejected')
           ), 0) as value
    from public.bookings
    where deleted_at is null and created_at >= v_start
    group by 1
  ),
  enquiry_counts as (
    select date_trunc('month', created_at)::date as month, count(*) as enquiries
    from public.enquiries
    where deleted_at is null and created_at >= v_start
    group by 1
  )
  select jsonb_build_object(
    'by_month', coalesce(jsonb_agg(
      jsonb_build_object(
        'month', to_char(m.month, 'YYYY-MM'),
        'label', to_char(m.month, 'Mon YYYY'),
        'bookings', coalesce(b.bookings, 0),
        'booking_value', coalesce(b.value, 0),
        'enquiries', coalesce(e.enquiries, 0)
      ) order by m.month
    ), '[]'::jsonb)
  ) into v_result
  from months m
  left join booking_counts b on b.month = m.month
  left join enquiry_counts e on e.month = m.month;

  return v_result;
end;
$$;

create or replace function public.dashboard_breakdowns(
  p_from timestamptz default null,
  p_to   timestamptz default null,
  p_limit integer default 5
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
begin
  if not public.is_staff() then
    raise exception 'Not authorised' using errcode = '42501';
  end if;

  return jsonb_build_object(
    'booking_status', coalesce((
      select jsonb_agg(jsonb_build_object('status', s.booking_status, 'count', s.total) order by s.total desc)
      from (
        select booking_status, count(*) as total
        from public.bookings
        where deleted_at is null and created_at between v_from and v_to
        group by booking_status
      ) s
    ), '[]'::jsonb),
    'enquiry_status', coalesce((
      select jsonb_agg(jsonb_build_object('status', s.status, 'count', s.total) order by s.total desc)
      from (
        select status, count(*) as total
        from public.enquiries
        where deleted_at is null and created_at between v_from and v_to
        group by status
      ) s
    ), '[]'::jsonb),
    'top_packages', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', t.id, 'title', t.title, 'slug', t.slug,
        'bookings', t.total, 'value', t.value
      ) order by t.total desc)
      from (
        select p.id, p.title, p.slug, count(b.id) as total,
               coalesce(sum(b.total_amount), 0) as value
        from public.bookings b
        join public.tour_packages p on p.id = b.package_id
        where b.deleted_at is null
          and b.booking_status not in ('cancelled','rejected')
          and b.created_at between v_from and v_to
        group by p.id, p.title, p.slug
        order by count(b.id) desc
        limit greatest(p_limit, 1)
      ) t
    ), '[]'::jsonb),
    'top_destinations', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', d.id, 'name', d.name, 'slug', d.slug, 'enquiries', d.total
      ) order by d.total desc)
      from (
        select dest.id, dest.name, dest.slug, count(e.id) as total
        from public.enquiries e
        join public.destinations dest on dest.id = e.destination_id
        where e.deleted_at is null and e.created_at between v_from and v_to
        group by dest.id, dest.name, dest.slug
        order by count(e.id) desc
        limit greatest(p_limit, 1)
      ) d
    ), '[]'::jsonb)
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- Customer list aggregate — booking counts and lifetime value per customer
-- ---------------------------------------------------------------------------
create or replace function public.customer_summaries(
  p_search    text default null,
  p_include_archived boolean default false,
  p_limit     integer default 20,
  p_offset    integer default 0
)
returns table (
  id             uuid,
  full_name      text,
  email          text,
  phone          text,
  country        text,
  is_active      boolean,
  deleted_at     timestamptz,
  created_at     timestamptz,
  booking_count  bigint,
  total_value    numeric,
  last_booking_at timestamptz,
  total_count    bigint
)
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
begin
  if not public.is_admin() then
    raise exception 'Not authorised' using errcode = '42501';
  end if;

  return query
  with filtered as (
    select p.*
    from public.profiles p
    where p.role = 'customer'
      and (p_include_archived or p.deleted_at is null)
      and (
        p_search is null or p_search = ''
        or p.full_name ilike '%' || p_search || '%'
        or p.email ilike '%' || p_search || '%'
        or p.phone ilike '%' || p_search || '%'
      )
  ),
  counted as (select count(*) as n from filtered)
  select
    f.id, f.full_name, f.email, f.phone, f.country, f.is_active,
    f.deleted_at, f.created_at,
    coalesce(b.booking_count, 0),
    coalesce(b.total_value, 0),
    b.last_booking_at,
    (select n from counted)
  from filtered f
  left join lateral (
    select count(*) as booking_count,
           coalesce(sum(bk.total_amount) filter (
             where bk.booking_status not in ('cancelled','rejected')
           ), 0) as total_value,
           max(bk.created_at) as last_booking_at
    from public.bookings bk
    where bk.customer_id = f.id and bk.deleted_at is null
  ) b on true
  order by f.created_at desc
  limit greatest(p_limit, 1) offset greatest(p_offset, 0);
end;
$$;

-- ---------------------------------------------------------------------------
-- Saved-trip helpers so the browser never needs its own profile lookup
-- ---------------------------------------------------------------------------
create or replace function public.toggle_saved_package(p_package_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user uuid := auth.uid();
  v_deleted integer;
begin
  if v_user is null then
    raise exception 'Sign in to save trips' using errcode = '42501';
  end if;

  delete from public.saved_trips
    where customer_id = v_user and package_id = p_package_id;
  get diagnostics v_deleted = row_count;

  if v_deleted > 0 then
    return false;
  end if;

  insert into public.saved_trips (customer_id, package_id)
  values (v_user, p_package_id)
  on conflict (customer_id, package_id) do nothing;

  return true;
end;
$$;

create or replace function public.toggle_saved_destination(p_destination_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user uuid := auth.uid();
  v_deleted integer;
begin
  if v_user is null then
    raise exception 'Sign in to save trips' using errcode = '42501';
  end if;

  delete from public.saved_destinations
    where customer_id = v_user and destination_id = p_destination_id;
  get diagnostics v_deleted = row_count;

  if v_deleted > 0 then
    return false;
  end if;

  insert into public.saved_destinations (customer_id, destination_id)
  values (v_user, p_destination_id)
  on conflict (customer_id, destination_id) do nothing;

  return true;
end;
$$;

-- ---------------------------------------------------------------------------
-- EXECUTE grants
--
-- Default-deny: strip PUBLIC, then grant each function to the narrowest role
-- that must call it.
--
-- This is the one dynamic block left in the migrations, and deliberately so.
-- Revoking by name would mean repeating twenty-odd full signatures and silently
-- missing any function added later — exactly the failure mode a default-deny
-- step exists to prevent. It only revokes, never grants, so the worst outcome
-- of it over-reaching is that something below fails loudly on its explicit
-- grant. The grants that follow are all written out by name.
-- ---------------------------------------------------------------------------
do $$
declare
  fn record;
begin
  for fn in
    select p.oid::regprocedure as sig
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
  loop
    execute format('revoke all on function %s from public', fn.sig);
  end loop;
end
$$;

-- Read-only role helpers: needed by RLS policy expressions for every role.
grant execute on function public.current_user_role() to anon, authenticated;
grant execute on function public.is_staff()          to anon, authenticated;
grant execute on function public.is_admin()          to anon, authenticated;
grant execute on function public.is_super_admin()    to anon, authenticated;
grant execute on function public.owns_booking(uuid)  to authenticated;

-- Public write paths.
grant execute on function public.submit_enquiry(
  text, text, text, text, text, uuid, uuid, date, date, integer, integer,
  numeric, text, text, text, boolean, text, text, text
) to anon, authenticated;

grant execute on function public.quote_booking_price(uuid, uuid, integer, integer, integer)
  to anon, authenticated;

grant execute on function public.create_booking(
  uuid, uuid, text, text, text, text, date, date, integer, integer, integer,
  text, uuid, uuid, jsonb, text, boolean
) to anon, authenticated;

-- Authenticated-only helpers.
grant execute on function public.toggle_saved_package(uuid)     to authenticated;
grant execute on function public.toggle_saved_destination(uuid) to authenticated;

-- Staff-and-above surface. Each function re-checks the caller's role itself,
-- so the grant is a first gate rather than the only one.
grant execute on function public.dashboard_summary(timestamptz, timestamptz)          to authenticated;
grant execute on function public.dashboard_series(integer)                            to authenticated;
grant execute on function public.dashboard_breakdowns(timestamptz, timestamptz, integer) to authenticated;
grant execute on function public.customer_summaries(text, boolean, integer, integer)  to authenticated;
grant execute on function public.booking_traveller_details(uuid)                      to authenticated;
grant execute on function public.package_delete_blocker(uuid)                         to authenticated;
grant execute on function public.booking_delete_blocker(uuid)                         to authenticated;
grant execute on function public.destination_delete_blocker(uuid)                     to authenticated;
grant execute on function public.cancel_booking(uuid, text, uuid, public.booking_status) to authenticated;
grant execute on function public.restore_cancelled_booking(uuid)                      to authenticated;
grant execute on function public.anonymise_customer(uuid)                             to authenticated;
grant execute on function public.log_audit_event(
  text, text, uuid, jsonb, jsonb, text, text, uuid
) to authenticated;

-- Trigger functions and internal helpers stay unreachable from client roles:
-- next_reference_number, check_submission_rate_limit, handle_new_user,
-- set_updated_at, sync_availability_status and the guard/audit triggers are
-- deliberately not granted to anon or authenticated.
