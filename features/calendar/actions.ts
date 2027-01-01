"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { formFields, recordId } from "@/features/academic/fields";
import { invalidForm, saved, saveFailed, unavailable, type ActionResult } from "@/features/academic/mutation";
import { requireStudent } from "@/lib/auth/student";
import { scheduleFieldNames, scheduleFields } from "./fields";

export async function createSchedule(semesterId: string, _previous: ActionResult | null, form: FormData): Promise<ActionResult> {
  const { supabase, user } = await requireStudent("write");
  const course = recordId.safeParse(form.get("course_id"));
  if (!course.success || !recordId.safeParse(semesterId).success) return unavailable;
  const input = scheduleFields.safeParse(formFields(form, scheduleFieldNames));
  if (!input.success) return invalidForm(input.error);

  const parent = await supabase.from("courses").select("id").eq("id", course.data)
    .eq("owner_id", user.id).eq("semester_id", semesterId).maybeSingle();
  if (parent.error) return saveFailed;
  if (!parent.data) return unavailable;

  const { data, error } = await supabase.from("class_schedules").insert({
    ...input.data, owner_id: user.id, course_id: parent.data.id,
  }).select("id").single();
  if (error?.code === "23503") return unavailable;
  if (error || !data) return saveFailed;
  revalidatePath("/calendar");
  revalidatePath("/dashboard");
  redirect(`/calendar/${data.id}`);
}

export async function updateSchedule(id: string, _previous: ActionResult | null, form: FormData): Promise<ActionResult> {
  const { supabase, user } = await requireStudent("write");
  if (!recordId.safeParse(id).success) return unavailable;
  const input = scheduleFields.safeParse(formFields(form, scheduleFieldNames));
  if (!input.success) return invalidForm(input.error);

  const { data, error } = await supabase.from("class_schedules").update(input.data)
    .eq("owner_id", user.id).eq("id", id).select("id").maybeSingle();
  if (error) return saveFailed;
  if (!data) return unavailable;
  revalidatePath("/calendar");
  revalidatePath("/dashboard");
  revalidatePath(`/calendar/${id}`);
  return saved;
}

export async function deleteSchedule(id: string): Promise<ActionResult> {
  const { supabase, user } = await requireStudent("write");
  if (!recordId.safeParse(id).success) return unavailable;
  const { data, error } = await supabase.from("class_schedules").delete()
    .eq("owner_id", user.id).eq("id", id).select("id").maybeSingle();
  if (error) return { ok: false, message: "Không thể xóa ca học. Vui lòng thử lại." };
  if (!data) return unavailable;
  revalidatePath("/calendar");
  revalidatePath("/dashboard");
  revalidatePath(`/calendar/${id}`);
  redirect("/calendar");
}
