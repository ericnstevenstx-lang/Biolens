import { NextRequest, NextResponse } from "next/server";

const BACKEND_URL = process.env.BACKEND_URL || "https://biolens-kappa.vercel.app";

// Ingestion can take a while (15 queries x 2 pages of up to 50 products).
export const maxDuration = 300;

// Trimmed so a stray space or newline pasted into the Vercel env var doesn't break auth.
const cronSecret = () => (process.env.CRON_SECRET ?? "").trim();

function isAuthorized(request: NextRequest): boolean {
  const secret = cronSecret();
  const header = (request.headers.get("authorization") ?? "").trim();
  return !!secret && header === `Bearer ${secret}`;
}

function authHeaders(): Record<string, string> {
  const secret = cronSecret();
  return secret ? { authorization: `Bearer ${secret}` } : {};
}

// Logs which auth check passed or failed. Never logs the secret itself.
function logAuth(request: NextRequest, method: string) {
  const header = request.headers.get("authorization");
  console.log(
    `[ingester] ${method} secret_set=${!!cronSecret()} header_present=${!!header} authorized=${isAuthorized(request)} user_agent=${request.headers.get("user-agent") ?? ""}`
  );
}

// Manual run with custom queries/source. Requires the cron secret.
export async function POST(request: NextRequest) {
  logAuth(request, "POST");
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
  logAuth(request, "GET");
  const cron = isAuthorized(request);
  try {
    const res = await fetch(`${BACKEND_URL}/api/product-ingester`, {
      headers: cron ? authHeaders() : {},
      cache: "no-store",
    });
    const data = await res.json();
    if (cron) {
      // mode "status" here means the backend rejected our secret (values differ between projects).
      console.log(
        `[ingester] backend http=${res.status} mode=${data?.mode ?? "run"} run_id=${data?.run_id ?? ""} inserted=${data?.total_inserted ?? ""} failed=${data?.total_failed ?? ""}`
      );
    }
    return NextResponse.json(cron ? { triggered: true, ...data } : data, { status: res.status });
  } catch {
    return NextResponse.json({ success: false, error: "Backend connection failed" }, { status: 502 });
  }
}
