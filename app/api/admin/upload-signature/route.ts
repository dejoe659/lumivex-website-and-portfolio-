import { NextResponse } from "next/server";
import { requirePermission, AuthorizationError } from "@/lib/auth/session";
import { cloudinaryConfigured, signUpload } from "@/lib/cloudinary/server";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    // Same-origin check on top of the session cookie's SameSite=Lax (CSRF defence in depth).
    const origin = request.headers.get("origin");
    const host = request.headers.get("host");
    if (origin && host && new URL(origin).host !== host) {
      return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
    }
    await requirePermission("media");
    if (!cloudinaryConfigured()) {
      return NextResponse.json({ error: "Cloudinary is not configured. Add the CLOUDINARY_* environment variables." }, { status: 503 });
    }
    return NextResponse.json(signUpload("lumivex"), { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    if (err instanceof AuthorizationError) return NextResponse.json({ error: err.message }, { status: 401 });
    return NextResponse.json({ error: "Could not prepare the upload." }, { status: 500 });
  }
}
