"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { authCookieName } from "@/lib/supabase/auth-cookies";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const credentialsSchema = z.object({
  email: z.string().trim().max(254).pipe(z.email()),
  password: z.string().min(1).max(256),
});

export async function signIn(_previous: string | null, form: FormData): Promise<string | null> {
  const credentials = credentialsSchema.safeParse({ email: form.get("email"), password: form.get("password") });
  if (!credentials.success) return "Nhập email hợp lệ và mật khẩu.";

  try {
    const supabase = await createSupabaseServerClient("write");
    const { error } = await supabase.auth.signInWithPassword(credentials.data);
    if (error) return "Không thể đăng nhập. Kiểm tra email và mật khẩu rồi thử lại.";
  } catch {
    return "Dịch vụ đăng nhập hiện chưa sẵn sàng. Vui lòng thử lại sau.";
  }
  redirect("/dashboard");
}

export async function signOut() {
  try {
    const supabase = await createSupabaseServerClient("write");
    const { data: { user }, error } = await supabase.auth.getUser();
    if (!error && user) await supabase.auth.signOut({ scope: "local" });
  } catch {
    // The browser can still sign out while the Auth provider is unavailable.
  }
  const cookieStore = await cookies();
  for (const { name } of cookieStore.getAll()) {
    if (name === authCookieName || name.startsWith(`${authCookieName}.`)) cookieStore.delete(name);
  }
  redirect("/login");
}
