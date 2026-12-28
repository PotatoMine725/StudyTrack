import "server-only";

import { redirect } from "next/navigation";
import { cache } from "react";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function requireStudent(cookieAccess: "read" | "write" = "read") {
  const result = cookieAccess === "read" ? readStudentForRender() : readStudent("write");
  const session = await result.catch(() => null);
  if (!session) redirect("/login");
  return session;
}

const readStudentForRender = cache(() => readStudent("read"));

async function readStudent(cookieAccess: "read" | "write") {
  const supabase = await createSupabaseServerClient(cookieAccess);
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user || user.is_anonymous) return null;
  return { supabase, user };
}
