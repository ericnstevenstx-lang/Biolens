import { NextResponse } from "next/server";
import { getSiteStats } from "@/lib/stats";

// Cached for a day; the counts move slowly.
export const revalidate = 86400;

export async function GET() {
  const stats = await getSiteStats();
  return NextResponse.json(stats);
}
