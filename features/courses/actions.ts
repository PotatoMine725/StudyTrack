"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { formFields, recordId } from "@/features/academic/fields";
import { invalidForm, saved, saveFailed, unavailable, type ActionResult } from "@/features/academic/mutation";
import { requireStudent } from "@/lib/auth/student";
import { courseFieldNames, courseFields } from "./fields";

function refreshCourseViews() {
  revalidatePath("/assignments");
  revalidatePath("/dashboard");
  revalidatePath("/calendar");
  revalidatePath("/calendar/[id]", "page");
}

export async function createCourse(semesterId: string, _previous: ActionResult | null, form: FormData): Promise<ActionResult> {
  const { supabase, user } = await requireStudent("write");
  if (!recordId.safeParse(semesterId).success) return unavailable;
  const input = courseFields.safeParse(formFields(form, courseFieldNames));
  if (!input.success) return invalidForm(input.error);

  const parent = await supabase.from("semesters").select("id")
    .eq("id", semesterId).eq("owner_id", user.id).maybeSingle();
  if (parent.error) return saveFailed;
  if (!parent.data) return unavailable;
  const { data, error } = await supabase.from("courses").insert({
    ...input.data, semester_id: parent.data.id, owner_id: user.id,
  }).select("id").single();
  if (error?.code === "23503") return unavailable;
  if (error || !data) return saveFailed;

  revalidatePath("/courses");
  refreshCourseViews();
  redirect(`/courses/${data.id}`);
}

export async function updateCourse(id: string, _previous: ActionResult | null, form: FormData): Promise<ActionResult> {
  const { supabase, user } = await requireStudent("write");
  if (!recordId.safeParse(id).success) return unavailable;
  const input = courseFields.safeParse(formFields(form, courseFieldNames));
  if (!input.success) return invalidForm(input.error);

  const { data, error } = await supabase.from("courses").update(input.data)
    .eq("id", id).eq("owner_id", user.id).select("id").maybeSingle();
  if (error) return saveFailed;
  if (!data) return unavailable;
  revalidatePath("/courses");
  refreshCourseViews();
  revalidatePath("/assignments/[id]", "page");
  revalidatePath(`/courses/${id}`);
  return saved;
}

export async function deleteCourse(id: string): Promise<ActionResult> {
  const { supabase, user } = await requireStudent("write");
  if (!recordId.safeParse(id).success) return unavailable;

  const { data, error } = await supabase.from("courses").delete()
    .eq("id", id).eq("owner_id", user.id).select("id").maybeSingle();
  if (error?.code === "23503") {
    return { ok: false, message: "Môn học còn bài tập hoặc lịch học. Hãy xóa các mục liên quan trước." };
  }
  if (error) return { ok: false, message: "Không thể xóa môn học. Vui lòng thử lại." };
  if (!data) return unavailable;
  revalidatePath("/courses");
  refreshCourseViews();
  revalidatePath(`/courses/${id}`);
  redirect("/courses");
}
