import { NextResponse, type NextRequest } from "next/server";

import { submitEnquiry } from "@/actions/enquiries";

/**
 * Public enquiry endpoint.
 *
 * A Route Handler alongside the Server Action so a non-React caller (a landing
 * page, a partner site, a mobile client) has a way in. Both paths funnel into
 * exactly the same `submitEnquiry` action, so validation, the honeypot check,
 * the rate limit and the audit trail are identical — there is no second, weaker
 * door into the table.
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

  const result = await submitEnquiry(payload);

  if (!result.success) {
    // 400 for validation, 429 when the rate limiter turned it away.
    const status = result.error.toLowerCase().includes("too many") ? 429 : 400;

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

/** Reading enquiries over the API is never allowed — that is what RLS says too. */
export async function GET() {
  return NextResponse.json(
    { success: false, error: "Method not allowed." },
    { status: 405, headers: { Allow: "POST" } },
  );
}
