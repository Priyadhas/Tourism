/**
 * Supabase database types.
 *
 * Regenerate after any schema change:
 *
 *   npx supabase login
 *   npx supabase gen types typescript \
 *     --project-id qfxgbubyfiwdkbiqryii \
 *     --schema public > types/database.types.ts
 *
 * Or against a local stack:
 *
 *   npx supabase gen types typescript --local --schema public > types/database.types.ts
 *
 * This file is kept in the shape the generator produces, so a regeneration is a
 * clean overwrite rather than a merge.
 */

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type AppRole = "super_admin" | "admin" | "staff" | "customer";
export type AvailabilityStatus = "available" | "limited" | "sold_out" | "closed";
export type EnquiryStatus =
  | "new"
  | "contacted"
  | "qualified"
  | "proposal_sent"
  | "converted"
  | "closed"
  | "spam";
export type BookingStatus =
  | "pending"
  | "under_review"
  | "confirmed"
  | "completed"
  | "cancelled"
  | "rejected"
  | "refunded";
export type PaymentStatus =
  | "unpaid"
  | "partially_paid"
  | "paid"
  | "refund_pending"
  | "partially_refunded"
  | "refunded"
  | "failed";
export type PaymentTransactionStatus =
  | "pending"
  | "processing"
  | "succeeded"
  | "failed"
  | "cancelled"
  | "refunded"
  | "partially_refunded";
export type TravellerType = "adult" | "child" | "infant";

type ProfileRow = {
  id: string;
  full_name: string | null;
  email: string | null;
  phone: string | null;
  country: string | null;
  avatar_url: string | null;
  role: AppRole;
  is_active: boolean;
  deactivated_reason: string | null;
  anonymised_at: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
};

type DestinationRow = {
  id: string;
  name: string;
  slug: string;
  country: string;
  city: string | null;
  short_description: string | null;
  description: string | null;
  hero_image_url: string | null;
  gallery_images: Json;
  best_time_to_visit: string | null;
  currency: string | null;
  language: string | null;
  timezone: string | null;
  average_temperature: string | null;
  recommended_duration: string | null;
  latitude: number | null;
  longitude: number | null;
  is_featured: boolean;
  is_active: boolean;
  seo_title: string | null;
  seo_description: string | null;
  tagline: string | null;
  region: string | null;
  continent: string | null;
  categories: string[];
  hero_image_alt: string | null;
  card_image_url: string | null;
  card_image_alt: string | null;
  best_time_detail: string | null;
  price_from: number | null;
  rating: number | null;
  review_count: number;
  grid_emphasis: string;
  related_slugs: string[];
  weather: Json;
  attractions: Json;
  things_to_do: Json;
  stays: Json;
  food: Json;
  travel_tips: Json;
  faqs: Json;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
};

type PackageCategoryRow = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  icon: string | null;
  is_active: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
};

type TourPackageRow = {
  id: string;
  destination_id: string | null;
  category_id: string | null;
  title: string;
  slug: string;
  short_description: string | null;
  description: string | null;
  duration_days: number;
  duration_nights: number;
  base_price: number;
  sale_price: number | null;
  currency: string;
  minimum_people: number;
  maximum_people: number | null;
  difficulty: string | null;
  cover_image_url: string | null;
  gallery_images: Json;
  included_items: Json;
  excluded_items: Json;
  highlights: Json;
  terms_and_conditions: string | null;
  cancellation_policy: string | null;
  is_featured: boolean;
  is_active: boolean;
  available_from: string | null;
  available_until: string | null;
  location: string | null;
  cover_image_alt: string | null;
  themes: string[];
  benefits: Json;
  accommodation: Json;
  guide: Json | null;
  reviews: Json;
  faqs: Json;
  rating: number | null;
  review_count: number;
  seo_title: string | null;
  seo_description: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
};

type PackageItineraryRow = {
  id: string;
  package_id: string;
  day_number: number;
  title: string;
  description: string | null;
  accommodation: string | null;
  meals: string[];
  activities: string[];
  created_at: string;
  updated_at: string;
};

type PackageAvailabilityRow = {
  id: string;
  package_id: string;
  start_date: string;
  end_date: string;
  available_slots: number;
  booked_slots: number;
  price_override: number | null;
  status: AvailabilityStatus;
  created_at: string;
  updated_at: string;
};

type EnquiryRow = {
  id: string;
  enquiry_number: string;
  package_id: string | null;
  destination_id: string | null;
  customer_id: string | null;
  full_name: string;
  email: string;
  phone: string | null;
  country: string | null;
  travel_start_date: string | null;
  travel_end_date: string | null;
  number_of_adults: number;
  number_of_children: number;
  estimated_budget: number | null;
  currency: string;
  message: string;
  preferred_contact_method: string | null;
  source: string | null;
  status: EnquiryStatus;
  assigned_to: string | null;
  internal_notes: string | null;
  last_contacted_at: string | null;
  consent_given: boolean;
  consent_given_at: string | null;
  submitted_ip: string | null;
  submitted_user_agent: string | null;
  converted_booking_id: string | null;
  anonymised_at: string | null;
  // Added by migration 008 — see lib/validations/trip-planner.ts for the shape.
  trip_brief: Json | null;
  departure_city: string | null;
  trip_type: string | null;
  budget_basis: string | null;
  number_of_infants: number;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
};

type BookingRow = {
  id: string;
  booking_number: string;
  customer_id: string | null;
  package_id: string;
  availability_id: string | null;
  enquiry_id: string | null;
  lead_traveller_name: string;
  lead_traveller_email: string;
  lead_traveller_phone: string | null;
  lead_traveller_country: string | null;
  travel_start_date: string;
  travel_end_date: string | null;
  number_of_adults: number;
  number_of_children: number;
  number_of_infants: number;
  subtotal: number;
  discount_amount: number;
  tax_amount: number;
  total_amount: number;
  amount_paid: number;
  currency: string;
  booking_status: BookingStatus;
  payment_status: PaymentStatus;
  special_requests: string | null;
  admin_notes: string | null;
  cancellation_reason: string | null;
  cancelled_at: string | null;
  cancelled_by: string | null;
  confirmed_at: string | null;
  completed_at: string | null;
  idempotency_key: string | null;
  slots_released: boolean;
  consent_given: boolean;
  terms_accepted_at: string | null;
  anonymised_at: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
};

type BookingTravellerRow = {
  id: string;
  booking_id: string;
  traveller_type: TravellerType;
  full_name: string;
  date_of_birth: string | null;
  gender: string | null;
  nationality: string | null;
  passport_number: string | null;
  passport_expiry_date: string | null;
  dietary_requirements: string | null;
  medical_notes: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
};

type PaymentRow = {
  id: string;
  booking_id: string;
  provider: string | null;
  provider_payment_id: string | null;
  amount: number;
  currency: string;
  status: PaymentTransactionStatus;
  payment_method: string | null;
  paid_at: string | null;
  failure_reason: string | null;
  metadata: Json;
  recorded_by: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
};

type SavedTripRow = {
  id: string;
  customer_id: string;
  package_id: string;
  created_at: string;
};

type SavedDestinationRow = {
  id: string;
  customer_id: string;
  destination_id: string;
  created_at: string;
};

type AdminNoteRow = {
  id: string;
  entity_type: string;
  entity_id: string;
  note: string;
  is_private: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
};

type AuditLogRow = {
  id: string;
  actor_id: string | null;
  actor_email: string | null;
  actor_role: AppRole | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  old_values: Json | null;
  new_values: Json | null;
  ip_address: string | null;
  user_agent: string | null;
  created_at: string;
};

type WebsiteSettingRow = {
  id: string;
  setting_key: string;
  setting_value: Json;
  is_public: boolean;
  description: string | null;
  updated_by: string | null;
  created_at: string;
  updated_at: string;
};

type NotificationOutboxRow = {
  id: string;
  event: string;
  recipient_email: string;
  payload: Json;
  idempotency_key: string;
  status: string;
  attempts: number;
  last_error: string | null;
  sent_at: string | null;
  created_at: string;
  updated_at: string;
};

/**
 * Insert/Update helpers. Columns with a database default are optional on
 * insert; primary keys and generated reference numbers always are.
 */
type Insertable<T, Optional extends keyof T> = Omit<T, Optional> &
  Partial<Pick<T, Optional>>;
type Updatable<T> = Partial<T>;

type Timestamps = "id" | "created_at" | "updated_at";

/**
 * Declared as a `type`, not an `interface`.
 *
 * supabase-js constrains the schema with `Record<string, GenericTable>`, and
 * only type aliases of object literals get an implicit index signature — an
 * interface silently fails the constraint and every query degrades to `never`.
 * The code generator emits a `type` for the same reason.
 */
export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: ProfileRow;
        Insert: Insertable<
          ProfileRow,
          | "created_at"
          | "updated_at"
          | "role"
          | "is_active"
          | "full_name"
          | "email"
          | "phone"
          | "country"
          | "avatar_url"
          | "deactivated_reason"
          | "anonymised_at"
          | "deleted_at"
        >;
        Update: Updatable<ProfileRow>;
        Relationships: [];
      };
      destinations: {
        Row: DestinationRow;
        Insert: Insertable<
          DestinationRow,
          Timestamps | Exclude<keyof DestinationRow, "name" | "slug" | "country">
        >;
        Update: Updatable<DestinationRow>;
        Relationships: [
          {
            foreignKeyName: "destinations_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      package_categories: {
        Row: PackageCategoryRow;
        Insert: Insertable<
          PackageCategoryRow,
          Timestamps | Exclude<keyof PackageCategoryRow, "name" | "slug">
        >;
        Update: Updatable<PackageCategoryRow>;
        Relationships: [];
      };
      tour_packages: {
        Row: TourPackageRow;
        Insert: Insertable<
          TourPackageRow,
          | Timestamps
          | Exclude<
              keyof TourPackageRow,
              "title" | "slug" | "duration_days" | "base_price"
            >
        >;
        Update: Updatable<TourPackageRow>;
        Relationships: [
          {
            foreignKeyName: "tour_packages_destination_id_fkey";
            columns: ["destination_id"];
            isOneToOne: false;
            referencedRelation: "destinations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "tour_packages_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "package_categories";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "tour_packages_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      package_itinerary: {
        Row: PackageItineraryRow;
        Insert: Insertable<
          PackageItineraryRow,
          | Timestamps
          | Exclude<
              keyof PackageItineraryRow,
              "package_id" | "day_number" | "title"
            >
        >;
        Update: Updatable<PackageItineraryRow>;
        Relationships: [
          {
            foreignKeyName: "package_itinerary_package_id_fkey";
            columns: ["package_id"];
            isOneToOne: false;
            referencedRelation: "tour_packages";
            referencedColumns: ["id"];
          },
        ];
      };
      package_availability: {
        Row: PackageAvailabilityRow;
        Insert: Insertable<
          PackageAvailabilityRow,
          | Timestamps
          | "booked_slots"
          | "price_override"
          | "status"
        >;
        Update: Updatable<PackageAvailabilityRow>;
        Relationships: [
          {
            foreignKeyName: "package_availability_package_id_fkey";
            columns: ["package_id"];
            isOneToOne: false;
            referencedRelation: "tour_packages";
            referencedColumns: ["id"];
          },
        ];
      };
      enquiries: {
        Row: EnquiryRow;
        Insert: Insertable<
          EnquiryRow,
          | Timestamps
          | "enquiry_number"
          | Exclude<
              keyof EnquiryRow,
              "full_name" | "email" | "message" | "enquiry_number"
            >
        >;
        Update: Updatable<EnquiryRow>;
        Relationships: [
          {
            foreignKeyName: "enquiries_package_id_fkey";
            columns: ["package_id"];
            isOneToOne: false;
            referencedRelation: "tour_packages";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "enquiries_destination_id_fkey";
            columns: ["destination_id"];
            isOneToOne: false;
            referencedRelation: "destinations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "enquiries_customer_id_fkey";
            columns: ["customer_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "enquiries_assigned_to_fkey";
            columns: ["assigned_to"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "enquiries_converted_booking_fk";
            columns: ["converted_booking_id"];
            isOneToOne: false;
            referencedRelation: "bookings";
            referencedColumns: ["id"];
          },
        ];
      };
      bookings: {
        Row: BookingRow;
        Insert: Insertable<
          BookingRow,
          | Timestamps
          | "booking_number"
          | Exclude<
              keyof BookingRow,
              | "package_id"
              | "lead_traveller_name"
              | "lead_traveller_email"
              | "travel_start_date"
              | "subtotal"
              | "total_amount"
              | "booking_number"
            >
        >;
        Update: Updatable<BookingRow>;
        Relationships: [
          {
            foreignKeyName: "bookings_package_id_fkey";
            columns: ["package_id"];
            isOneToOne: false;
            referencedRelation: "tour_packages";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "bookings_customer_id_fkey";
            columns: ["customer_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "bookings_availability_id_fkey";
            columns: ["availability_id"];
            isOneToOne: false;
            referencedRelation: "package_availability";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "bookings_enquiry_id_fkey";
            columns: ["enquiry_id"];
            isOneToOne: false;
            referencedRelation: "enquiries";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "bookings_cancelled_by_fkey";
            columns: ["cancelled_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      booking_travellers: {
        Row: BookingTravellerRow;
        Insert: Insertable<
          BookingTravellerRow,
          | Timestamps
          | Exclude<keyof BookingTravellerRow, "booking_id" | "full_name">
        >;
        Update: Updatable<BookingTravellerRow>;
        Relationships: [
          {
            foreignKeyName: "booking_travellers_booking_id_fkey";
            columns: ["booking_id"];
            isOneToOne: false;
            referencedRelation: "bookings";
            referencedColumns: ["id"];
          },
        ];
      };
      payments: {
        Row: PaymentRow;
        Insert: Insertable<
          PaymentRow,
          | Timestamps
          | Exclude<keyof PaymentRow, "booking_id" | "amount" | "currency">
        >;
        Update: Updatable<PaymentRow>;
        Relationships: [
          {
            foreignKeyName: "payments_booking_id_fkey";
            columns: ["booking_id"];
            isOneToOne: false;
            referencedRelation: "bookings";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "payments_recorded_by_fkey";
            columns: ["recorded_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      saved_trips: {
        Row: SavedTripRow;
        Insert: Insertable<SavedTripRow, "id" | "created_at">;
        Update: Updatable<SavedTripRow>;
        Relationships: [
          {
            foreignKeyName: "saved_trips_customer_id_fkey";
            columns: ["customer_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "saved_trips_package_id_fkey";
            columns: ["package_id"];
            isOneToOne: false;
            referencedRelation: "tour_packages";
            referencedColumns: ["id"];
          },
        ];
      };
      saved_destinations: {
        Row: SavedDestinationRow;
        Insert: Insertable<SavedDestinationRow, "id" | "created_at">;
        Update: Updatable<SavedDestinationRow>;
        Relationships: [
          {
            foreignKeyName: "saved_destinations_customer_id_fkey";
            columns: ["customer_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "saved_destinations_destination_id_fkey";
            columns: ["destination_id"];
            isOneToOne: false;
            referencedRelation: "destinations";
            referencedColumns: ["id"];
          },
        ];
      };
      admin_notes: {
        Row: AdminNoteRow;
        Insert: Insertable<
          AdminNoteRow,
          Timestamps | "is_private" | "created_by" | "deleted_at"
        >;
        Update: Updatable<AdminNoteRow>;
        Relationships: [
          {
            foreignKeyName: "admin_notes_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      /**
       * Append-only. The Update type exists because supabase-js requires one,
       * but no RLS policy grants UPDATE or DELETE to any role — see
       * migration 005.
       */
      audit_logs: {
        Row: AuditLogRow;
        Insert: Insertable<
          AuditLogRow,
          | "id"
          | "created_at"
          | Exclude<keyof AuditLogRow, "action" | "entity_type">
        >;
        Update: Updatable<AuditLogRow>;
        Relationships: [
          {
            foreignKeyName: "audit_logs_actor_id_fkey";
            columns: ["actor_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      website_settings: {
        Row: WebsiteSettingRow;
        Insert: Insertable<
          WebsiteSettingRow,
          | Timestamps
          | Exclude<keyof WebsiteSettingRow, "setting_key" | "setting_value">
        >;
        Update: Updatable<WebsiteSettingRow>;
        Relationships: [
          {
            foreignKeyName: "website_settings_updated_by_fkey";
            columns: ["updated_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      notification_outbox: {
        Row: NotificationOutboxRow;
        Insert: Insertable<
          NotificationOutboxRow,
          | Timestamps
          | Exclude<
              keyof NotificationOutboxRow,
              "event" | "recipient_email" | "idempotency_key"
            >
        >;
        Update: Updatable<NotificationOutboxRow>;
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      current_user_role: {
        Args: Record<string, never>;
        Returns: AppRole | null;
      };
      is_staff: { Args: Record<string, never>; Returns: boolean };
      is_admin: { Args: Record<string, never>; Returns: boolean };
      is_super_admin: { Args: Record<string, never>; Returns: boolean };
      owns_booking: { Args: { target_booking_id: string }; Returns: boolean };
      submit_enquiry: {
        Args: {
          p_full_name: string;
          p_email: string;
          p_message: string;
          p_phone?: string | null;
          p_country?: string | null;
          p_package_id?: string | null;
          p_destination_id?: string | null;
          p_travel_start?: string | null;
          p_travel_end?: string | null;
          p_adults?: number;
          p_children?: number;
          p_budget?: number | null;
          p_currency?: string;
          p_contact_method?: string;
          p_source?: string;
          p_consent?: boolean;
          p_rate_key?: string | null;
          p_ip?: string | null;
          p_user_agent?: string | null;
        };
        Returns: { enquiry_number: string }[];
      };
      submit_trip_plan: {
        Args: {
          p_full_name: string;
          p_email: string;
          p_message: string;
          p_brief: Json;
          p_phone?: string | null;
          p_country?: string | null;
          p_package_id?: string | null;
          p_destination_id?: string | null;
          p_travel_start?: string | null;
          p_travel_end?: string | null;
          p_adults?: number;
          p_children?: number;
          p_infants?: number;
          p_budget?: number | null;
          p_budget_basis?: string | null;
          p_currency?: string;
          p_departure_city?: string | null;
          p_trip_type?: string | null;
          p_contact_method?: string;
          p_consent?: boolean;
          p_rate_key?: string | null;
          p_ip?: string | null;
          p_user_agent?: string | null;
        };
        Returns: { enquiry_number: string }[];
      };
      quote_booking_price: {
        Args: {
          p_package_id: string;
          p_availability_id: string | null;
          p_adults: number;
          p_children: number;
          p_infants?: number;
        };
        Returns: {
          currency: string;
          unit_price: number;
          subtotal: number;
          discount_amount: number;
          tax_amount: number;
          total_amount: number;
        }[];
      };
      create_booking: {
        Args: {
          p_package_id: string;
          p_availability_id: string | null;
          p_lead_name: string;
          p_lead_email: string;
          p_lead_phone: string | null;
          p_lead_country: string | null;
          p_travel_start: string | null;
          p_travel_end: string | null;
          p_adults: number;
          p_children: number;
          p_infants: number;
          p_special_requests: string | null;
          p_customer_id?: string | null;
          p_enquiry_id?: string | null;
          p_travellers?: Json;
          p_idempotency_key?: string | null;
          p_consent_given?: boolean;
        };
        Returns: BookingRow;
      };
      cancel_booking: {
        Args: {
          p_booking_id: string;
          p_reason: string;
          p_actor_id?: string | null;
          p_status?: BookingStatus;
        };
        Returns: BookingRow;
      };
      restore_cancelled_booking: {
        Args: { p_booking_id: string };
        Returns: BookingRow;
      };
      booking_traveller_details: {
        Args: { p_booking_id: string };
        Returns: BookingTravellerRow[];
      };
      package_delete_blocker: {
        Args: { p_package_id: string };
        Returns: string | null;
      };
      booking_delete_blocker: {
        Args: { p_booking_id: string };
        Returns: string | null;
      };
      destination_delete_blocker: {
        Args: { p_destination_id: string };
        Returns: string | null;
      };
      anonymise_customer: {
        Args: { p_customer_id: string };
        Returns: Json;
      };
      dashboard_summary: {
        Args: { p_from?: string | null; p_to?: string | null };
        Returns: Json;
      };
      dashboard_series: { Args: { p_months?: number }; Returns: Json };
      dashboard_breakdowns: {
        Args: {
          p_from?: string | null;
          p_to?: string | null;
          p_limit?: number;
        };
        Returns: Json;
      };
      customer_summaries: {
        Args: {
          p_search?: string | null;
          p_include_archived?: boolean;
          p_limit?: number;
          p_offset?: number;
        };
        Returns: {
          id: string;
          full_name: string | null;
          email: string | null;
          phone: string | null;
          country: string | null;
          is_active: boolean;
          deleted_at: string | null;
          created_at: string;
          booking_count: number;
          total_value: number;
          last_booking_at: string | null;
          total_count: number;
        }[];
      };
      toggle_saved_package: {
        Args: { p_package_id: string };
        Returns: boolean;
      };
      toggle_saved_destination: {
        Args: { p_destination_id: string };
        Returns: boolean;
      };
      log_audit_event: {
        Args: {
          p_action: string;
          p_entity_type: string;
          p_entity_id?: string | null;
          p_old_values?: Json | null;
          p_new_values?: Json | null;
          p_ip_address?: string | null;
          p_user_agent?: string | null;
          p_actor_id?: string | null;
        };
        Returns: string;
      };
    };
    Enums: {
      app_role: AppRole;
      availability_status: AvailabilityStatus;
      enquiry_status: EnquiryStatus;
      booking_status: BookingStatus;
      payment_status: PaymentStatus;
      payment_transaction_status: PaymentTransactionStatus;
      traveller_type: TravellerType;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
}

/** Row helper: `Tables<"bookings">` */
export type Tables<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Row"];

export type TablesInsert<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Insert"];

export type TablesUpdate<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Update"];
