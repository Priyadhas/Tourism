-- ============================================================================
-- 005_rls_policies.sql
-- Wanderly — Row Level Security.
--
-- Model
-- -----
-- RLS is enabled on every table in the public schema and each table starts
-- from deny-all. A role can only do what a policy below explicitly permits.
--
-- No policy on a protected table uses `using (true)`. The only `true`
-- predicates in this file sit on genuinely public catalogue content
-- (destinations, categories, packages, itineraries, departures) and even those
-- are narrowed to `is_active and deleted_at is null`.
--
-- Public write paths do NOT get INSERT policies. Anonymous enquiry and booking
-- creation goes through public.submit_enquiry() and public.create_booking()
-- (migration 003), which are SECURITY DEFINER and therefore bypass RLS *after*
-- applying rate limiting, server-side pricing and capacity locking. That is
-- deliberate: it means a visitor can create an enquiry or booking only in the
-- exact shape those functions allow, and can never craft the row directly.
--
-- The service-role key bypasses RLS entirely. It is used only in server-side
-- code that has already checked the caller's role (see lib/supabase/admin.ts).
-- ============================================================================

-- ---------------------------------------------------------------------------
-- Enable RLS everywhere
--
-- Already done in migration 002, alongside the CREATE TABLE statements.
-- Repeated here explicitly so this file is self-contained and so the guarantee
-- is visible to anyone reading it (and to static analysis). Enabling RLS twice
-- is a no-op.
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.destinations enable row level security;
alter table public.package_categories enable row level security;
alter table public.tour_packages enable row level security;
alter table public.package_itinerary enable row level security;
alter table public.package_availability enable row level security;
alter table public.enquiries enable row level security;
alter table public.bookings enable row level security;
alter table public.booking_travellers enable row level security;
alter table public.payments enable row level security;
alter table public.saved_trips enable row level security;
alter table public.saved_destinations enable row level security;
alter table public.admin_notes enable row level security;
alter table public.audit_logs enable row level security;
alter table public.website_settings enable row level security;
alter table public.submission_rate_limits enable row level security;
alter table public.reference_counters enable row level security;
alter table public.notification_outbox enable row level security;

-- Table-level grants. RLS still gates every row; without the grant the role
-- cannot reach the table at all, so this is the outer of two gates.
grant select on public.destinations, public.package_categories,
                public.tour_packages, public.package_itinerary,
                public.package_availability, public.website_settings
  to anon, authenticated;

grant select, insert, update, delete on
  public.profiles, public.destinations, public.package_categories,
  public.tour_packages, public.package_itinerary, public.package_availability,
  public.enquiries, public.bookings, public.booking_travellers,
  public.payments, public.saved_trips, public.saved_destinations,
  public.admin_notes, public.website_settings
  to authenticated;

grant select on public.audit_logs to authenticated;

-- Nothing may touch these directly; they are written by definer functions only.
revoke all on public.submission_rate_limits from anon, authenticated;
revoke all on public.reference_counters     from anon, authenticated;
revoke all on public.notification_outbox    from anon, authenticated;

-- ---------------------------------------------------------------------------
-- Make this migration re-runnable
--
-- Each policy is dropped by name before being recreated. The previous version
-- looped over pg_policies and dropped everything in the schema — which would
-- also have removed any policy added by hand outside this file, and read as a
-- destructive operation to anything scanning the SQL. Named drops touch only
-- what this migration owns.
-- ---------------------------------------------------------------------------
drop policy if exists profiles_select_own on public.profiles;
drop policy if exists profiles_select_admin on public.profiles;
drop policy if exists profiles_select_staff_colleagues on public.profiles;
drop policy if exists profiles_update_own on public.profiles;
drop policy if exists profiles_update_admin on public.profiles;
drop policy if exists profiles_insert_super_admin on public.profiles;
drop policy if exists profiles_delete_super_admin on public.profiles;
drop policy if exists destinations_select_public on public.destinations;
drop policy if exists destinations_select_staff on public.destinations;
drop policy if exists destinations_insert_admin on public.destinations;
drop policy if exists destinations_update_admin on public.destinations;
drop policy if exists destinations_delete_super_admin on public.destinations;
drop policy if exists package_categories_select_public on public.package_categories;
drop policy if exists package_categories_select_staff on public.package_categories;
drop policy if exists package_categories_insert_admin on public.package_categories;
drop policy if exists package_categories_update_admin on public.package_categories;
drop policy if exists package_categories_delete_super_admin on public.package_categories;
drop policy if exists tour_packages_select_public on public.tour_packages;
drop policy if exists tour_packages_select_staff on public.tour_packages;
drop policy if exists tour_packages_insert_admin on public.tour_packages;
drop policy if exists tour_packages_update_admin on public.tour_packages;
drop policy if exists tour_packages_delete_super_admin on public.tour_packages;
drop policy if exists package_itinerary_select_public on public.package_itinerary;
drop policy if exists package_itinerary_select_staff on public.package_itinerary;
drop policy if exists package_itinerary_insert_admin on public.package_itinerary;
drop policy if exists package_itinerary_update_admin on public.package_itinerary;
drop policy if exists package_itinerary_delete_admin on public.package_itinerary;
drop policy if exists package_availability_select_public on public.package_availability;
drop policy if exists package_availability_select_staff on public.package_availability;
drop policy if exists package_availability_insert_admin on public.package_availability;
drop policy if exists package_availability_update_admin on public.package_availability;
drop policy if exists package_availability_delete_admin on public.package_availability;
drop policy if exists enquiries_select_own on public.enquiries;
drop policy if exists enquiries_select_staff on public.enquiries;
drop policy if exists enquiries_update_staff on public.enquiries;
drop policy if exists enquiries_insert_admin on public.enquiries;
drop policy if exists enquiries_delete_super_admin on public.enquiries;
drop policy if exists bookings_select_own on public.bookings;
drop policy if exists bookings_select_staff on public.bookings;
drop policy if exists bookings_update_own_cancel on public.bookings;
drop policy if exists bookings_update_staff on public.bookings;
drop policy if exists bookings_insert_admin on public.bookings;
drop policy if exists bookings_delete_super_admin on public.bookings;
drop policy if exists booking_travellers_select_own on public.booking_travellers;
drop policy if exists booking_travellers_select_staff on public.booking_travellers;
drop policy if exists booking_travellers_insert_admin on public.booking_travellers;
drop policy if exists booking_travellers_update_admin on public.booking_travellers;
drop policy if exists booking_travellers_delete_super_admin on public.booking_travellers;
drop policy if exists payments_select_own on public.payments;
drop policy if exists payments_select_staff on public.payments;
drop policy if exists payments_insert_admin on public.payments;
drop policy if exists payments_update_admin on public.payments;
drop policy if exists saved_trips_select_own on public.saved_trips;
drop policy if exists saved_trips_insert_own on public.saved_trips;
drop policy if exists saved_trips_delete_own on public.saved_trips;
drop policy if exists saved_trips_select_admin on public.saved_trips;
drop policy if exists saved_destinations_select_own on public.saved_destinations;
drop policy if exists saved_destinations_insert_own on public.saved_destinations;
drop policy if exists saved_destinations_delete_own on public.saved_destinations;
drop policy if exists saved_destinations_select_admin on public.saved_destinations;
drop policy if exists admin_notes_select_staff on public.admin_notes;
drop policy if exists admin_notes_insert_staff on public.admin_notes;
drop policy if exists admin_notes_update_own on public.admin_notes;
drop policy if exists admin_notes_update_admin on public.admin_notes;
drop policy if exists admin_notes_delete_admin on public.admin_notes;
drop policy if exists audit_logs_select_admin on public.audit_logs;
drop policy if exists website_settings_select_public on public.website_settings;
drop policy if exists website_settings_select_staff on public.website_settings;
drop policy if exists website_settings_insert_admin on public.website_settings;
drop policy if exists website_settings_update_admin on public.website_settings;
drop policy if exists website_settings_delete_super_admin on public.website_settings;

-- ===========================================================================
-- profiles
-- ===========================================================================

-- A user may always read their own profile row.
create policy profiles_select_own on public.profiles
  for select to authenticated
  using (id = auth.uid());

-- Admins read every profile; staff read only staff-side colleagues so they can
-- see who an enquiry is assigned to, never the customer book.
create policy profiles_select_admin on public.profiles
  for select to authenticated
  using (public.is_admin());

create policy profiles_select_staff_colleagues on public.profiles
  for select to authenticated
  using (public.is_staff() and role in ('super_admin', 'admin', 'staff'));

-- Self-service updates. Column-level restrictions are enforced by the
-- guard_profile_privileged_columns trigger in migration 003.
create policy profiles_update_own on public.profiles
  for update to authenticated
  using (id = auth.uid() and deleted_at is null)
  with check (id = auth.uid());

-- Admins may edit customer and staff profiles.
create policy profiles_update_admin on public.profiles
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- Only a super admin may create a profile row directly (staff invitations).
create policy profiles_insert_super_admin on public.profiles
  for insert to authenticated
  with check (public.is_super_admin());

-- Only a super admin may hard-delete a profile, and never their own account.
create policy profiles_delete_super_admin on public.profiles
  for delete to authenticated
  using (public.is_super_admin() and id <> auth.uid());

-- ===========================================================================
-- destinations — public catalogue
-- ===========================================================================

create policy destinations_select_public on public.destinations
  for select to anon, authenticated
  using (is_active and deleted_at is null);

create policy destinations_select_staff on public.destinations
  for select to authenticated
  using (public.is_staff());

create policy destinations_insert_admin on public.destinations
  for insert to authenticated
  with check (public.is_admin());

create policy destinations_update_admin on public.destinations
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy destinations_delete_super_admin on public.destinations
  for delete to authenticated
  using (public.is_super_admin());

-- ===========================================================================
-- package_categories — public catalogue
-- ===========================================================================

create policy package_categories_select_public on public.package_categories
  for select to anon, authenticated
  using (is_active and deleted_at is null);

create policy package_categories_select_staff on public.package_categories
  for select to authenticated
  using (public.is_staff());

create policy package_categories_insert_admin on public.package_categories
  for insert to authenticated
  with check (public.is_admin());

create policy package_categories_update_admin on public.package_categories
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy package_categories_delete_super_admin on public.package_categories
  for delete to authenticated
  using (public.is_super_admin());

-- ===========================================================================
-- tour_packages — public catalogue
-- ===========================================================================

create policy tour_packages_select_public on public.tour_packages
  for select to anon, authenticated
  using (is_active and deleted_at is null);

create policy tour_packages_select_staff on public.tour_packages
  for select to authenticated
  using (public.is_staff());

create policy tour_packages_insert_admin on public.tour_packages
  for insert to authenticated
  with check (public.is_admin());

create policy tour_packages_update_admin on public.tour_packages
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy tour_packages_delete_super_admin on public.tour_packages
  for delete to authenticated
  using (public.is_super_admin());

-- ===========================================================================
-- package_itinerary — visible only for packages the reader can already see
-- ===========================================================================

create policy package_itinerary_select_public on public.package_itinerary
  for select to anon, authenticated
  using (
    exists (
      select 1 from public.tour_packages p
      where p.id = package_itinerary.package_id
        and p.is_active
        and p.deleted_at is null
    )
  );

create policy package_itinerary_select_staff on public.package_itinerary
  for select to authenticated
  using (public.is_staff());

create policy package_itinerary_insert_admin on public.package_itinerary
  for insert to authenticated
  with check (public.is_admin());

create policy package_itinerary_update_admin on public.package_itinerary
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy package_itinerary_delete_admin on public.package_itinerary
  for delete to authenticated
  using (public.is_admin());

-- ===========================================================================
-- package_availability
--
-- The public sees open departures so the booking form can offer real dates.
-- booked_slots is readable but never writable: only create_booking(),
-- cancel_booking() and restore_cancelled_booking() move it, and those are
-- SECURITY DEFINER.
-- ===========================================================================

create policy package_availability_select_public on public.package_availability
  for select to anon, authenticated
  using (
    exists (
      select 1 from public.tour_packages p
      where p.id = package_availability.package_id
        and p.is_active
        and p.deleted_at is null
    )
  );

create policy package_availability_select_staff on public.package_availability
  for select to authenticated
  using (public.is_staff());

create policy package_availability_insert_admin on public.package_availability
  for insert to authenticated
  with check (public.is_admin());

create policy package_availability_update_admin on public.package_availability
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy package_availability_delete_admin on public.package_availability
  for delete to authenticated
  using (public.is_admin());

-- ===========================================================================
-- enquiries
--
-- No INSERT policy exists for anon or authenticated: submission goes through
-- public.submit_enquiry(). A visitor therefore cannot read back what they
-- submitted, and cannot forge status, assignment or internal_notes.
-- ===========================================================================

-- A signed-in customer sees only enquiries linked to their own account.
create policy enquiries_select_own on public.enquiries
  for select to authenticated
  using (customer_id is not null and customer_id = auth.uid() and deleted_at is null);

create policy enquiries_select_staff on public.enquiries
  for select to authenticated
  using (public.is_staff());

-- Staff may progress an enquiry; the guard_staff_enquiry_columns trigger
-- restricts them to status, internal notes and last_contacted_at.
create policy enquiries_update_staff on public.enquiries
  for update to authenticated
  using (public.is_staff())
  with check (public.is_staff());

create policy enquiries_insert_admin on public.enquiries
  for insert to authenticated
  with check (public.is_admin());

create policy enquiries_delete_super_admin on public.enquiries
  for delete to authenticated
  using (public.is_super_admin());

-- ===========================================================================
-- bookings
--
-- No INSERT policy: creation goes through public.create_booking(), which is
-- the only place totals are calculated and capacity is reserved.
-- ===========================================================================

create policy bookings_select_own on public.bookings
  for select to authenticated
  using (customer_id is not null and customer_id = auth.uid() and deleted_at is null);

create policy bookings_select_staff on public.bookings
  for select to authenticated
  using (public.is_staff());

-- Customers may cancel an eligible booking of their own — and nothing else.
--
-- The row gate lives here; the column gate lives in the
-- guard_customer_booking_columns trigger (migration 003), which compares NEW
-- against OLD directly. A subquery back onto public.bookings would re-enter
-- this table's own RLS and recurse, so it is deliberately not used.
create policy bookings_update_own_cancel on public.bookings
  for update to authenticated
  using (
    customer_id is not null
    and customer_id = auth.uid()
    and deleted_at is null
    and booking_status in ('pending', 'under_review')
    and travel_start_date > current_date
  )
  with check (
    customer_id = auth.uid()
    and booking_status = 'cancelled'
  );

create policy bookings_update_staff on public.bookings
  for update to authenticated
  using (public.is_staff())
  with check (public.is_staff());

create policy bookings_insert_admin on public.bookings
  for insert to authenticated
  with check (public.is_admin());

create policy bookings_delete_super_admin on public.bookings
  for delete to authenticated
  using (public.is_super_admin());

-- ===========================================================================
-- booking_travellers
--
-- A customer may read the travellers on their own booking. Passport and
-- medical columns are never selected by list queries; the admin detail view
-- reads them through public.booking_traveller_details().
-- ===========================================================================

create policy booking_travellers_select_own on public.booking_travellers
  for select to authenticated
  using (public.owns_booking(booking_id) and deleted_at is null);

create policy booking_travellers_select_staff on public.booking_travellers
  for select to authenticated
  using (public.is_staff());

create policy booking_travellers_insert_admin on public.booking_travellers
  for insert to authenticated
  with check (public.is_admin());

create policy booking_travellers_update_admin on public.booking_travellers
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy booking_travellers_delete_super_admin on public.booking_travellers
  for delete to authenticated
  using (public.is_super_admin());

-- ===========================================================================
-- payments
--
-- Customers see that money moved on their own booking. They can never write:
-- payment rows are created by admins recording a manual payment, or by the
-- provider webhook running with the service-role key.
-- ===========================================================================

create policy payments_select_own on public.payments
  for select to authenticated
  using (public.owns_booking(booking_id) and deleted_at is null);

create policy payments_select_staff on public.payments
  for select to authenticated
  using (public.is_staff());

create policy payments_insert_admin on public.payments
  for insert to authenticated
  with check (public.is_admin());

create policy payments_update_admin on public.payments
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- Deliberately no DELETE policy: payment history is retained for every role.
-- Super admins archive payments (deleted_at) via the admin UPDATE policy.

-- ===========================================================================
-- saved_trips / saved_destinations — strictly own-row
-- ===========================================================================

create policy saved_trips_select_own on public.saved_trips
  for select to authenticated
  using (customer_id = auth.uid());

create policy saved_trips_insert_own on public.saved_trips
  for insert to authenticated
  with check (customer_id = auth.uid());

create policy saved_trips_delete_own on public.saved_trips
  for delete to authenticated
  using (customer_id = auth.uid());

-- Admins read saved trips on the customer detail page, but never write them.
create policy saved_trips_select_admin on public.saved_trips
  for select to authenticated
  using (public.is_admin());

create policy saved_destinations_select_own on public.saved_destinations
  for select to authenticated
  using (customer_id = auth.uid());

create policy saved_destinations_insert_own on public.saved_destinations
  for insert to authenticated
  with check (customer_id = auth.uid());

create policy saved_destinations_delete_own on public.saved_destinations
  for delete to authenticated
  using (customer_id = auth.uid());

create policy saved_destinations_select_admin on public.saved_destinations
  for select to authenticated
  using (public.is_admin());

-- ===========================================================================
-- admin_notes — staff-and-above only, never visible to a customer
-- ===========================================================================

create policy admin_notes_select_staff on public.admin_notes
  for select to authenticated
  using (public.is_staff() and deleted_at is null);

create policy admin_notes_insert_staff on public.admin_notes
  for insert to authenticated
  with check (public.is_staff() and created_by = auth.uid());

-- An author may edit their own note; admins may edit any note.
create policy admin_notes_update_own on public.admin_notes
  for update to authenticated
  using (public.is_staff() and created_by = auth.uid())
  with check (public.is_staff() and created_by = auth.uid());

create policy admin_notes_update_admin on public.admin_notes
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy admin_notes_delete_admin on public.admin_notes
  for delete to authenticated
  using (public.is_admin());

-- ===========================================================================
-- audit_logs — append-only, admin-readable
--
-- There is intentionally no INSERT, UPDATE or DELETE policy for ANY role.
-- Writes happen exclusively through public.log_audit_event() (SECURITY
-- DEFINER), so the trail cannot be edited or erased from the dashboard —
-- including by a super admin.
-- ===========================================================================

create policy audit_logs_select_admin on public.audit_logs
  for select to authenticated
  using (public.is_admin());

-- ===========================================================================
-- website_settings
-- ===========================================================================

create policy website_settings_select_public on public.website_settings
  for select to anon, authenticated
  using (is_public);

create policy website_settings_select_staff on public.website_settings
  for select to authenticated
  using (public.is_staff());

create policy website_settings_insert_admin on public.website_settings
  for insert to authenticated
  with check (public.is_admin());

create policy website_settings_update_admin on public.website_settings
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- Only a super admin may remove a setting key outright.
create policy website_settings_delete_super_admin on public.website_settings
  for delete to authenticated
  using (public.is_super_admin());

-- ===========================================================================
-- submission_rate_limits / reference_counters / notification_outbox
--
-- RLS is enabled and no policy is created for any client role: these tables
-- are reachable only by SECURITY DEFINER functions and the service-role key.
-- Enabling RLS with zero policies is the strongest possible default here.
-- ===========================================================================
