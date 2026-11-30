import { NextRequest, NextResponse } from "next/server";

const BACKEND_URL = process.env.BACKEND_URL || "https://biolens-kappa.vercel.app";

// Ingestion can take a while (15 queries x 2 pages of up to 50 products).
export const maxDuration = 300;

function isAuthorized(request: NextRequest): boolean {
  const secret = process.env.CRON_SECRET;
  return !!secret && request.headers.get("authorization") === `Bearer ${secret}`;
}

function authHeaders(): Record<string, string> {
  const secret = process.env.CRON_SECRET;
  return secret ? { authorization: `Bearer ${secret}` } : {};
}

// Manual run with custom queries/source. Requires the cron secret.
export async function POST(request: NextRequest) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }
  try {
    const body = await request.json();
    const res = await fetch(`${BACKEND_URL}/api/product-ingester`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...authHeaders() },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    return NextResponse.json(data, { status: res.status });
  } catch {
    return NextResponse.json({ success: false, error: "Backend connection failed" }, { status: 502 });
  }
}

// Vercel Cron calls GET with "Authorization: Bearer $CRON_SECRET".
// The backend picks today's source, queries, and page depth; this route just
// forwards the call. Without the secret, GET returns status only.
export async function GET(request: NextRequest) {
  const cron = isAuthorized(request);
  try {
    const res = await fetch(`${BACKEND_URL}/api/product-ingester`, {
      headers: cron ? authHeaders() : {},
      cache: "no-store",
    });
    const data = await res.json();
    return NextResponse.json(cron ? { triggered: true, ...data } : data, { status: res.status });
  } catch {
    return NextResponse.json({ success: false, error: "Backend connection failed" }, { status: 502 });
  }
}
