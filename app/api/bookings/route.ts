import { NextResponse, type NextRequest } from "next/server";

import { createBooking, quoteBooking } from "@/actions/bookings";

/**
 * Public booking endpoint.
 *
 * Delegates to the same `createBooking` action the form uses, which calls the
 * `create_booking` database function. That means an API caller gets the same
 * server-side pricing and the same capacity lock — a price in the request body
 * is simply not read.
 */
export async function POST(request: NextRequest) {
  let payload: unknown;

  try {
    payload = await request.json();
  } catch {
    return NextResponse.json(
      { success: false, error: "Send a JSON body." },
      { status: 400 },
    );
  }

  const result = await createBooking(payload);

  if (!result.success) {
    // "Only N places remain" is a conflict, not a malformed request — a client
    // retrying with fewer travellers is the sensible response to a 409.
    const status = /places remain|not currently available|already been submitted/i.test(
      result.error,
    )
      ? 409
      : 400;

    return NextResponse.json(result, {
      status,
      headers: { "Cache-Control": "no-store" },
    });
  }

  return NextResponse.json(result, {
    status: 201,
    headers: { "Cache-Control": "no-store" },
  });
}

/**
 * Price quote.
 *
 * PUT rather than GET because the answer depends on a body, and because a
 * quote must never be cached — availability and settings both move.
 */
export async function PUT(request: NextRequest) {
  let payload: unknown;

  try {
    payload = await request.json();
  } catch {
    return NextResponse.json(
      { success: false, error: "Send a JSON body." },
      { status: 400 },
    );
  }

  const result = await quoteBooking(payload);

  return NextResponse.json(result, {
    status: result.success ? 200 : 400,
    headers: { "Cache-Control": "no-store" },
  });
}

export async function GET() {
  return NextResponse.json(
    { success: false, error: "Method not allowed." },
    { status: 405, headers: { Allow: "POST, PUT" } },
  );
}
