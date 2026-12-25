import "server-only";

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { parseSupabaseConfig } from "./config";

// Use in Route Handlers and Server Actions where Next.js permits cookie writes.
export async function createSupabaseServerClient() {
  const { url, publishableKey } = parseSupabaseConfig(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  );
  const cookieStore = await cookies();

  return createServerClient(url, publishableKey, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (cookiesToSet) => {
        for (const { name, value, options } of cookiesToSet) {
          cookieStore.set(name, value, options);
        }
      },
    },
  });
}
