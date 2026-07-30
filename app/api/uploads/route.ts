import { NextResponse, type NextRequest } from "next/server";

import { uploadImage } from "@/actions/storage";
import { authoriseStaff } from "@/lib/auth/session";

/**
 * Authenticated upload endpoint.
 *
 * Exists for clients that cannot call a Server Action directly. It authorises
 * before touching the body, so an unauthenticated request is rejected without
 * the server first buffering a 5MB file.
 */
export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const auth = await authoriseStaff();

  if (!auth.ok) {
    return NextResponse.json(
      { success: false, error: auth.error },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    );
  }

  const contentType = request.headers.get("content-type") ?? "";

  if (!contentType.includes("multipart/form-data")) {
    return NextResponse.json(
      { success: false, error: "Send the file as multipart/form-data." },
      { status: 400 },
    );
  }

  let formData: FormData;

  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { success: false, error: "That upload could not be read." },
      { status: 400 },
    );
  }

  // uploadImage re-validates size, MIME type, extension and the target path;
  // the bucket and the storage policy check the same things again.
  const result = await uploadImage(formData);

  return NextResponse.json(result, {
    status: result.success ? 201 : 400,
    headers: { "Cache-Control": "no-store" },
  });
}

export async function GET() {
  return NextResponse.json(
    { success: false, error: "Method not allowed." },
    { status: 405, headers: { Allow: "POST" } },
  );
}
