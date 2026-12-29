"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { formFields, recordId } from "@/features/academic/fields";
import { invalidForm, saved, saveFailed, unavailable, type ActionResult } from "@/features/academic/mutation";
import { ensureOwnProfile } from "@/features/profile/profile";
import { requireStudent } from "@/lib/auth/student";
import { semesterFieldNames, semesterFields } from "./fields";

function refreshSemesterViews() {
  for (const path of ["/semesters", "/courses", "/assignments", "/dashboard", "/calendar"]) revalidatePath(path);
}

export async function createSemester(_previous: ActionResult | null, form: FormData): Promise<ActionResult> {
  const session = await requireStudent("write");
  const input = semesterFields.safeParse(formFields(form, semesterFieldNames));
  if (!input.success) return invalidForm(input.error);
  if (!await ensureOwnProfile(session)) return saveFailed;

  const { data, error } = await session.supabase.rpc("create_semester", {
    p_name: input.data.name, p_start_date: input.data.start_date, p_end_date: input.data.end_date,
  });
  if (error || !data) return saveFailed;

  refreshSemesterViews();
  redirect(`/semesters/${data}`);
}

export async function updateSemester(id: string, _previous: ActionResult | null, form: FormData): Promise<ActionResult> {
  const { supabase, user } = await requireStudent("write");
  if (!recordId.safeParse(id).success) return unavailable;
  const input = semesterFields.safeParse(formFields(form, semesterFieldNames));
  if (!input.success) return invalidForm(input.error);

  const { data, error } = await supabase.from("semesters").update(input.data)
    .eq("id", id).eq("owner_id", user.id).select("id").maybeSingle();
  if (error) return saveFailed;
  if (!data) return unavailable;
  refreshSemesterViews();
  revalidatePath(`/semesters/${id}`);
  return saved;
}

export async function activateSemester(id: string): Promise<ActionResult> {
  const { supabase } = await requireStudent("write");
  if (!recordId.safeParse(id).success) return unavailable;

  const { data, error } = await supabase.rpc("activate_semester", { p_semester_id: id });
  if (error?.code === "P0002") return unavailable;
  if (error || !data) return saveFailed;
  refreshSemesterViews();
  revalidatePath(`/semesters/${id}`);
  return { ok: true, message: "Đã chọn học kỳ hiện hành." };
}

export async function deleteSemester(id: string): Promise<ActionResult> {
  const { supabase, user } = await requireStudent("write");
  if (!recordId.safeParse(id).success) return unavailable;

  const { data, error } = await supabase.from("semesters").delete()
    .eq("id", id).eq("owner_id", user.id).select("id").maybeSingle();
  if (error?.code === "23503") {
    return { ok: false, message: "Học kỳ còn môn học. Hãy xóa các môn học trước." };
  }
  if (error) return { ok: false, message: "Không thể xóa học kỳ. Vui lòng thử lại." };
  if (!data) return unavailable;
  refreshSemesterViews();
  revalidatePath(`/semesters/${id}`);
  redirect("/semesters");
}
