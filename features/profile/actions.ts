"use server";

import { revalidatePath } from "next/cache";
import { requireStudent } from "@/lib/auth/student";
import { displayNameSchema } from "./name";

type NameResult = { message: string; ok: boolean };

export async function saveDisplayName(_previous: NameResult | null, form: FormData): Promise<NameResult> {
  const { supabase, user } = await requireStudent("write");
  const name = displayNameSchema.safeParse(form.get("full_name"));
  if (!name.success) return { message: "Nhập tên hiển thị từ 1 đến 100 ký tự.", ok: false };

  const { data, error } = await supabase.from("profiles").update({ full_name: name.data }).eq("id", user.id)
    .select("id").maybeSingle();
  if (error || !data) return { message: "Không thể lưu tên hiển thị. Vui lòng thử lại.", ok: false };

  revalidatePath("/settings");
  revalidatePath("/dashboard");
  return { message: "Đã lưu tên hiển thị.", ok: true };
}
