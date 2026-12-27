import "server-only";

import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function requireStudent(cookieAccess: "read" | "write" = "read") {
  const session = await readStudent(cookieAccess).catch(() => null);
  if (!session) redirect("/login");
  return session;
}

async function readStudent(cookieAccess: "read" | "write") {
  const supabase = await createSupabaseServerClient(cookieAccess);
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user || user.is_anonymous) return null;
  return { supabase, user };
}
