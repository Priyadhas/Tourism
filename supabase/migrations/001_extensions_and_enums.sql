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
