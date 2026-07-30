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
