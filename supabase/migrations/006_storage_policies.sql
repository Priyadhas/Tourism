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
