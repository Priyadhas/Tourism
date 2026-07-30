"use server";

import { recordAudit } from "@/lib/audit";
import { authoriseStaff } from "@/lib/auth/session";
import { getBookingTravellerDetails } from "@/lib/data/admin";
import { fail, ok, parseInput, type ActionResult } from "@/lib/utils/result";
import { uuid } from "@/lib/validations/common";
import type { Tables } from "@/types/database.types";

/**
 * Fetch the sensitive traveller record for a booking.
 *
 * Separated from the booking detail query on purpose: passport numbers and
 * medical notes are special-category data, so they are read only when someone
 * explicitly asks, through a call that authorises at three levels —
 * `authoriseStaff()` here, `is_staff()` inside
 * `booking_traveller_details()`, and RLS on the underlying table.
 *
 * The access itself is audited, so there is a record of who looked and when.
 */
export async function getTravellerDocuments(
  bookingId: string,
): Promise<ActionResult<Tables<"booking_travellers">[]>> {
  const auth = await authoriseStaff();
  if (!auth.ok) return fail(auth.error);

  const parsed = parseInput(uuid, bookingId);
  if (!parsed.ok) return parsed.result;

  const rows = await getBookingTravellerDetails(parsed.data);

  // Recorded as an access event. `recordAudit` redacts the document values
  // themselves, so the trail notes the access without duplicating the data.
  await recordAudit({
    action: "booking.documents_viewed",
    entity: "booking",
    entityId: parsed.data,
    after: { travellers: rows.length },
  });

  return ok(rows);
}
