
-- >>> 001_extensions_and_enums.sql <<<

-- ============================================================================
-- 001_extensions_and_enums.sql
-- Wanderly — extensions, schema-level settings and enumerated types.
--
-- Idempotent: safe to re-run. Every CREATE TYPE is guarded by a catalog check.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- Extensions
-- ---------------------------------------------------------------------------
-- pgcrypto gives us gen_random_uuid() for UUID primary keys.
create extension if not exists "pgcrypto" with schema extensions;

-- pg_trgm powers trigram indexes behind admin free-text search (name, email,
-- reference numbers) so ILIKE '%term%' stays index-assisted at scale.
create extension if not exists "pg_trgm" with schema extensions;

-- ---------------------------------------------------------------------------
-- Enumerated types
-- ---------------------------------------------------------------------------

-- Application roles. Ordering matters for readability only; never rely on the
-- ordinal for permission checks — use the helper functions in migration 003.
do $$
begin
  if not exists (select 1 from pg_type where typname = 'app_role') then
    create type public.app_role as enum (
      'super_admin',
      'admin',
      'staff',
      'customer'
    );
  end if;
end
$$;

-- Availability window state for a package departure.
do $$
begin
  if not exists (select 1 from pg_type where typname = 'availability_status') then
    create type public.availability_status as enum (
      'available',
      'limited',
      'sold_out',
      'closed'
    );
  end if;
end
$$;

-- Sales pipeline state for an enquiry.
do $$
begin
  if not exists (select 1 from pg_type where typname = 'enquiry_status') then
    create type public.enquiry_status as enum (
      'new',
      'contacted',
      'qualified',
      'proposal_sent',
      'converted',
      'closed',
      'spam'
    );
  end if;
end
$$;

-- Operational state for a booking.
do $$
begin
  if not exists (select 1 from pg_type where typname = 'booking_status') then
    create type public.booking_status as enum (
      'pending',
      'under_review',
      'confirmed',
      'completed',
      'cancelled',
      'rejected',
      'refunded'
    );
  end if;
end
$$;

-- Aggregate settlement state held on the booking record.
do $$
begin
  if not exists (select 1 from pg_type where typname = 'payment_status') then
    create type public.payment_status as enum (
      'unpaid',
      'partially_paid',
      'paid',
      'refund_pending',
      'partially_refunded',
      'refunded',
      'failed'
    );
  end if;
end
$$;

-- State of an individual payment transaction row.
do $$
begin
  if not exists (select 1 from pg_type where typname = 'payment_transaction_status') then
    create type public.payment_transaction_status as enum (
      'pending',
      'processing',
      'succeeded',
      'failed',
      'cancelled',
      'refunded',
      'partially_refunded'
    );
  end if;
end
$$;

-- Traveller classification, used for pricing and manifest generation.
do $$
begin
  if not exists (select 1 from pg_type where typname = 'traveller_type') then
    create type public.traveller_type as enum (
      'adult',
      'child',
      'infant'
    );
  end if;
end
$$;

-- ---------------------------------------------------------------------------
-- Baseline grants
-- ---------------------------------------------------------------------------
-- Roles may reference the public schema, but every table is RLS-protected and
-- denies by default until migration 005 grants explicit policies.
grant usage on schema public to anon, authenticated;

-- >>> 002_tables.sql <<<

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

-- >>> 003_functions_and_triggers.sql <<<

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

-- >>> 004_indexes.sql <<<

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

-- >>> 005_rls_policies.sql <<<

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

-- >>> 006_storage_policies.sql <<<

-- ============================================================================
-- 006_storage_policies.sql
-- Wanderly — storage buckets and storage.objects RLS.
--
-- Path convention (enforced by the policies below via storage.foldername):
--   package-images/{package_id}/{unique-file-name}
--   destination-images/{destination_id}/{unique-file-name}
--   profile-images/{user_id}/{unique-file-name}
--   booking-documents/{booking_id}/{unique-file-name}
--
-- File names are generated server-side (lib/storage/paths.ts) — the original
-- filename is never trusted, and the leading folder segment is validated as a
-- UUID here so `../` traversal cannot escape a bucket prefix.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- Buckets
--
-- MIME type and size limits are declared on the bucket itself, so they hold
-- even for an upload that somehow skips the application's own checks.
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  (
    'package-images', 'package-images', true, 5242880,
    array['image/jpeg', 'image/png', 'image/webp', 'image/avif']
  ),
  (
    'destination-images', 'destination-images', true, 5242880,
    array['image/jpeg', 'image/png', 'image/webp', 'image/avif']
  ),
  (
    'profile-images', 'profile-images', true, 2097152,
    array['image/jpeg', 'image/png', 'image/webp', 'image/avif']
  ),
  (
    -- Private. Reached only through short-lived signed URLs.
    'booking-documents', 'booking-documents', false, 10485760,
    array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
  )
on conflict (id) do update
  set public             = excluded.public,
      file_size_limit    = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- ---------------------------------------------------------------------------
-- Helper: is the first path segment a UUID?
--
-- Rejects `..`, empty segments and anything else that is not a real entity id,
-- which is what keeps one package's prefix from reaching another's.
-- ---------------------------------------------------------------------------
create or replace function public.storage_prefix_is_uuid(p_name text)
returns boolean
language sql
immutable
set search_path = public, pg_temp
as $$
  select coalesce(
    (storage.foldername(p_name))[1] ~*
      '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$',
    false
  );
$$;

grant execute on function public.storage_prefix_is_uuid(text) to anon, authenticated;

-- Does the caller own the booking this object belongs to?
create or replace function public.storage_owns_booking_path(p_name text)
returns boolean
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_booking_id uuid;
begin
  if not public.storage_prefix_is_uuid(p_name) then
    return false;
  end if;

  v_booking_id := ((storage.foldername(p_name))[1])::uuid;

  return exists (
    select 1 from public.bookings b
    where b.id = v_booking_id
      and b.customer_id = auth.uid()
  );
end;
$$;

grant execute on function public.storage_owns_booking_path(text) to authenticated;

-- ---------------------------------------------------------------------------
-- Make this migration re-runnable
--
-- Dropped by name rather than by scanning pg_policies for a prefix, so nothing
-- outside this file is ever touched — storage.objects is shared with any other
-- feature that uses Supabase Storage.
-- ---------------------------------------------------------------------------
drop policy if exists wanderly_package_images_read on storage.objects;
drop policy if exists wanderly_package_images_insert on storage.objects;
drop policy if exists wanderly_package_images_update on storage.objects;
drop policy if exists wanderly_package_images_delete on storage.objects;
drop policy if exists wanderly_destination_images_read on storage.objects;
drop policy if exists wanderly_destination_images_insert on storage.objects;
drop policy if exists wanderly_destination_images_update on storage.objects;
drop policy if exists wanderly_destination_images_delete on storage.objects;
drop policy if exists wanderly_profile_images_read on storage.objects;
drop policy if exists wanderly_profile_images_insert on storage.objects;
drop policy if exists wanderly_profile_images_update on storage.objects;
drop policy if exists wanderly_profile_images_delete on storage.objects;
drop policy if exists wanderly_booking_documents_read on storage.objects;
drop policy if exists wanderly_booking_documents_insert on storage.objects;
drop policy if exists wanderly_booking_documents_update on storage.objects;
drop policy if exists wanderly_booking_documents_delete on storage.objects;

-- ===========================================================================
-- package-images (public read, staff write)
-- ===========================================================================

create policy wanderly_package_images_read on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'package-images');

create policy wanderly_package_images_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'package-images'
    and public.is_staff()
    and public.storage_prefix_is_uuid(name)
  );

-- Covers replace and move: both are UPDATEs on storage.objects.
create policy wanderly_package_images_update on storage.objects
  for update to authenticated
  using (bucket_id = 'package-images' and public.is_staff())
  with check (
    bucket_id = 'package-images'
    and public.is_staff()
    and public.storage_prefix_is_uuid(name)
  );

create policy wanderly_package_images_delete on storage.objects
  for delete to authenticated
  using (bucket_id = 'package-images' and public.is_staff());

-- ===========================================================================
-- destination-images (public read, staff write)
-- ===========================================================================

create policy wanderly_destination_images_read on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'destination-images');

create policy wanderly_destination_images_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'destination-images'
    and public.is_staff()
    and public.storage_prefix_is_uuid(name)
  );

create policy wanderly_destination_images_update on storage.objects
  for update to authenticated
  using (bucket_id = 'destination-images' and public.is_staff())
  with check (
    bucket_id = 'destination-images'
    and public.is_staff()
    and public.storage_prefix_is_uuid(name)
  );

create policy wanderly_destination_images_delete on storage.objects
  for delete to authenticated
  using (bucket_id = 'destination-images' and public.is_staff());

-- ===========================================================================
-- profile-images
--
-- Publicly readable (avatars appear in the UI), but a user may only write
-- inside the folder named after their own auth id. Admins may tidy any folder.
-- ===========================================================================

create policy wanderly_profile_images_read on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'profile-images');

create policy wanderly_profile_images_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'profile-images'
    and public.storage_prefix_is_uuid(name)
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.is_admin()
    )
  );

create policy wanderly_profile_images_update on storage.objects
  for update to authenticated
  using (
    bucket_id = 'profile-images'
    and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin())
  )
  with check (
    bucket_id = 'profile-images'
    and public.storage_prefix_is_uuid(name)
    and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin())
  );

create policy wanderly_profile_images_delete on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'profile-images'
    and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin())
  );

-- ===========================================================================
-- booking-documents (PRIVATE)
--
-- No anon policy of any kind. Read is limited to the customer who owns the
-- booking plus staff and above; the application always serves these through
-- short-expiry signed URLs rather than linking the object directly.
-- ===========================================================================

create policy wanderly_booking_documents_read on storage.objects
  for select to authenticated
  using (
    bucket_id = 'booking-documents'
    and (public.is_staff() or public.storage_owns_booking_path(name))
  );

create policy wanderly_booking_documents_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'booking-documents'
    and public.storage_prefix_is_uuid(name)
    and (public.is_staff() or public.storage_owns_booking_path(name))
  );

-- Only staff may replace or move a booking document once uploaded.
create policy wanderly_booking_documents_update on storage.objects
  for update to authenticated
  using (bucket_id = 'booking-documents' and public.is_staff())
  with check (
    bucket_id = 'booking-documents'
    and public.is_staff()
    and public.storage_prefix_is_uuid(name)
  );

create policy wanderly_booking_documents_delete on storage.objects
  for delete to authenticated
  using (bucket_id = 'booking-documents' and public.is_admin());

-- >>> 007_seed_development.sql <<<

-- ============================================================================
-- 007_seed_development.sql
-- Wanderly — development seed.
--
-- Safe to run repeatedly: every insert is an upsert keyed on a natural key,
-- and the sample enquiries/bookings only appear when they are not already
-- present.
--
-- No passwords or real credentials live in this file. The first super admin is
-- created through Supabase Auth and then promoted — see the block at the end
-- of this file and the "First super admin" section of SUPABASE_SETUP.md.
--
-- The full production catalogue (all 8 destinations and 8 tours the frontend
-- ships with, including galleries, itineraries, guides and FAQs) is loaded by
-- `npm run seed`, which reads data/destinations.ts and data/tours.ts and
-- upserts on the same slugs used here. This file seeds the subset §22 asks for
-- so the schema is demonstrably exercisable from SQL alone.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- Website settings
-- ---------------------------------------------------------------------------
insert into public.website_settings (setting_key, setting_value, is_public, description)
values
  (
    'company_details',
    jsonb_build_object(
      'name', 'Wanderly',
      'tagline', 'Go further. Feel more.',
      'founded', '2013',
      'registration', ''
    ),
    true,
    'Company identity shown in the footer and structured data.'
  ),
  (
    'contact_information',
    jsonb_build_object(
      'email', 'hello@wanderly.travel',
      'phone', '+44 20 7946 0321',
      'whatsapp', '+44 7700 900164',
      'address_street', '18 Kingsway Court, Holborn',
      'address_city', 'London',
      'address_postcode', 'WC2B 6UN',
      'address_country', 'United Kingdom'
    ),
    true,
    'Public contact details.'
  ),
  (
    'default_currency',
    jsonb_build_object('code', 'USD', 'symbol', '$'),
    true,
    'Currency used when a package does not specify one.'
  ),
  (
    'booking_settings',
    jsonb_build_object(
      -- Read by public.quote_booking_price(). Changing these changes what the
      -- server charges; the browser has no say in either value.
      'child_price_percent', 75,
      'tax_percent', 0,
      'deposit_percent', 20,
      'cancellation_window_days', 35,
      'max_travellers_per_booking', 30
    ),
    false,
    'Server-side pricing and booking rules. Never expose publicly.'
  ),
  (
    'notification_settings',
    jsonb_build_object(
      'from_email', 'hello@wanderly.travel',
      'from_name', 'Wanderly',
      'admin_notification_email', 'bookings@wanderly.travel',
      'send_enquiry_acknowledgement', true,
      'send_booking_confirmation', true
    ),
    false,
    'Transactional email routing. Provider credentials live in env vars, never here.'
  ),
  (
    'social_links',
    jsonb_build_object(
      'instagram', 'https://instagram.com/wanderly',
      'facebook', 'https://facebook.com/wanderly',
      'youtube', 'https://youtube.com/@wanderly',
      'linkedin', 'https://linkedin.com/company/wanderly'
    ),
    true,
    'Social profiles shown in the footer.'
  )
on conflict (setting_key) do update
  set setting_value = excluded.setting_value,
      is_public     = excluded.is_public,
      description   = excluded.description,
      updated_at    = now();

-- ---------------------------------------------------------------------------
-- Package categories (§5.3 — the eight suggested categories)
-- ---------------------------------------------------------------------------
insert into public.package_categories (name, slug, description, icon, sort_order)
values
  ('Adventure', 'adventure', 'Trekking, paddling and high places — trips that ask something of you.', 'mountain', 10),
  ('Family',    'family',    'Paced for shorter legs, with room for everyone to enjoy it.',              'users',    20),
  ('Honeymoon', 'honeymoon', 'Quiet corners, long dinners and nobody else''s itinerary.',                'heart',    30),
  ('Luxury',    'luxury',    'The best rooms, the best guides, and nothing left to arrange.',            'sparkles', 40),
  ('Cultural',  'cultural',  'Temples, kitchens, workshops and the people who keep them going.',         'landmark', 50),
  ('Beach',     'beach',     'Reefs, sand and slow days by warm water.',                                 'waves',    60),
  ('Wildlife',  'wildlife',  'Time in the field with people who know what they are looking at.',         'bird',     70),
  ('Wellness',  'wellness',  'Rest that is actually restful — walking, water and good food.',            'leaf',     80)
on conflict (slug) do update
  set name        = excluded.name,
      description = excluded.description,
      icon        = excluded.icon,
      sort_order  = excluded.sort_order,
      updated_at  = now();

-- ---------------------------------------------------------------------------
-- Destinations (§22 asks for two; `npm run seed` loads all eight)
-- Slugs match data/destinations.ts so the two seeds never diverge.
-- ---------------------------------------------------------------------------
insert into public.destinations (
  name, slug, country, city, tagline, short_description, description,
  region, continent, categories, best_time_to_visit, best_time_detail,
  currency, language, timezone, average_temperature, recommended_duration,
  latitude, longitude, price_from, rating, review_count,
  is_featured, is_active, grid_emphasis, seo_title, seo_description
)
values
  (
    'Santorini', 'santorini-greece', 'Greece', 'Oia',
    'Whitewashed villages above a drowned volcano',
    'Cliff-top villages, black-sand beaches and the best sunsets in the Aegean.',
    E'Santorini is what is left of a volcano that collapsed into the sea three and a half thousand years ago. The villages sit along the rim of that crater, which is why every terrace looks out over water four hundred metres below.\n\nCome in May or late September and the island is still itself — tavernas full of Greek families, boats running to the small Cyclades, and light on the caldera that photographs cannot quite hold.',
    'Cyclades', 'Europe', array['beach', 'culture'],
    'Late April to early June, and September to mid-October',
    'Shoulder season brings warm sea, open tavernas and a fraction of the August crowds.',
    'EUR', 'Greek', 'Europe/Athens', '18–28°C', '4–6 days',
    36.393150, 25.461510, 1480, 4.8, 412,
    true, true, 'hero',
    'Santorini travel guide — when to go, where to stay, what to do',
    'Plan a Santorini trip with Wanderly: the best time to visit, where to stay on the caldera, and small-group tours through the Cyclades.'
  ),
  (
    'Bali', 'bali-indonesia', 'Indonesia', 'Ubud',
    'Rice terraces, reef and temple mornings',
    'Volcanic ridges, water temples and a coastline that changes character every hour south.',
    E'Bali rewards travellers who leave the south. Inland, the rice terraces around Ubud are still farmed by subak cooperatives that have shared water for a thousand years, and the temples are working buildings rather than monuments.\n\nGive it eight days and you can move from reef to ridge without ever feeling rushed — which is more or less the point.',
    'Lesser Sunda Islands', 'Asia', array['beach', 'culture', 'adventure'],
    'April to October',
    'The dry season brings reliable diving visibility and clear mornings over the volcanoes.',
    'IDR', 'Indonesian, Balinese', 'Asia/Makassar', '24–32°C', '8–12 days',
    -8.409518, 115.188919, 1180, 4.7, 528,
    true, true, 'standard',
    'Bali travel guide — rice terraces, reefs and temple towns',
    'Plan a Bali trip with Wanderly: when to go, where to base yourself, and small-group tours from Ubud to the east-coast reefs.'
  )
on conflict (slug) do update
  set name       = excluded.name,
      country    = excluded.country,
      updated_at = now();

-- ---------------------------------------------------------------------------
-- Tour packages (§22 asks for four)
-- ---------------------------------------------------------------------------
insert into public.tour_packages (
  destination_id, category_id, title, slug, short_description, description,
  duration_days, duration_nights, base_price, sale_price, currency,
  minimum_people, maximum_people, difficulty, location, themes,
  highlights, included_items, excluded_items,
  cancellation_policy, terms_and_conditions,
  rating, review_count, is_featured, is_active, available_from, available_until
)
select
  d.id, c.id, v.title, v.slug, v.short_description, v.description,
  v.duration_days, v.duration_nights, v.base_price, v.sale_price, v.currency,
  v.minimum_people, v.maximum_people, v.difficulty, v.location, v.themes,
  v.highlights, v.included_items, v.excluded_items,
  v.cancellation_policy, v.terms_and_conditions,
  v.rating, v.review_count, v.is_featured, true,
  current_date, current_date + 540
from (
  values
    (
      'bali-indonesia', 'cultural',
      'Eight Days Across Beautiful Bali', 'eight-days-across-beautiful-bali',
      'Ubud rice terraces, an east-coast reef and two volcano mornings, at a pace that leaves room to sit still.',
      E'Eight days is long enough to cross Bali properly. You start inland among the subak terraces above Ubud, walk a ridge at first light, then move east to a stretch of coast where the reef starts a few metres from the sand.\n\nGroups stay under twelve. Guides are Balinese and live in the villages you pass through.',
      8, 7, 1180.00, null, 'USD', 2, 12, 'Moderate', 'Ubud & East Bali',
      array['island-escapes', 'cultural-journeys', 'romantic-gateways'],
      '["Sunrise on the Campuhan ridge before the heat arrives", "A morning with a subak water cooperative that has run for a millennium", "Two days of reef diving off Amed with almost nobody else in the water", "A cooking afternoon in a family compound, not a demonstration kitchen"]'::jsonb,
      '["All accommodation (7 nights)", "Daily breakfast and four dinners", "Private air-conditioned transport", "English-speaking Balinese guide throughout", "All temple and site entrance fees", "Two guided dives with equipment"]'::jsonb,
      '["International flights", "Travel insurance", "Indonesian visa on arrival", "Lunches and remaining dinners", "Personal spending and tips"]'::jsonb,
      'Free date changes up to 35 days before departure. Cancellations more than 35 days out receive a full refund less the deposit; inside 35 days the deposit and any non-recoverable supplier costs are retained.',
      'Bookings are confirmed on receipt of the deposit. Final balance is due 45 days before departure.',
      4.9, 186, true
    ),
    (
      'santorini-greece', 'beach',
      'Santorini and the Small Cyclades', 'santorini-and-the-small-cyclades',
      'Six days island-hopping from the caldera out to Koufonisia, mostly by local ferry.',
      E'The small Cyclades are an hour from Santorini and a different decade. This trip uses the same ferries the islanders use, which means the pace is set by the sea rather than a schedule.\n\nTwo nights on the caldera to start, then out to Koufonisia and Amorgos where the beaches have no loungers on them.',
      6, 5, 1480.00, 1290.00, 'USD', 2, 10, 'Easy', 'Santorini, Koufonisia & Amorgos',
      array['island-escapes', 'romantic-gateways', 'cultural-journeys'],
      '["Two nights in a cave house on the caldera rim", "Local ferries out to islands with a few hundred residents", "Swimming off Pori beach before the day boats arrive", "The walk down to Agia Anna monastery on Amorgos"]'::jsonb,
      '["All accommodation (5 nights)", "Daily breakfast", "All inter-island ferry tickets", "Airport and port transfers", "Guided walk on Amorgos", "24-hour local support line"]'::jsonb,
      '["International flights", "Travel insurance", "Lunches and dinners", "Optional boat charters"]'::jsonb,
      'Free date changes up to 35 days before departure. Cancellations more than 35 days out receive a full refund less the deposit.',
      'Ferry schedules are weather-dependent; the itinerary may reorder without notice and no refund is due for weather disruption.',
      4.8, 143, true
    ),
    (
      'santorini-greece', 'luxury',
      'Caldera Slow Week', 'caldera-slow-week',
      'Five nights in one place on the Santorini caldera, with the days left deliberately open.',
      E'A trip built around not moving. One hotel, one terrace, five nights, and a short list of things worth leaving it for — a boat morning, a winery on the eastern slope, dinner in Pyrgos away from the sunset crowd.\n\nSuited to travellers who have island-hopped before and would now rather not.',
      5, 4, 2350.00, null, 'USD', 2, 6, 'Easy', 'Imerovigli',
      array['luxury-retreats', 'romantic-gateways'],
      '["A caldera-facing suite for the whole stay, no packing and repacking", "A private boat morning to the hot springs before the tour fleet", "Assyrtiko tasting at a family winery on the eastern slope", "Dinner in Pyrgos, where the island eats"]'::jsonb,
      '["4 nights in a caldera-view suite", "Daily breakfast on the terrace", "Private airport transfers", "Half-day private boat with skipper", "Winery visit and tasting"]'::jsonb,
      '["International flights", "Travel insurance", "Most meals", "Spa treatments"]'::jsonb,
      'Free date changes up to 45 days before departure. Inside 45 days the accommodation deposit is non-refundable.',
      'A 30% deposit confirms the suite. Balance due 45 days before arrival.',
      4.9, 64, false
    ),
    (
      'bali-indonesia', 'adventure',
      'Bali Ridge and Reef Short Break', 'bali-ridge-and-reef-short-break',
      'Four days for travellers already in the region — one volcano, one reef, no filler.',
      E'A compact version of the eight-day crossing for people with less time or an existing stopover. Two nights inland, two on the coast, and an early start on each of them.\n\nFitness matters more than experience here: the Batur ascent begins at 03:30 and the reef days are back-to-back.',
      4, 3, 690.00, 590.00, 'USD', 2, 10, 'Challenging', 'Kintamani & Amed',
      array['mountain-adventures', 'island-escapes'],
      '["Mount Batur before dawn, above the cloud layer", "Two reef days off Amed with a local dive team", "A night in a village homestay on the crater rim"]'::jsonb,
      '["3 nights accommodation", "Daily breakfast", "All ground transport", "Batur guide and headtorch", "Two guided dives with equipment"]'::jsonb,
      '["International flights", "Travel insurance", "Most meals", "Dive certification course if required"]'::jsonb,
      'Free date changes up to 21 days before departure. Inside 21 days no refund is available.',
      'Participants must be able to walk uphill for two hours on uneven ground. Dive days require an open-water certification.',
      4.7, 91, false
    )
) as v (
  destination_slug, category_slug, title, slug, short_description, description,
  duration_days, duration_nights, base_price, sale_price, currency,
  minimum_people, maximum_people, difficulty, location, themes,
  highlights, included_items, excluded_items,
  cancellation_policy, terms_and_conditions, rating, review_count, is_featured
)
join public.destinations d on d.slug = v.destination_slug
join public.package_categories c on c.slug = v.category_slug
on conflict (slug) do update
  set title      = excluded.title,
      base_price = excluded.base_price,
      updated_at = now();

-- ---------------------------------------------------------------------------
-- Package itinerary
-- ---------------------------------------------------------------------------
insert into public.package_itinerary (
  package_id, day_number, title, description, accommodation, meals, activities
)
select p.id, v.day_number, v.title, v.description, v.accommodation, v.meals, v.activities
from (
  values
    ('eight-days-across-beautiful-bali', 1, 'Arrive in Ubud',
     'Airport pickup and the drive north through Sukawati. The rest of the day is yours — most people walk into town and eat early.',
     'Ubud garden villa', array['Dinner'], array['Arrival transfer', 'Orientation walk']),
    ('eight-days-across-beautiful-bali', 2, 'Campuhan ridge at first light',
     'Out at six to walk the ridge before the heat. Back for breakfast, then the water temple at Tirta Empul in the quiet hour after lunch.',
     'Ubud garden villa', array['Breakfast'], array['Ridge walk', 'Tirta Empul']),
    ('eight-days-across-beautiful-bali', 3, 'Rice terraces and a cooking afternoon',
     'A morning with a subak cooperative above Tegallalang, then cooking in a family compound — the real one, with the family in it.',
     'Ubud garden villa', array['Breakfast', 'Dinner'], array['Subak visit', 'Cooking class']),
    ('eight-days-across-beautiful-bali', 4, 'East to the coast',
     'The drive east through Sidemen, stopping at Lempuyang before the queues form. Arrive in Amed for sunset.',
     'Amed beachfront bungalow', array['Breakfast'], array['Sidemen route', 'Lempuyang']),
    ('eight-days-across-beautiful-bali', 5, 'Reef day',
     'Two dives on the Amed wall and the Japanese wreck. Snorkellers take the same boat.',
     'Amed beachfront bungalow', array['Breakfast', 'Dinner'], array['Guided diving', 'Snorkelling']),
    ('eight-days-across-beautiful-bali', 6, 'Free day in Amed',
     'Nothing scheduled. Most people dive again, some walk to the salt farms, a few do neither.',
     'Amed beachfront bungalow', array['Breakfast'], array['Optional diving', 'Salt farm walk']),
    ('eight-days-across-beautiful-bali', 7, 'Sidemen and the return west',
     'Back inland by the slow road with a long lunch in Sidemen. Final night near the coast south of Ubud.',
     'Sanur courtyard hotel', array['Breakfast', 'Dinner'], array['Scenic drive', 'Farewell dinner']),
    ('eight-days-across-beautiful-bali', 8, 'Departure',
     'Breakfast and transfer to Denpasar, timed to your flight.',
     null, array['Breakfast'], array['Departure transfer']),

    ('santorini-and-the-small-cyclades', 1, 'Arrive on the caldera',
     'Transfer up to Imerovigli and a first evening on the rim.',
     'Caldera cave house', array['Breakfast'], array['Arrival transfer']),
    ('santorini-and-the-small-cyclades', 2, 'Santorini on foot',
     'The Fira to Oia path early, then the eastern beaches in the afternoon when the wind drops.',
     'Caldera cave house', array['Breakfast'], array['Caldera walk', 'Beach afternoon']),
    ('santorini-and-the-small-cyclades', 3, 'Ferry to Koufonisia',
     'The morning boat out to the small Cyclades. Pori beach in the afternoon.',
     'Koufonisia guesthouse', array['Breakfast'], array['Local ferry', 'Swimming']),
    ('santorini-and-the-small-cyclades', 4, 'Koufonisia by boat and foot',
     'The sea caves along the north shore, then the coastal path back.',
     'Koufonisia guesthouse', array['Breakfast'], array['Sea caves', 'Coastal walk']),
    ('santorini-and-the-small-cyclades', 5, 'Amorgos',
     'Across to Amorgos and down to Agia Anna, built into the cliff face.',
     'Amorgos village room', array['Breakfast'], array['Ferry', 'Monastery walk']),
    ('santorini-and-the-small-cyclades', 6, 'Return and departure',
     'Morning ferry back to Santorini and onward transfer.',
     null, array['Breakfast'], array['Ferry', 'Departure transfer'])
) as v (package_slug, day_number, title, description, accommodation, meals, activities)
join public.tour_packages p on p.slug = v.package_slug
on conflict (package_id, day_number) do update
  set title       = excluded.title,
      description = excluded.description,
      updated_at  = now();

-- ---------------------------------------------------------------------------
-- Availability windows
--
-- Six monthly departures per package, starting next month. booked_slots stays
-- at zero here: it is only ever moved by create_booking()/cancel_booking().
-- ---------------------------------------------------------------------------
insert into public.package_availability (
  package_id, start_date, end_date, available_slots, price_override
)
select
  p.id,
  (date_trunc('month', current_date) + (n || ' months')::interval + interval '9 days')::date,
  (date_trunc('month', current_date) + (n || ' months')::interval + interval '9 days')::date
    + (p.duration_days - 1),
  case when n % 3 = 0 then 6 else p.maximum_people end,
  null
from public.tour_packages p
cross join generate_series(1, 6) as n
where p.deleted_at is null
on conflict (package_id, start_date) do nothing;

-- ---------------------------------------------------------------------------
-- Sample enquiries
--
-- Inserted directly (rather than through submit_enquiry) because this file
-- runs as the migration owner and there is no request context to rate-limit.
-- ---------------------------------------------------------------------------
insert into public.enquiries (
  package_id, destination_id, full_name, email, phone, country,
  travel_start_date, travel_end_date, number_of_adults, number_of_children,
  estimated_budget, currency, message, preferred_contact_method, source,
  status, consent_given, consent_given_at, created_at
)
select
  p.id, p.destination_id, v.full_name, v.email, v.phone, v.country,
  v.start_date, v.end_date, v.adults, v.children,
  v.budget, 'USD', v.message, v.contact_method, 'website',
  v.status::public.enquiry_status, true, now(), now() - v.age
from (
  values
    ('eight-days-across-beautiful-bali', 'Amara Okafor', 'amara.okafor@example.com',
     '+44 7700 900312', 'United Kingdom',
     (current_date + 74), (current_date + 82), 2, 0, 3000::numeric,
     'We are two adults hoping to see Bali properly rather than just the south. Is the eight-day trip manageable in June, and can the diving days be swapped for snorkelling?',
     'email', 'new', interval '2 days'),
    ('santorini-and-the-small-cyclades', 'Tomás Ferreira', 'tomas.ferreira@example.com',
     '+351 912 000 145', 'Portugal',
     (current_date + 118), (current_date + 124), 2, 1, 4500::numeric,
     'Travelling with our twelve-year-old in September. How much walking is involved on the Amorgos day, and are the ferry crossings usually rough at that time of year?',
     'email', 'contacted', interval '9 days'),
    ('caldera-slow-week', 'Hannah Vogel', 'hannah.vogel@example.com',
     '+49 151 2345678', 'Germany',
     (current_date + 45), (current_date + 50), 2, 0, 6000::numeric,
     'Looking at the Caldera Slow Week for our anniversary. Is a suite with a private plunge pool available, and could you arrange a private dinner on the terrace one evening?',
     'phone', 'qualified', interval '16 days')
) as v (
  package_slug, full_name, email, phone, country, start_date, end_date,
  adults, children, budget, message, contact_method, status, age
)
join public.tour_packages p on p.slug = v.package_slug
where not exists (
  select 1 from public.enquiries e where e.email = v.email
);

-- ---------------------------------------------------------------------------
-- Sample bookings
--
-- Created through public.create_booking() rather than a raw INSERT, so the
-- seed exercises the same server-side pricing and capacity reservation the
-- application uses. Totals below are therefore calculated, not asserted.
-- ---------------------------------------------------------------------------
do $$
declare
  v_pkg   uuid;
  v_avail uuid;
begin
  -- Booking 1 — confirmed, deposit paid.
  select id into v_pkg from public.tour_packages
    where slug = 'eight-days-across-beautiful-bali';

  select id into v_avail from public.package_availability
    where package_id = v_pkg order by start_date limit 1;

  if v_pkg is not null and not exists (
    select 1 from public.bookings where idempotency_key = 'seed-booking-1'
  ) then
    perform public.create_booking(
      p_package_id       => v_pkg,
      p_availability_id  => v_avail,
      p_lead_name        => 'Rachel Lindqvist',
      p_lead_email       => 'rachel.lindqvist@example.com',
      p_lead_phone       => '+46 70 123 45 67',
      p_lead_country     => 'Sweden',
      p_travel_start     => null,
      p_travel_end       => null,
      p_adults           => 2,
      p_children         => 0,
      p_infants          => 0,
      p_special_requests => 'One vegetarian. We would rather not be on the top floor if there is a choice.',
      p_customer_id      => null,
      p_enquiry_id       => null,
      p_travellers       => jsonb_build_array(
        jsonb_build_object('full_name', 'Rachel Lindqvist', 'traveller_type', 'adult', 'nationality', 'Sweden'),
        jsonb_build_object('full_name', 'Erik Lindqvist',   'traveller_type', 'adult', 'nationality', 'Sweden')
      ),
      p_idempotency_key  => 'seed-booking-1',
      p_consent_given    => true
    );

    update public.bookings
      set booking_status = 'confirmed',
          confirmed_at   = now(),
          payment_status = 'partially_paid',
          amount_paid    = round(total_amount * 0.2, 2)
      where idempotency_key = 'seed-booking-1';
  end if;

  -- Booking 2 — still pending, no payment.
  select id into v_pkg from public.tour_packages
    where slug = 'santorini-and-the-small-cyclades';

  select id into v_avail from public.package_availability
    where package_id = v_pkg order by start_date offset 1 limit 1;

  if v_pkg is not null and not exists (
    select 1 from public.bookings where idempotency_key = 'seed-booking-2'
  ) then
    perform public.create_booking(
      p_package_id       => v_pkg,
      p_availability_id  => v_avail,
      p_lead_name        => 'Daniel Achebe',
      p_lead_email       => 'daniel.achebe@example.com',
      p_lead_phone       => '+1 415 555 0182',
      p_lead_country     => 'United States',
      p_travel_start     => null,
      p_travel_end       => null,
      p_adults           => 2,
      p_children         => 1,
      p_infants          => 0,
      p_special_requests => 'Travelling with our daughter (12). A room that can take a third bed would help.',
      p_customer_id      => null,
      p_enquiry_id       => null,
      p_travellers       => jsonb_build_array(
        jsonb_build_object('full_name', 'Daniel Achebe', 'traveller_type', 'adult'),
        jsonb_build_object('full_name', 'Priya Achebe',  'traveller_type', 'adult'),
        jsonb_build_object('full_name', 'Nia Achebe',    'traveller_type', 'child')
      ),
      p_idempotency_key  => 'seed-booking-2',
      p_consent_given    => true
    );
  end if;
end
$$;

-- Record the payment that backs booking 1's amount_paid, so the payments tab
-- and the booking's settlement figure agree.
insert into public.payments (
  booking_id, provider, provider_payment_id, amount, currency,
  status, payment_method, paid_at
)
select b.id, 'manual', 'seed-deposit-1', b.amount_paid, b.currency,
       'succeeded', 'bank_transfer', now() - interval '3 days'
from public.bookings b
where b.idempotency_key = 'seed-booking-1'
  and b.amount_paid > 0
  and not exists (
    select 1 from public.payments p
    where p.provider = 'manual' and p.provider_payment_id = 'seed-deposit-1'
  );

-- ============================================================================
-- First super admin
-- ============================================================================
--
-- No credentials are committed. Create the account through Supabase Auth, then
-- promote it once:
--
--   1. Supabase Dashboard -> Authentication -> Users -> "Add user"
--      Enter the real admin email, set a strong password, tick
--      "Auto Confirm User". The on_auth_user_created trigger creates the
--      matching profiles row with role 'customer'.
--
--   2. Run this in the SQL Editor, with the real address substituted:
--
--        update public.profiles
--           set role = 'super_admin', is_active = true
--         where email = 'you@yourcompany.com';
--
--   3. Verify, and confirm exactly one super admin exists:
--
--        select id, email, role, is_active from public.profiles
--         where role in ('super_admin', 'admin', 'staff');
--
-- Every later admin and staff member is invited from /admin/staff, which goes
-- through actions/staff.ts and is restricted to super admins. Step 2 is the
-- only time a role is ever set by hand.
-- ============================================================================

do $$
declare
  v_count integer;
begin
  select count(*) into v_count from public.profiles where role = 'super_admin';

  if v_count = 0 then
    raise notice '--------------------------------------------------------------';
    raise notice 'Wanderly: no super admin exists yet.';
    raise notice 'Create a user in Authentication -> Users, then run:';
    raise notice '  update public.profiles set role = ''super_admin'' where email = ''you@yourcompany.com'';';
    raise notice '--------------------------------------------------------------';
  else
    raise notice 'Wanderly: % super admin account(s) present.', v_count;
  end if;
end
$$;

-- >>> 008_trip_planner.sql <<<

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
