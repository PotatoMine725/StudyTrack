import { z } from "zod";

const configSchema = z.object({
  url: z.url({ protocol: /^https?$/ }),
  publishableKey: z.string().regex(/^sb_publishable_[A-Za-z0-9_-]+$/),
});

export function parseSupabaseConfig(url: string | undefined, publishableKey: string | undefined) {
  const config = configSchema.safeParse({ url, publishableKey });

  if (!config.success) {
    throw new Error("Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY to valid public Supabase values.");
  }

  return config.data;
}

export function getSupabaseConfig() {
  return parseSupabaseConfig(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
}
