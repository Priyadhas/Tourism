-- ============================================================================
-- 004_indexes.sql
-- Wanderly — indexes supporting the filters, sorts and joins the application
-- actually issues. Every admin list view is server-paginated, so each of its
-- WHERE/ORDER BY combinations needs index support here.
--
-- Partial indexes on `deleted_at is null` keep the hot path (non-archived
-- records) small, since that is the default filter on every list.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- profiles
-- ---------------------------------------------------------------------------
create index if not exists profiles_role_idx
  on public.profiles (role) where deleted_at is null;

create index if not exists profiles_email_lower_idx
  on public.profiles (lower(email));

create index if not exists profiles_active_idx
  on public.profiles (is_active) where deleted_at is null;

create index if not exists profiles_created_at_idx
  on public.profiles (created_at desc);

create index if not exists profiles_search_trgm_idx
  on public.profiles using gin (
    (coalesce(full_name, '') || ' ' || coalesce(email, '') || ' ' || coalesce(phone, ''))
    extensions.gin_trgm_ops
  );

-- ---------------------------------------------------------------------------
-- destinations
-- ---------------------------------------------------------------------------
-- The public detail page looks up by slug and expects only live rows.
create index if not exists destinations_public_slug_idx
  on public.destinations (slug) where deleted_at is null and is_active;

create index if not exists destinations_active_idx
  on public.destinations (is_active, deleted_at);

create index if not exists destinations_featured_idx
  on public.destinations (is_featured) where deleted_at is null and is_active;

create index if not exists destinations_country_idx
  on public.destinations (country) where deleted_at is null;

create index if not exists destinations_categories_idx
  on public.destinations using gin (categories);

create index if not exists destinations_created_at_idx
  on public.destinations (created_at desc);

create index if not exists destinations_name_trgm_idx
  on public.destinations using gin (name extensions.gin_trgm_ops);

-- ---------------------------------------------------------------------------
-- package_categories
-- ---------------------------------------------------------------------------
create index if not exists package_categories_active_sort_idx
  on public.package_categories (is_active, sort_order) where deleted_at is null;

-- ---------------------------------------------------------------------------
-- tour_packages
-- ---------------------------------------------------------------------------
create index if not exists tour_packages_public_slug_idx
  on public.tour_packages (slug) where deleted_at is null and is_active;

create index if not exists tour_packages_active_idx
  on public.tour_packages (is_active, deleted_at);

create index if not exists tour_packages_destination_idx
  on public.tour_packages (destination_id) where deleted_at is null;

create index if not exists tour_packages_category_idx
  on public.tour_packages (category_id) where deleted_at is null;

create index if not exists tour_packages_featured_idx
  on public.tour_packages (is_featured) where deleted_at is null and is_active;

-- Price-range filter and price sort on the public listing.
create index if not exists tour_packages_price_idx
  on public.tour_packages (base_price) where deleted_at is null and is_active;

-- Duration filter on the public listing.
create index if not exists tour_packages_duration_idx
  on public.tour_packages (duration_days) where deleted_at is null and is_active;

create index if not exists tour_packages_created_at_idx
  on public.tour_packages (created_at desc);

create index if not exists tour_packages_themes_idx
  on public.tour_packages using gin (themes);

create index if not exists tour_packages_search_trgm_idx
  on public.tour_packages using gin (
    (coalesce(title, '') || ' ' || coalesce(short_description, ''))
    extensions.gin_trgm_ops
  );

-- ---------------------------------------------------------------------------
-- package_itinerary / package_availability
-- ---------------------------------------------------------------------------
create index if not exists package_itinerary_package_day_idx
  on public.package_itinerary (package_id, day_number);

create index if not exists package_availability_package_start_idx
  on public.package_availability (package_id, start_date);

-- "Departures still open from today" — the public availability filter.
create index if not exists package_availability_open_idx
  on public.package_availability (start_date)
  where status in ('available', 'limited');

create index if not exists package_availability_status_idx
  on public.package_availability (status);

-- ---------------------------------------------------------------------------
-- enquiries
-- ---------------------------------------------------------------------------
create index if not exists enquiries_number_idx
  on public.enquiries (enquiry_number);

create index if not exists enquiries_status_created_idx
  on public.enquiries (status, created_at desc) where deleted_at is null;

create index if not exists enquiries_created_at_idx
  on public.enquiries (created_at desc) where deleted_at is null;

create index if not exists enquiries_email_lower_idx
  on public.enquiries (lower(email));

create index if not exists enquiries_customer_idx
  on public.enquiries (customer_id) where deleted_at is null;

create index if not exists enquiries_assigned_idx
  on public.enquiries (assigned_to) where deleted_at is null;

create index if not exists enquiries_package_idx
  on public.enquiries (package_id) where deleted_at is null;

create index if not exists enquiries_destination_idx
  on public.enquiries (destination_id) where deleted_at is null;

create index if not exists enquiries_archived_idx
  on public.enquiries (deleted_at) where deleted_at is not null;

-- Free-text admin search across reference, name, email and phone.
create index if not exists enquiries_search_trgm_idx
  on public.enquiries using gin (
    (enquiry_number || ' ' || full_name || ' ' || email || ' ' || coalesce(phone, ''))
    extensions.gin_trgm_ops
  );

-- ---------------------------------------------------------------------------
-- bookings
-- ---------------------------------------------------------------------------
create index if not exists bookings_number_idx
  on public.bookings (booking_number);

create index if not exists bookings_status_created_idx
  on public.bookings (booking_status, created_at desc) where deleted_at is null;

create index if not exists bookings_payment_status_idx
  on public.bookings (payment_status) where deleted_at is null;

create index if not exists bookings_created_at_idx
  on public.bookings (created_at desc) where deleted_at is null;

create index if not exists bookings_travel_start_idx
  on public.bookings (travel_start_date) where deleted_at is null;

create index if not exists bookings_customer_idx
  on public.bookings (customer_id) where deleted_at is null;

create index if not exists bookings_package_idx
  on public.bookings (package_id) where deleted_at is null;

create index if not exists bookings_availability_idx
  on public.bookings (availability_id) where deleted_at is null;

create index if not exists bookings_enquiry_idx
  on public.bookings (enquiry_id);

create index if not exists bookings_archived_idx
  on public.bookings (deleted_at) where deleted_at is not null;

create index if not exists bookings_email_lower_idx
  on public.bookings (lower(lead_traveller_email));

create index if not exists bookings_search_trgm_idx
  on public.bookings using gin (
    (booking_number || ' ' || lead_traveller_name || ' ' || lead_traveller_email
     || ' ' || coalesce(lead_traveller_phone, ''))
    extensions.gin_trgm_ops
  );

-- ---------------------------------------------------------------------------
-- booking_travellers / payments
-- ---------------------------------------------------------------------------
create index if not exists booking_travellers_booking_idx
  on public.booking_travellers (booking_id) where deleted_at is null;

create index if not exists payments_booking_idx
  on public.payments (booking_id) where deleted_at is null;

create index if not exists payments_status_idx
  on public.payments (status) where deleted_at is null;

create index if not exists payments_paid_at_idx
  on public.payments (paid_at desc);

-- ---------------------------------------------------------------------------
-- saved trips / notes / audit / settings
-- ---------------------------------------------------------------------------
create index if not exists saved_trips_customer_idx
  on public.saved_trips (customer_id);

create index if not exists saved_destinations_customer_idx
  on public.saved_destinations (customer_id);

create index if not exists admin_notes_entity_idx
  on public.admin_notes (entity_type, entity_id, created_at desc)
  where deleted_at is null;

create index if not exists audit_logs_created_at_idx
  on public.audit_logs (created_at desc);

create index if not exists audit_logs_entity_idx
  on public.audit_logs (entity_type, entity_id, created_at desc);

create index if not exists audit_logs_actor_idx
  on public.audit_logs (actor_id, created_at desc);

create index if not exists audit_logs_action_idx
  on public.audit_logs (action, created_at desc);

create index if not exists website_settings_public_idx
  on public.website_settings (is_public) where is_public;

create index if not exists submission_rate_limits_bucket_idx
  on public.submission_rate_limits (bucket_key, kind, created_at desc);

create index if not exists notification_outbox_pending_idx
  on public.notification_outbox (status, created_at) where status = 'pending';
