// Public base URL. Set NEXT_PUBLIC_SITE_URL in Vercel when BioLens moves to its own domain.
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://biolens-75dv.vercel.app").replace(/\/$/, "");
