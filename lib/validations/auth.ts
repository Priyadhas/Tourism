import { z } from "zod";

import { email, fullName, optionalPhone } from "./common";

/**
 * Password rules.
 *
 * Length does more for password strength than character-class rules, so the
 * floor is 10 rather than 8-with-a-symbol. Supabase enforces its own minimum
 * too; this is the stricter of the two.
 */
export const password = z
  .string()
  .min(10, "Use at least 10 characters.")
  .max(72, "Passwords are limited to 72 characters.")
  .refine((value) => value.trim().length > 0, "Enter a password.");

export const signInSchema = z.object({
  email,
  password: z.string().min(1, "Enter your password."),
  /** Controls session length; the server decides what it actually means. */
  rememberMe: z.coerce.boolean().default(false),
  /** Where to land after a successful sign-in. Validated as a relative path. */
  next: z
    .string()
    .max(300)
    .optional()
    .transform((value) =>
      // Only same-origin relative paths. `//evil.com` and `https://evil.com`
      // are both rejected, so `next` can never become an open redirect.
      value && /^\/(?!\/)/.test(value) ? value : undefined,
    ),
});

export const forgotPasswordSchema = z.object({
  email,
});

export const resetPasswordSchema = z
  .object({
    password,
    confirmPassword: z.string(),
  })
  .refine((values) => values.password === values.confirmPassword, {
    message: "Those passwords do not match.",
    path: ["confirmPassword"],
  });

export const signUpSchema = z
  .object({
    fullName,
    email,
    phone: optionalPhone,
    password,
    confirmPassword: z.string(),
    acceptTerms: z.literal(true, {
      error: "Please accept the booking conditions to create an account.",
    }),
  })
  .refine((values) => values.password === values.confirmPassword, {
    message: "Those passwords do not match.",
    path: ["confirmPassword"],
  });

/** Inviting a colleague into the admin area. */
export const inviteStaffSchema = z.object({
  email,
  fullName,
  // 'customer' is excluded: this form is for staff-side accounts.
  role: z.enum(["admin", "staff", "super_admin"], {
    error: "Choose a role.",
  }),
});

export const updateRoleSchema = z.object({
  userId: z.uuid(),
  role: z.enum(["super_admin", "admin", "staff", "customer"]),
});

export type SignInInput = z.infer<typeof signInSchema>;
export type SignUpInput = z.infer<typeof signUpSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
export type InviteStaffInput = z.infer<typeof inviteStaffSchema>;
export type UpdateRoleInput = z.infer<typeof updateRoleSchema>;
