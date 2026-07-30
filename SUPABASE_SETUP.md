# Wanderly — Supabase backend setup

Everything needed to take this from a fresh clone to a working booking system.
Follow the sections in order; each one assumes the previous is done.

---

## 1. Required Supabase dashboard configuration

Project: **Tourism** (`qfxgbubyfiwdkbiqryii`), Southeast Asia (Singapore).

### Authentication → Sign In / Providers

| Setting | Value | Why |
| --- | --- | --- |
| Email provider | Enabled | The only provider this build uses |
| Confirm email | **On** | Stops someone signing up as an address they do not control |
| Secure email change | **On** | Requires confirmation at both the old and new address |
| Minimum password length | **10** | Matches the Zod rule in `lib/validations/auth.ts` |
| Prevent leaked passwords | **On** | Free HaveIBeenPwned check |

### Authentication → URL Configuration

| Field | Local | Production |
| --- | --- | --- |
| Site URL | `http://localhost:3000` | `https://your-domain.com` |
| Redirect URLs | `http://localhost:3000/auth/callback` | `https://your-domain.com/auth/callback` |

Both are required — `/auth/callback` handles email confirmation, invitations
and password recovery. A missing redirect URL is the usual cause of "invalid
redirect" on a reset link.

### Authentication → Rate Limits

Leave the defaults. The application adds its own limit on anonymous enquiry
submission (5 per hour per IP+email) in `check_submission_rate_limit`.

---

## 2. Environment variables

Copy `.env.example` to `.env.local` and fill it in.

```env
NEXT_PUBLIC_SUPABASE_URL=https://qfxgbubyfiwdkbiqryii.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
SUPABASE_SERVICE_ROLE_KEY=sb_secret_...
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

The first two are already filled in for you in `.env.local`. **The service-role
key is not** — get it from **Project Settings → API Keys → secret key** and
paste it in.

### What each key is for

| Key | Reaches the browser? | Used by |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Yes, by design | Every normal query. Subject to RLS. |
| `SUPABASE_SERVICE_ROLE_KEY` | **Never** | Staff invitations, the payment webhook, the seed script |

The service-role key **bypasses RLS entirely**. It is used in exactly three
places, each of which authorises the caller first:

- `actions/staff.ts` — creating an auth user for an invitation
- `app/api/payments/webhook/route.ts` — provider callbacks, which have no session
- `lib/notifications/index.ts` — writing to the notification outbox

`lib/supabase/admin.ts` starts with `import "server-only"`, so importing it from
a Client Component is a build error rather than a leak.

### Legacy key naming

Older projects show `anon` and `service_role` instead:

| Old | New | Set as |
| --- | --- | --- |
| `anon` / `public` | `sb_publishable_...` | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` |
| `service_role` | `sb_secret_...` | `SUPABASE_SERVICE_ROLE_KEY` |

They are drop-in equivalents — both pairs authenticate as the same Postgres
roles (`anon` and `service_role`). `lib/env.ts` also falls back to
`NEXT_PUBLIC_SUPABASE_ANON_KEY` if that is what you already have set, so an
existing project keeps working without renaming anything.

One caveat: legacy keys are JWTs and are decodable. If a `service_role` JWT has
ever been pasted into client-side code, **rotate it** rather than just moving it.

---

## 3. Running the migrations

**This is the step that fixes "Could not find the table 'public.destinations'".**

### Option A — SQL Editor (no tooling needed)

Open **SQL Editor** in the dashboard and run each file's contents in order:

```
supabase/migrations/001_extensions_and_enums.sql
supabase/migrations/002_tables.sql
supabase/migrations/003_functions_and_triggers.sql
supabase/migrations/004_indexes.sql
supabase/migrations/005_rls_policies.sql
supabase/migrations/006_storage_policies.sql
supabase/migrations/007_seed_development.sql
supabase/migrations/008_trip_planner.sql
```

Order matters — 003 defines the functions that 005's policies call, and 005
enables RLS on tables 002 created. Every file is idempotent, so re-running one
is safe.

### Option B — Supabase CLI

```bash
npx supabase login
npx supabase link --project-ref qfxgbubyfiwdkbiqryii
npx supabase db push
```

### Verify

```sql
-- 18 tables, all with RLS on
select tablename, rowsecurity
from pg_tables
where schemaname = 'public'
order by tablename;

-- ~60 policies
select tablename, count(*) as policies
from pg_policies
where schemaname = 'public'
group by tablename
order by tablename;
```

Any table showing `rowsecurity = false` is a bug — stop and re-run 005.

---

## 4. First super admin

No password is committed anywhere. Create the account through Auth, then
promote it once by hand. This is the only time a role is ever set manually.

1. **Authentication → Users → Add user**
   - Enter your real email and a strong password
   - Tick **Auto Confirm User**
   - The `on_auth_user_created` trigger creates the matching `profiles` row
     with role `customer` — it never reads a role from metadata, so signup
     cannot mint an admin.

2. **SQL Editor** — promote it:

   ```sql
   update public.profiles
      set role = 'super_admin', is_active = true
    where email = 'you@yourcompany.com';
   ```

3. Confirm:

   ```sql
   select email, role, is_active from public.profiles
    where role in ('super_admin', 'admin', 'staff');
   ```

4. Sign in at `/admin/login`.

Every later admin and staff member is invited from **/admin/staff**, which is
super-admin only and sends a set-password link — no password ever passes
through this codebase.

---

## 5. Storage buckets

Migration `006` creates all four buckets and their policies. Nothing to click.

| Bucket | Public | Limit | Who can write |
| --- | --- | --- | --- |
| `package-images` | Yes | 5 MB | Staff and above |
| `destination-images` | Yes | 5 MB | Staff and above |
| `profile-images` | Yes | 2 MB | The owner, or an admin |
| `booking-documents` | **No** | 10 MB | The booking's customer, or staff |

`booking-documents` is served only through signed URLs with a five-minute
expiry, minted on demand in `actions/storage.ts`.

Verify in **Storage** that four buckets exist and that `booking-documents`
shows as private.

### Serving uploaded images

`next.config.ts` currently allows `images.unsplash.com` only. Once you upload
your own images, add your Supabase storage host:

```ts
remotePatterns: [
  { protocol: "https", hostname: "images.unsplash.com", pathname: "/**" },
  {
    protocol: "https",
    hostname: "qfxgbubyfiwdkbiqryii.supabase.co",
    pathname: "/storage/v1/object/public/**",
  },
],
```

---

## 6. Local development

```bash
npm install
npm run dev          # http://localhost:3000
npm run seed         # load the full catalogue (needs the service-role key)
npm run typecheck
npm run lint
npm run build
```

`npm run seed` reads `data/destinations.ts` and `data/tours.ts` and upserts all
8 destinations, 8 packages, their itineraries and future departures. It is
idempotent — re-run it after editing the source data.

Migration `007` already seeds the categories, settings, two destinations, four
packages and sample enquiries/bookings from SQL alone. Run the migrations
first, then the seed script for the full catalogue.

---

## 7. Regenerating TypeScript types

After any schema change:

```bash
npm run db:types
```

which runs:

```bash
npx supabase gen types typescript \
  --project-id qfxgbubyfiwdkbiqryii --schema public > types/database.types.ts
```

Two things the generator does that matter: `Database` is emitted as a `type`,
not an `interface`, and every row shape is a type alias. Only object-literal
type aliases get an implicit index signature, and supabase-js needs one —
declaring either as an `interface` silently degrades every query to `never`.

---

## 8. Deploying to Vercel

**Settings → Environment Variables**, for Production, Preview and Development:

| Name | Value | Notes |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | your project URL | |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | `sb_publishable_...` | |
| `SUPABASE_SERVICE_ROLE_KEY` | `sb_secret_...` | **No `NEXT_PUBLIC_` prefix** |
| `NEXT_PUBLIC_SITE_URL` | `https://your-domain.com` | Must match the deployed origin |

Then update **Authentication → URL Configuration** in Supabase to add the
production Site URL and `https://your-domain.com/auth/callback`.

### After the first deploy

```bash
# The service-role key must not be in any client bundle. This must print nothing.
grep -r "sb_secret_\|service_role" .next/static/ && echo "LEAK" || echo "clean"
```

---

## 9. Production security checklist

Work through this before taking real bookings.

### Keys and secrets

- [ ] `SUPABASE_SERVICE_ROLE_KEY` has no `NEXT_PUBLIC_` prefix anywhere
- [ ] `grep -r "sb_secret_" .next/static/` returns nothing
- [ ] `.env.local` is gitignored and was never committed
- [ ] Any key that has ever been in client code has been rotated

### Row Level Security

- [ ] Every table in `public` reports `rowsecurity = true`
- [ ] No policy uses a bare `using (true)` on a protected table
- [ ] `audit_logs` has a SELECT policy and **no** INSERT/UPDATE/DELETE policy
- [ ] `submission_rate_limits`, `reference_counters` and `notification_outbox`
      have RLS enabled and zero policies

### Access control, tested as each role

- [ ] Signed out: cannot reach `/admin`, redirected to `/admin/login`
- [ ] Customer: `/admin` redirects to `/unauthorized`
- [ ] Customer: cannot read another customer's booking
      (`select * from bookings` returns only their own)
- [ ] Customer: `update profiles set role = 'admin'` fails with 42501
- [ ] Customer: `update bookings set total_amount = 1` fails
- [ ] Staff: cannot see money columns in the UI, cannot permanently delete
- [ ] Admin: cannot change roles, cannot delete permanently
- [ ] Super admin: is the only role that sees `/admin/staff` and `/admin/settings`

### Booking integrity

- [ ] Two concurrent bookings for the last place — one succeeds, one is told
      how many remain (the `FOR UPDATE` lock in `create_booking`)
- [ ] A failed booking leaves `booked_slots` unchanged
- [ ] Cancelling releases capacity exactly once (`slots_released`)
- [ ] Re-submitting with the same `idempotencyKey` returns the original booking
- [ ] A price sent in the request body is ignored — the total comes from
      `quote_booking_price`
- [ ] Invalid transitions are refused: completed → pending, cancelled →
      confirmed, refunded → paid without a new successful payment

### Data protection

- [ ] Passport numbers and medical notes never appear in a list, an export or
      an audit entry
- [ ] Viewing them is recorded as `booking.documents_viewed`
- [ ] CSV exports are admin-only and are audited as `data.exported`
- [ ] `/admin` and `/my-bookings` send `Cache-Control: no-store, private`
- [ ] Password reset gives the same response for a known and unknown address
- [ ] The customer erasure flow anonymises rather than deletes when payments
      exist, and keeps the financial totals

### Storage

- [ ] `booking-documents` is private
- [ ] A signed URL expires after five minutes
- [ ] A customer cannot list another booking's folder
- [ ] Uploading a `.php` renamed to `.jpg` is rejected (MIME/extension mismatch)
- [ ] A path containing `..` is rejected

### Forms

- [ ] The honeypot rejects a submission that fills the hidden field
- [ ] A sixth enquiry within an hour from the same sender is rate-limited
- [ ] Oversized input is rejected by both Zod and the CHECK constraints
- [ ] Consent is required — an unchecked box fails validation

### Operational

- [ ] Point-in-time recovery enabled (Database → Backups)
- [ ] At least two super admins exist, so nobody is locked out
- [ ] A real email provider is wired into `lib/notifications/` before launch —
      until then transactional email is queued but not sent
- [ ] `PAYMENT_WEBHOOK_SECRET` and a real `verifySignature` before taking
      online payments; the route returns 501 until both exist

---

## 10. How the security model fits together

Three independent layers. Any one failing still leaves the data protected.

1. **`proxy.ts`** — refreshes the session and redirects unauthorised visitors
   away from `/admin`. Convenience, not a boundary: it can be bypassed by any
   request that does not match its matcher.

2. **Server Actions and page guards** — `requireRole()` / `authorise()` re-read
   the session and the profile server-side on every privileged operation. The
   role always comes from `public.profiles`, never from JWT metadata.

3. **Row Level Security** — the database decides what any query can return,
   whatever the application allowed. Public writes go through SECURITY DEFINER
   functions (`submit_enquiry`, `create_booking`) rather than INSERT policies,
   so a visitor can only create a row in the exact shape those functions permit.

Column-level rules that RLS cannot express live in triggers:
`guard_profile_privileged_columns`, `guard_staff_booking_columns`,
`guard_customer_booking_columns` and `guard_booking_transitions`.

### If a legitimate operation is blocked by RLS

Find the policy and fix it. Do not disable RLS, and do not reach for the
service-role client to route around it — that turns a policy bug into a
permanent hole. `select * from pg_policies where tablename = '...'` is the
place to start.
