import "server-only";

import type { requireStudent } from "@/lib/auth/student";

export function activeSemester({ supabase, user }: Awaited<ReturnType<typeof requireStudent>>) {
  return supabase.from("semesters").select("id, name, start_date, end_date").eq("owner_id", user.id)
    .eq("is_active", true).maybeSingle();
}
