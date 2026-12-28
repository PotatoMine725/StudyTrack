import "server-only";

import { requireStudent } from "@/lib/auth/student";
import { initialDisplayName } from "./name";

export async function loadOwnProfile() {
  return ensureOwnProfile(await requireStudent());
}

export async function ensureOwnProfile({ supabase, user }: Awaited<ReturnType<typeof requireStudent>>) {
  const readProfile = () => supabase.from("profiles").select("full_name").eq("id", user.id);

  const existing = await readProfile().maybeSingle();
  if (existing.error || existing.data) return existing.data;

  const created = await supabase.from("profiles").upsert({
    id: user.id,
    full_name: initialDisplayName(user.user_metadata.full_name),
  }, { onConflict: "id", ignoreDuplicates: true }).select("full_name").maybeSingle();
  if (created.error || created.data) return created.data;

  // A concurrent request inserted the profile. Bypass memoization of the earlier empty GET.
  const concurrent = await readProfile().abortSignal(new AbortController().signal).maybeSingle();
  return concurrent.data;
}
