import { z } from "zod";

import {
  fullName,
  listQuery,
  optionalCountry,
  optionalPhone,
  uuid,
} from "./common";

/**
 * What a customer may change about themselves.
 *
 * Note what is not here: role, is_active, deleted_at, email. Role and status
 * are refused by the `guard_profile_privileged_columns` trigger even if this
 * schema were bypassed; email changes go through Supabase Auth so the change
 * can be verified at the new address.
 */
export const profileSchema = z.object({
  fullName,
  phone: optionalPhone,
  country: optionalCountry,
});

export type ProfileInput = z.infer<typeof profileSchema>;

/** What an admin may change about a customer. Still no role, still no status. */
export const adminProfileSchema = z.object({
  id: uuid,
  fullName,
  phone: optionalPhone,
  country: optionalCountry,
});

export const setAccountStatusSchema = z.object({
  id: uuid,
  isActive: z.coerce.boolean(),
  reason: z.string().max(300).optional(),
});

/**
 * Erasure request.
 *
 * Typing the customer's email is the confirmation step: it is specific to the
 * record being erased, so it cannot be muscle-memoried through the way a
 * generic "DELETE" can.
 */
export const eraseCustomerSchema = z.object({
  id: uuid,
  confirmEmail: z.string().trim().min(1, "Type the customer's email to confirm."),
});

/**
 * Permanent deletion.
 *
 * The literal phrase is checked server-side too — a disabled button is not a
 * confirmation.
 */
export const permanentDeleteSchema = z.object({
  id: uuid,
  confirmation: z.literal("DELETE", {
    error: "Type DELETE exactly to confirm.",
  }),
});

export type PermanentDeleteInput = z.infer<typeof permanentDeleteSchema>;

export const customerListSchema = listQuery.extend({
  status: z.enum(["active", "inactive", "all"]).default("all"),
  sort: z.enum(["created_at", "full_name", "email"]).default("created_at"),
});

/** Website settings. Values are jsonb, so each key gets its own shape. */
export const settingsSchema = z.object({
  key: z
    .string()
    .regex(/^[a-z0-9_]{2,64}$/, "Setting keys use lowercase letters and underscores."),
  value: z.record(z.string(), z.unknown()),
  isPublic: z.coerce.boolean().default(false),
});

export const companyDetailsSchema = z.object({
  name: z.string().min(1).max(120),
  tagline: z.string().max(200).optional(),
  founded: z.string().max(10).optional(),
  registration: z.string().max(80).optional(),
});

export const contactInformationSchema = z.object({
  email: z.email("Enter a valid email address."),
  phone: z.string().max(40).optional(),
  whatsapp: z.string().max(40).optional(),
  address_street: z.string().max(160).optional(),
  address_city: z.string().max(80).optional(),
  address_postcode: z.string().max(20).optional(),
  address_country: z.string().max(80).optional(),
});

export const bookingSettingsSchema = z.object({
  child_price_percent: z.coerce.number().min(0).max(100),
  tax_percent: z.coerce.number().min(0).max(100),
  deposit_percent: z.coerce.number().min(0).max(100),
  cancellation_window_days: z.coerce.number().int().min(0).max(365),
  max_travellers_per_booking: z.coerce.number().int().min(1).max(60),
});

export const socialLinksSchema = z.object({
  instagram: z.union([z.url(), z.literal("")]).optional(),
  facebook: z.union([z.url(), z.literal("")]).optional(),
  youtube: z.union([z.url(), z.literal("")]).optional(),
  linkedin: z.union([z.url(), z.literal("")]).optional(),
});

export const notificationSettingsSchema = z.object({
  from_email: z.email(),
  from_name: z.string().max(80),
  admin_notification_email: z.email(),
  send_enquiry_acknowledgement: z.coerce.boolean(),
  send_booking_confirmation: z.coerce.boolean(),
});

/** Keys the settings page is allowed to write, with their shapes. */
export const SETTINGS_SCHEMAS = {
  company_details: companyDetailsSchema,
  contact_information: contactInformationSchema,
  booking_settings: bookingSettingsSchema,
  notification_settings: notificationSettingsSchema,
  social_links: socialLinksSchema,
} as const;

export type SettingsKey = keyof typeof SETTINGS_SCHEMAS;
