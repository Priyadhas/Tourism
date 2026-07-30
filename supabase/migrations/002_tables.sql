-- ============================================================================
-- 002_tables.sql
-- Wanderly — table definitions, constraints and foreign keys.
--
-- Conventions used throughout:
--   * uuid primary keys defaulting to gen_random_uuid()
--   * created_at / updated_at timestamptz, maintained by trigger (see 003)
--   * deleted_at timestamptz null  => archive (soft delete) marker
--   * every money column is numeric(12,2) and check-constrained non-negative
--
-- Columns marked "frontend parity" are additive columns that carry the
-- editorial content the existing Wanderly frontend already renders (weather
-- tables, stays, guides, reviews, FAQs). They keep the public site fully
-- database-driven without changing a single component's props.
--
-- Idempotent: create table if not exists + guarded constraint additions.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 5.1 profiles
-- One row per auth.users row, created automatically by a trigger (see 003).
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  full_name    text,
  email        text,
  phone        text,
  country      text,
  avatar_url   text,
  role         public.app_role not null default 'customer',
  is_active    boolean not null default true,
  -- Optional soft-lock reason surfaced in the admin customer detail page.
  deactivated_reason text,
  -- Set when a customer erasure request has anonymised this profile.
  anonymised_at timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  deleted_at   timestamptz
);

comment on table public.profiles is
  'Application profile mirroring auth.users. Role is authoritative for access control; never trust JWT user_metadata.';

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'profiles_full_name_length'
  ) then
    alter table public.profiles
      add constraint profiles_full_name_length
      check (full_name is null or char_length(full_name) between 1 and 120);
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'profiles_email_format'
  ) then
    alter table public.profiles
      add constraint profiles_email_format
      check (email is null or email ~* '^[^@\s]+@[^@\s]+\.[a-z]{2,}$');
  end if;
end
$$;

-- ---------------------------------------------------------------------------
-- 5.2 destinations
-- ---------------------------------------------------------------------------
create table if not exists public.destinations (
  id                    uuid primary key default gen_random_uuid(),
  name                  text not null,
  slug                  text not null unique,
  country               text not null,
  city                  text,
  short_description     text,
  description           text,
  hero_image_url        text,
  gallery_images        jsonb not null default '[]'::jsonb,
  best_time_to_visit    text,
  currency              text,
  language              text,
  timezone              text,
  average_temperature   text,
  recommended_duration  text,
  latitude              numeric(9,6),
  longitude             numeric(9,6),
  is_featured           boolean not null default false,
  is_active             boolean not null default true,
  seo_title             text,
  seo_description       text,

  -- ---- frontend parity -------------------------------------------------
  tagline               text,
  region                text,
  continent             text,
  categories            text[] not null default '{}',
  hero_image_alt        text,
  card_image_url        text,
  card_image_alt        text,
  best_time_detail      text,
  price_from            numeric(12,2),
  rating                numeric(2,1),
  review_count          integer not null default 0,
  grid_emphasis         text not null default 'standard',
  related_slugs         text[] not null default '{}',
  weather               jsonb not null default '[]'::jsonb,
  attractions           jsonb not null default '[]'::jsonb,
  things_to_do          jsonb not null default '[]'::jsonb,
  stays                 jsonb not null default '[]'::jsonb,
  food                  jsonb not null default '[]'::jsonb,
  travel_tips           jsonb not null default '[]'::jsonb,
  faqs                  jsonb not null default '[]'::jsonb,
  -- ----------------------------------------------------------------------

  created_by            uuid references public.profiles (id) on delete set null,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now(),
  deleted_at            timestamptz
);

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'destinations_slug_format') then
    alter table public.destinations add constraint destinations_slug_format
      check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) between 2 and 160);
  end if;

  if not exists (select 1 from pg_constraint where conname = 'destinations_name_length') then
    alter table public.destinations add constraint destinations_name_length
      check (char_length(name) between 2 and 160);
  end if;

  if not exists (select 1 from pg_constraint where conname = 'destinations_latitude_range') then
    alter table public.destinations add constraint destinations_latitude_range
      check (latitude is null or latitude between -90 and 90);
  end if;

  if not exists (select 1 from pg_constraint where conname = 'destinations_longitude_range') then
    alter table public.destinations add constraint destinations_longitude_range
      check (longitude is null or longitude between -180 and 180);
  end if;

  if not exists (select 1 from pg_constraint where conname = 'destinations_price_from_non_negative') then
    alter table public.destinations add constraint destinations_price_from_non_negative
      check (price_from is null or price_from >= 0);
  end if;

  if not exists (select 1 from pg_constraint where conname = 'destinations_rating_range') then
    alter table public.destinations add constraint destinations_rating_range
      check (rating is null or rating between 0 and 5);
  end if;

  if not exists (select 1 from pg_constraint where conname = 'destinations_review_count_non_negative') then
    alter table public.destinations add constraint destinations_review_count_non_negative
      check (review_count >= 0);
  end if;

  if not exists (select 1 from pg_constraint where conname = 'destinations_grid_emphasis_allowed') then
    alter table public.destinations add constraint destinations_grid_emphasis_allowed
      check (grid_emphasis in ('hero', 'tall', 'wide', 'standard'));
  end if;

  if not exists (select 1 from pg_constraint where conname = 'destinations_gallery_is_array') then
    alter table public.destinations add constraint destinations_gallery_is_array
      check (jsonb_typeof(gallery_images) = 'array');
  end if;
end
$$;

-- ---------------------------------------------------------------------------
-- 5.3 package_categories
-- ---------------------------------------------------------------------------
create table if not exists public.package_categories (
  id           uuid primary key default gen_random_uuid(),
  name         text not null,
  slug         text not null unique,
  description  text,
  icon         text,
  is_active    boolean not null default true,
  sort_order   integer not null default 0,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  deleted_at   timestamptz
);

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'package_categories_slug_format') then
    alter table public.package_categories add constraint package_categories_slug_format
      check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) between 2 and 120);
  end if;

  if not exists (select 1 from pg_constraint where conname = 'package_categories_name_length') then
    alter table public.package_categories add constraint package_categories_name_length
      check (char_length(name) between 2 and 120);
  end if;
end
$$;

-- ---------------------------------------------------------------------------
-- 5.4 tour_packages
-- ---------------------------------------------------------------------------
create table if not exists public.tour_packages (
  id                      uuid primary key default gen_random_uuid(),
  -- Restrict rather than cascade: a destination with live packages must be
  -- archived, never hard-deleted out from under its packages.
  destination_id          uuid references public.destinations (id) on delete restrict,
  category_id             uuid references public.package_categories (id) on delete set null,
  title                   text not null,
  slug                    text not null unique,
  short_description       text,
  description             text,
  duration_days           integer not null,
  duration_nights         integer not null default 0,
  base_price              numeric(12,2) not null,
  sale_price              numeric(12,2),
  currency                text not null default 'USD',
  minimum_people          integer not null default 1,
  maximum_people          integer,
  difficulty              text,
  cover_image_url         text,
  gallery_images          jsonb not null default '[]'::jsonb,
  included_items          jsonb not null default '[]'::jsonb,
  excluded_items          jsonb not null default '[]'::jsonb,
  highlights              jsonb not null default '[]'::jsonb,
  terms_and_conditions    text,
  cancellation_policy     text,
  is_featured             boolean not null default false,
  is_active               boolean not null default true,
  available_from          date,
  available_until         date,

  -- ---- frontend parity -------------------------------------------------
  location                text,
  cover_image_alt         text,
  themes                  text[] not null default '{}',
  benefits                jsonb not null default '[]'::jsonb,
  accommodation           jsonb not null default '[]'::jsonb,
  guide                   jsonb,
  reviews                 jsonb not null default '[]'::jsonb,
  faqs                    jsonb not null default '[]'::jsonb,
  rating                  numeric(2,1),
  review_count            integer not null default 0,
  seo_title               text,
  seo_description         text,
  -- ----------------------------------------------------------------------

  created_by              uuid references public.profiles (id) on delete set null,
  created_at              timestamptz not null default now(),
  updated_at              timestamptz not null default now(),
  deleted_at              timestamptz
);

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'tour_packages_slug_format') then
    alter table public.tour_packages add constraint tour_packages_slug_format
      check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) between 2 and 200);
  end if;

  if not exists (select 1 from pg_constraint where conname = 'tour_packages_title_length') then
    alter table public.tour_packages add constraint tour_packages_title_length
      check (char_length(title) between 3 and 160);
  end if;

  if not exists (select 1 from pg_constraint where conname = 'tour_packages_base_price_non_negative') then
    alter table public.tour_packages add constraint tour_packages_base_price_non_negative
      check (base_price >= 0);
  end if;

  if not exists (select 1 from pg_constraint where conname = 'tour_packages_sale_price_non_negative') then
    alter table public.tour_packages add constraint tour_packages_sale_price_non_negative
      check (sale_price is null or sale_price >= 0);
  end if;

  -- A sale price above the base price is a data-entry error, not a discount.
  if not exists (select 1 from pg_constraint where conname = 'tour_packages_sale_price_below_base') then
    alter table public.tour_packages add constraint tour_packages_sale_price_below_base
      check (sale_price is null or sale_price <= base_price);
  end if;

  if not exists (select 1 from pg_constraint where conname = 'tour_packages_duration_days_positive') then
    alter table public.tour_packages add constraint tour_packages_duration_days_positive
      check (duration_days > 0);
  end if;

  if not exists (select 1 from pg_constraint where conname = 'tour_packages_duration_nights_non_negative') then
    alter table public.tour_packages add constraint tour_packages_duration_nights_non_negative
      check (duration_nights >= 0);
  end if;

  if not exists (select 1 from pg_constraint where conname = 'tour_packages_minimum_people_positive') then
    alter table public.tour_packages add constraint tour_packages_minimum_people_positive
      check (minimum_people >= 1);
  end if;

  if not exists (select 1 from pg_constraint where conname = 'tour_packages_maximum_people_valid') then
    alter table public.tour_packages add constraint tour_packages_maximum_people_valid
      check (maximum_people is null or maximum_people >= minimum_people);
  end if;

  if not exists (select 1 from pg_constraint where conname = 'tour_packages_available_window_ordered') then
    alter table public.tour_packages add constraint tour_packages_available_window_ordered
      check (
        available_until is null
        or available_from is null
        or available_until >= available_from
      );
  end if;

  if not exists (select 1 from pg_constraint where conname = 'tour_packages_currency_format') then
    alter table public.tour_packages add constraint tour_packages_currency_format
      check (currency ~ '^[A-Z]{3}$');
  end if;

  if not exists (select 1 from pg_constraint where conname = 'tour_packages_difficulty_allowed') then
    alter table public.tour_packages add constraint tour_packages_difficulty_allowed
      check (difficulty is null or difficulty in ('Easy', 'Moderate', 'Challenging'));
  end if;

  if not exists (select 1 from pg_constraint where conname = 'tour_packages_rating_range') then
    alter table public.tour_packages add constraint tour_packages_rating_range
      check (rating is null or rating between 0 and 5);
  end if;

  if not exists (select 1 from pg_constraint where conname = 'tour_packages_json_arrays') then
    alter table public.tour_packages add constraint tour_packages_json_arrays
      check (
        jsonb_typeof(gallery_images) = 'array'
        and jsonb_typeof(included_items) = 'array'
        and jsonb_typeof(excluded_items) = 'array'
        and jsonb_typeof(highlights) = 'array'
      );
  end if;
end
$$;

-- ---------------------------------------------------------------------------
-- 5.5 package_itinerary
-- Cascade is correct here: an itinerary day has no meaning without its package,
-- and a package can only be hard-deleted when it has no dependent bookings.
-- ---------------------------------------------------------------------------
create table if not exists public.package_itinerary (
  id            uuid primary key default gen_random_uuid(),
  package_id    uuid not null references public.tour_packages (id) on delete cascade,
  day_number    integer not null,
  title         text not null,
  description   text,
  accommodation text,
  meals         text[] not null default '{}',
  activities    text[] not null default '{}',
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  constraint package_itinerary_unique_day unique (package_id, day_number)
);

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'package_itinerary_day_number_positive') then
    alter table public.package_itinerary add constraint package_itinerary_day_number_positive
      check (day_number between 1 and 365);
  end if;

  if not exists (select 1 from pg_constraint where conname = 'package_itinerary_title_length') then
    alter table public.package_itinerary add constraint package_itinerary_title_length
      check (char_length(title) between 2 and 200);
  end if;
end
$$;

-- ---------------------------------------------------------------------------
-- 5.6 package_availability
-- booked_slots is only ever mutated through the reservation functions in 003.
-- ---------------------------------------------------------------------------
create table if not exists public.package_availability (
  id               uuid primary key default gen_random_uuid(),
  package_id       uuid not null references public.tour_packages (id) on delete cascade,
  start_date       date not null,
  end_date         date not null,
  available_slots  integer not null,
  booked_slots     integer not null default 0,
  price_override   numeric(12,2),
  status           public.availability_status not null default 'available',
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  constraint package_availability_unique_window unique (package_id, start_date)
);

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'package_availability_dates_ordered') then
    alter table public.package_availability add constraint package_availability_dates_ordered
      check (end_date >= start_date);
  end if;

  if not exists (select 1 from pg_constraint where conname = 'package_availability_slots_non_negative') then
    alter table public.package_availability add constraint package_availability_slots_non_negative
      check (available_slots >= 0 and booked_slots >= 0);
  end if;

  -- The overbooking backstop. Even if application logic is bypassed entirely,
  -- the database refuses to record more bookings than capacity.
  if not exists (select 1 from pg_constraint where conname = 'package_availability_no_overbooking') then
    alter table public.package_availability add constraint package_availability_no_overbooking
      check (booked_slots <= available_slots);
  end if;

  if not exists (select 1 from pg_constraint where conname = 'package_availability_price_override_non_negative') then
    alter table public.package_availability add constraint package_availability_price_override_non_negative
      check (price_override is null or price_override >= 0);
  end if;
end
$$;

-- ---------------------------------------------------------------------------
-- 5.7 enquiries
-- Public visitors may INSERT (see 005) but never SELECT.
-- ---------------------------------------------------------------------------
create table if not exists public.enquiries (
  id                        uuid primary key default gen_random_uuid(),
  enquiry_number            text not null unique,
  package_id                uuid references public.tour_packages (id) on delete set null,
  destination_id            uuid references public.destinations (id) on delete set null,
  customer_id               uuid references public.profiles (id) on delete set null,
  full_name                 text not null,
  email                     text not null,
  phone                     text,
  country                   text,
  travel_start_date         date,
  travel_end_date           date,
  number_of_adults          integer not null default 1,
  number_of_children        integer not null default 0,
  estimated_budget          numeric(12,2),
  currency                  text not null default 'USD',
  message                   text not null,
  preferred_contact_method  text,
  source                    text,
  status                    public.enquiry_status not null default 'new',
  assigned_to               uuid references public.profiles (id) on delete set null,
  internal_notes            text,
  last_contacted_at         timestamptz,
  -- Consent + provenance captured at submission time for GDPR evidencing.
  consent_given             boolean not null default false,
  consent_given_at          timestamptz,
  submitted_ip              inet,
  submitted_user_agent      text,
  -- Set when this enquiry has been converted; the booking also links back.
  converted_booking_id      uuid,
  anonymised_at             timestamptz,
  created_at                timestamptz not null default now(),
  updated_at                timestamptz not null default now(),
  deleted_at                timestamptz
);

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'enquiries_number_format') then
    alter table public.enquiries add constraint enquiries_number_format
      check (enquiry_number ~ '^ENQ-[0-9]{4}-[0-9]{6}$');
  end if;

  if not exists (select 1 from pg_constraint where conname = 'enquiries_full_name_length') then
    alter table public.enquiries add constraint enquiries_full_name_length
      check (char_length(full_name) between 2 and 100);
  end if;

  if not exists (select 1 from pg_constraint where conname = 'enquiries_email_format') then
    alter table public.enquiries add constraint enquiries_email_format
      check (char_length(email) <= 254 and email ~* '^[^@\s]+@[^@\s]+\.[a-z]{2,}$');
  end if;

  if not exists (select 1 from pg_constraint where conname = 'enquiries_phone_length') then
    alter table public.enquiries add constraint enquiries_phone_length
      check (phone is null or char_length(phone) between 6 and 32);
  end if;

  if not exists (select 1 from pg_constraint where conname = 'enquiries_message_length') then
    alter table public.enquiries add constraint enquiries_message_length
      check (char_length(message) between 10 and 2000);
  end if;

  if not exists (select 1 from pg_constraint where conname = 'enquiries_traveller_counts') then
    alter table public.enquiries add constraint enquiries_traveller_counts
      check (
        number_of_adults between 1 and 60
        and number_of_children between 0 and 60
      );
  end if;

  if not exists (select 1 from pg_constraint where conname = 'enquiries_budget_non_negative') then
    alter table public.enquiries add constraint enquiries_budget_non_negative
      check (estimated_budget is null or estimated_budget >= 0);
  end if;

  if not exists (select 1 from pg_constraint where conname = 'enquiries_travel_dates_ordered') then
    alter table public.enquiries add constraint enquiries_travel_dates_ordered
      check (
        travel_end_date is null
        or travel_start_date is null
        or travel_end_date >= travel_start_date
      );
  end if;

  if not exists (select 1 from pg_constraint where conname = 'enquiries_contact_method_allowed') then
    alter table public.enquiries add constraint enquiries_contact_method_allowed
      check (
        preferred_contact_method is null
        or preferred_contact_method in ('email', 'phone', 'whatsapp')
      );
  end if;

  if not exists (select 1 from pg_constraint where conname = 'enquiries_currency_format') then
    alter table public.enquiries add constraint enquiries_currency_format
      check (currency ~ '^[A-Z]{3}$');
  end if;
end
$$;

-- ---------------------------------------------------------------------------
-- 5.8 bookings
-- Rows are only created through public.create_booking() (see 003), which
-- calculates totals server-side and reserves availability atomically.
-- ---------------------------------------------------------------------------
create table if not exists public.bookings (
  id                      uuid primary key default gen_random_uuid(),
  booking_number          text not null unique,
  customer_id             uuid references public.profiles (id) on delete set null,
  -- Restrict: a package with bookings can never be hard-deleted, only archived.
  package_id              uuid not null references public.tour_packages (id) on delete restrict,
  availability_id         uuid references public.package_availability (id) on delete set null,
  enquiry_id              uuid references public.enquiries (id) on delete set null,
  lead_traveller_name     text not null,
  lead_traveller_email    text not null,
  lead_traveller_phone    text,
  lead_traveller_country  text,
  travel_start_date       date not null,
  travel_end_date         date,
  number_of_adults        integer not null default 1,
  number_of_children      integer not null default 0,
  number_of_infants       integer not null default 0,
  subtotal                numeric(12,2) not null,
  discount_amount         numeric(12,2) not null default 0,
  tax_amount              numeric(12,2) not null default 0,
  total_amount            numeric(12,2) not null,
  amount_paid             numeric(12,2) not null default 0,
  currency                text not null default 'USD',
  booking_status          public.booking_status not null default 'pending',
  payment_status          public.payment_status not null default 'unpaid',
  special_requests        text,
  admin_notes             text,
  cancellation_reason     text,
  cancelled_at            timestamptz,
  cancelled_by            uuid references public.profiles (id) on delete set null,
  confirmed_at            timestamptz,
  completed_at            timestamptz,
  -- Guards against duplicate submissions from retried requests.
  idempotency_key         text unique,
  -- True once cancel/reject has returned the seats to package_availability, so
  -- capacity is never released twice for the same booking.
  slots_released          boolean not null default false,
  consent_given           boolean not null default false,
  terms_accepted_at       timestamptz,
  anonymised_at           timestamptz,
  created_at              timestamptz not null default now(),
  updated_at              timestamptz not null default now(),
  deleted_at              timestamptz
);

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'bookings_number_format') then
    alter table public.bookings add constraint bookings_number_format
      check (booking_number ~ '^BKG-[0-9]{4}-[0-9]{6}$');
  end if;

  if not exists (select 1 from pg_constraint where conname = 'bookings_lead_name_length') then
    alter table public.bookings add constraint bookings_lead_name_length
      check (char_length(lead_traveller_name) between 2 and 100);
  end if;

  if not exists (select 1 from pg_constraint where conname = 'bookings_lead_email_format') then
    alter table public.bookings add constraint bookings_lead_email_format
      check (char_length(lead_traveller_email) <= 254
             and lead_traveller_email ~* '^[^@\s]+@[^@\s]+\.[a-z]{2,}$');
  end if;

  if not exists (select 1 from pg_constraint where conname = 'bookings_traveller_counts_non_negative') then
    alter table public.bookings add constraint bookings_traveller_counts_non_negative
      check (
        number_of_adults >= 0
        and number_of_children >= 0
        and number_of_infants >= 0
      );
  end if;

  if not exists (select 1 from pg_constraint where conname = 'bookings_at_least_one_traveller') then
    alter table public.bookings add constraint bookings_at_least_one_traveller
      check (number_of_adults + number_of_children + number_of_infants >= 1);
  end if;

  if not exists (select 1 from pg_constraint where conname = 'bookings_traveller_counts_sane') then
    alter table public.bookings add constraint bookings_traveller_counts_sane
      check (number_of_adults + number_of_children + number_of_infants <= 60);
  end if;

  if not exists (select 1 from pg_constraint where conname = 'bookings_money_non_negative') then
    alter table public.bookings add constraint bookings_money_non_negative
      check (
        subtotal >= 0
        and discount_amount >= 0
        and tax_amount >= 0
        and total_amount >= 0
        and amount_paid >= 0
      );
  end if;

  if not exists (select 1 from pg_constraint where conname = 'bookings_discount_within_subtotal') then
    alter table public.bookings add constraint bookings_discount_within_subtotal
      check (discount_amount <= subtotal);
  end if;

  if not exists (select 1 from pg_constraint where conname = 'bookings_amount_paid_within_total') then
    alter table public.bookings add constraint bookings_amount_paid_within_total
      check (amount_paid <= total_amount);
  end if;

  if not exists (select 1 from pg_constraint where conname = 'bookings_travel_dates_ordered') then
    alter table public.bookings add constraint bookings_travel_dates_ordered
      check (travel_end_date is null or travel_end_date >= travel_start_date);
  end if;

  if not exists (select 1 from pg_constraint where conname = 'bookings_currency_format') then
    alter table public.bookings add constraint bookings_currency_format
      check (currency ~ '^[A-Z]{3}$');
  end if;

  -- A cancelled booking must carry the audit trail that explains it.
  if not exists (select 1 from pg_constraint where conname = 'bookings_cancellation_complete') then
    alter table public.bookings add constraint bookings_cancellation_complete
      check (
        booking_status not in ('cancelled', 'rejected')
        or cancelled_at is not null
      );
  end if;
end
$$;

-- Backfill the enquiry -> booking link now that bookings exists.
do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'enquiries_converted_booking_fk'
  ) then
    alter table public.enquiries
      add constraint enquiries_converted_booking_fk
      foreign key (converted_booking_id)
      references public.bookings (id) on delete set null;
  end if;
end
$$;

-- ---------------------------------------------------------------------------
-- 5.9 booking_travellers
-- passport_number and medical_notes are sensitive: they are excluded from the
-- list-view RPC and only returned by the protected detail query (see 003/005).
-- ---------------------------------------------------------------------------
create table if not exists public.booking_travellers (
  id                    uuid primary key default gen_random_uuid(),
  booking_id            uuid not null references public.bookings (id) on delete cascade,
  traveller_type        public.traveller_type not null default 'adult',
  full_name             text not null,
  date_of_birth         date,
  gender                text,
  nationality           text,
  passport_number       text,
  passport_expiry_date  date,
  dietary_requirements  text,
  medical_notes         text,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now(),
  deleted_at            timestamptz
);

comment on column public.booking_travellers.passport_number is
  'SENSITIVE. Never select into list views or analytics. Purged on erasure requests.';
comment on column public.booking_travellers.medical_notes is
  'SENSITIVE special-category data. Never select into list views or analytics.';

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'booking_travellers_name_length') then
    alter table public.booking_travellers add constraint booking_travellers_name_length
      check (char_length(full_name) between 2 and 100);
  end if;

  if not exists (select 1 from pg_constraint where conname = 'booking_travellers_dob_sane') then
    alter table public.booking_travellers add constraint booking_travellers_dob_sane
      check (date_of_birth is null or date_of_birth between '1900-01-01' and current_date);
  end if;

  if not exists (select 1 from pg_constraint where conname = 'booking_travellers_passport_length') then
    alter table public.booking_travellers add constraint booking_travellers_passport_length
      check (passport_number is null or char_length(passport_number) between 4 and 40);
  end if;
end
$$;

-- ---------------------------------------------------------------------------
-- 5.10 payments
-- Restrict on delete: financial history must survive the booking record.
-- ---------------------------------------------------------------------------
create table if not exists public.payments (
  id                   uuid primary key default gen_random_uuid(),
  booking_id           uuid not null references public.bookings (id) on delete restrict,
  provider             text,
  provider_payment_id  text,
  amount               numeric(12,2) not null,
  currency             text not null,
  status               public.payment_transaction_status not null default 'pending',
  payment_method       text,
  paid_at              timestamptz,
  failure_reason       text,
  metadata             jsonb not null default '{}'::jsonb,
  -- Set for manually recorded (offline) payments so reconciliation is honest.
  recorded_by          uuid references public.profiles (id) on delete set null,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now(),
  deleted_at           timestamptz
);

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'payments_amount_non_negative') then
    alter table public.payments add constraint payments_amount_non_negative
      check (amount >= 0);
  end if;

  if not exists (select 1 from pg_constraint where conname = 'payments_currency_format') then
    alter table public.payments add constraint payments_currency_format
      check (currency ~ '^[A-Z]{3}$');
  end if;

  -- One row per provider transaction; makes webhook handling idempotent.
  if not exists (
    select 1 from pg_constraint where conname = 'payments_provider_reference_unique'
  ) then
    alter table public.payments add constraint payments_provider_reference_unique
      unique (provider, provider_payment_id);
  end if;
end
$$;

-- ---------------------------------------------------------------------------
-- 5.11 saved_trips
-- ---------------------------------------------------------------------------
create table if not exists public.saved_trips (
  id           uuid primary key default gen_random_uuid(),
  customer_id  uuid not null references public.profiles (id) on delete cascade,
  package_id   uuid not null references public.tour_packages (id) on delete cascade,
  created_at   timestamptz not null default now(),
  constraint saved_trips_unique_pair unique (customer_id, package_id)
);

-- Destinations can be saved too; the frontend shortlist mixes both types.
create table if not exists public.saved_destinations (
  id              uuid primary key default gen_random_uuid(),
  customer_id     uuid not null references public.profiles (id) on delete cascade,
  destination_id  uuid not null references public.destinations (id) on delete cascade,
  created_at      timestamptz not null default now(),
  constraint saved_destinations_unique_pair unique (customer_id, destination_id)
);

-- ---------------------------------------------------------------------------
-- 5.12 admin_notes
-- Polymorphic note attached to an enquiry, booking or customer.
-- ---------------------------------------------------------------------------
create table if not exists public.admin_notes (
  id           uuid primary key default gen_random_uuid(),
  entity_type  text not null,
  entity_id    uuid not null,
  note         text not null,
  is_private   boolean not null default true,
  created_by   uuid references public.profiles (id) on delete set null,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  deleted_at   timestamptz
);

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'admin_notes_entity_type_allowed') then
    alter table public.admin_notes add constraint admin_notes_entity_type_allowed
      check (entity_type in ('enquiry', 'booking', 'customer', 'package', 'destination'));
  end if;

  if not exists (select 1 from pg_constraint where conname = 'admin_notes_note_length') then
    alter table public.admin_notes add constraint admin_notes_note_length
      check (char_length(note) between 1 and 4000);
  end if;
end
$$;

-- ---------------------------------------------------------------------------
-- 5.13 audit_logs
-- Append-only. No UPDATE or DELETE policy exists for any role (see 005).
-- ---------------------------------------------------------------------------
create table if not exists public.audit_logs (
  id           uuid primary key default gen_random_uuid(),
  actor_id     uuid references public.profiles (id) on delete set null,
  -- Denormalised so the trail survives actor deletion.
  actor_email  text,
  actor_role   public.app_role,
  action       text not null,
  entity_type  text not null,
  entity_id    uuid,
  old_values   jsonb,
  new_values   jsonb,
  ip_address   inet,
  user_agent   text,
  created_at   timestamptz not null default now()
);

comment on table public.audit_logs is
  'Append-only audit trail. RLS grants SELECT to admins only; no UPDATE/DELETE policy exists for any role.';

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'audit_logs_action_length') then
    alter table public.audit_logs add constraint audit_logs_action_length
      check (char_length(action) between 2 and 80);
  end if;
end
$$;

-- ---------------------------------------------------------------------------
-- 5.14 website_settings
-- ---------------------------------------------------------------------------
create table if not exists public.website_settings (
  id             uuid primary key default gen_random_uuid(),
  setting_key    text not null unique,
  setting_value  jsonb not null,
  is_public      boolean not null default false,
  description    text,
  updated_by     uuid references public.profiles (id) on delete set null,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'website_settings_key_format') then
    alter table public.website_settings add constraint website_settings_key_format
      check (setting_key ~ '^[a-z0-9_]{2,64}$');
  end if;
end
$$;

-- ---------------------------------------------------------------------------
-- Rate limiting for anonymous submissions (anti-spam, see section 5.7)
-- Written only by SECURITY DEFINER functions; no role has direct policies.
-- ---------------------------------------------------------------------------
create table if not exists public.submission_rate_limits (
  id           uuid primary key default gen_random_uuid(),
  bucket_key   text not null,
  kind         text not null,
  created_at   timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Reference-number counters. Per (prefix, year) so numbering restarts annually
-- and stays gapless under concurrency via row locking in 003.
-- ---------------------------------------------------------------------------
create table if not exists public.reference_counters (
  prefix      text not null,
  year        integer not null,
  last_value  bigint not null default 0,
  primary key (prefix, year)
);

-- ---------------------------------------------------------------------------
-- Notification outbox — the integration point for transactional email (§24).
-- Rows are enqueued in the same transaction as the business event; delivery is
-- a separate concern so a failing provider never blocks a booking.
-- ---------------------------------------------------------------------------
create table if not exists public.notification_outbox (
  id               uuid primary key default gen_random_uuid(),
  event            text not null,
  recipient_email  text not null,
  payload          jsonb not null default '{}'::jsonb,
  -- Deduplication key: "booking_confirmed:<booking_id>" etc.
  idempotency_key  text not null unique,
  status           text not null default 'pending',
  attempts         integer not null default 0,
  last_error       text,
  sent_at          timestamptz,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'notification_outbox_status_allowed') then
    alter table public.notification_outbox add constraint notification_outbox_status_allowed
      check (status in ('pending', 'sent', 'failed', 'skipped'));
  end if;
end
$$;

-- ============================================================================
-- Row Level Security — enabled here, with the tables
-- ============================================================================
--
-- Deliberately written as eighteen explicit statements rather than a loop.
--
-- Two reasons. A `do $$ ... execute format(...) $$` block is invisible to
-- static analysis, so linters (including Supabase's own SQL editor) report
-- these tables as unprotected and a reviewer has to run the migration to find
-- out otherwise. And enabling RLS in 002 rather than 005 removes the window in
-- which the tables exist with RLS off — if someone runs 002 and stops, the
-- tables deny everything rather than exposing everything.
--
-- RLS with no policies is deny-all. Migration 005 then adds the policies that
-- selectively permit access.
-- ============================================================================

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
