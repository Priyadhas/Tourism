import { z } from "zod";

/**
 * The single shape every Server Action returns.
 *
 * Actions never throw across the network boundary — a thrown error in a Server
 * Action reaches the client as an opaque digest, which is useless for showing
 * the user what went wrong. Returning a discriminated union instead means the
 * caller always has something specific to render.
 */
export type ActionResult<T = undefined> =
  | {
      success: true;
      data?: T;
      message?: string;
    }
  | {
      success: false;
      error: string;
      fieldErrors?: Record<string, string[]>;
    };

export function ok<T>(data?: T, message?: string): ActionResult<T> {
  return { success: true, data, message };
}

export function fail<T = undefined>(
  error: string,
  fieldErrors?: Record<string, string[]>,
): ActionResult<T> {
  return { success: false, error, fieldErrors };
}

/** Turn a Zod failure into per-field messages the form can render inline. */
export function fromZodError<T = undefined>(
  error: z.ZodError,
  message = "Please check the highlighted fields.",
): ActionResult<T> {
  const fieldErrors: Record<string, string[]> = {};

  for (const issue of error.issues) {
    const key = issue.path.join(".") || "_form";
    (fieldErrors[key] ??= []).push(issue.message);
  }

  return { success: false, error: message, fieldErrors };
}

/**
 * Validate input and return either the parsed value or a ready-made failure.
 *
 * Keeps the "validate, then act" shape of every action to two lines.
 */
export function parseInput<S extends z.ZodTypeAny>(
  schema: S,
  input: unknown,
):
  | { ok: true; data: z.infer<S> }
  | { ok: false; result: ActionResult<never> } {
  const parsed = schema.safeParse(input);

  if (!parsed.success) {
    return { ok: false, result: fromZodError(parsed.error) };
  }

  return { ok: true, data: parsed.data };
}
