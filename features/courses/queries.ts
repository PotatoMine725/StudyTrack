import "server-only";

import type { requireStudent } from "@/lib/auth/student";

export async function courseOptions({ supabase, user }: Awaited<ReturnType<typeof requireStudent>>, semesterId: string) {
  const options: { id: string; name: string }[] = [];
  const batch = 200;

  for (let offset = 0; ; offset += batch) {
    const { data, error } = await supabase.from("courses").select("id, name")
      .eq("owner_id", user.id).eq("semester_id", semesterId)
      .order("name").order("id").range(offset, offset + batch - 1);

    if (error) return null;
    options.push(...data);
    if (data.length < batch) return options;
  }
}
