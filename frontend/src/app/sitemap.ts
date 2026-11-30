import type { MetadataRoute } from "next";
import { createClient } from "@supabase/supabase-js";
import { SITE_URL } from "@/lib/site";

export const revalidate = 86400;

const STATIC_PATHS = ["", "/explore", "/how-it-works", "/about", "/faq", "/glossary", "/privacy", "/terms"];

async function materialSlugs(): Promise<{ slug: string; updated?: string }[]> {
  try {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.REACT_APP_SUPABASE_URL || "";
    const key =
      process.env.SUPABASE_SERVICE_ROLE_KEY ||
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
      process.env.REACT_APP_SUPABASE_ANON_KEY ||
      "";
    if (!url || !key) return [];
    const supabase = createClient(url, key);
    const { data, error } = await supabase
      .from("materials")
      .select("slug, updated_at")
      .eq("review_status", "published")
      .not("consumer_facing_summary", "is", null)
      .not("slug", "is", null)
      .limit(5000);
    if (error || !data) return [];
    return data.map((m: any) => ({ slug: String(m.slug), updated: m.updated_at ?? undefined }));
  } catch {
    return [];
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const pages: MetadataRoute.Sitemap = STATIC_PATHS.map((p) => ({
    url: `${SITE_URL}${p}`,
    lastModified: now,
    changeFrequency: p === "" || p === "/explore" ? "daily" : "monthly",
    priority: p === "" ? 1 : 0.7,
  }));
  const materials = (await materialSlugs()).map((m) => ({
    url: `${SITE_URL}/materials/${encodeURIComponent(m.slug)}`,
    lastModified: m.updated ? new Date(m.updated) : now,
    changeFrequency: "weekly" as const,
    priority: 0.6,
  }));
  return [...pages, ...materials];
}
