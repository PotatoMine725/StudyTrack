"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { formFields, recordId } from "@/features/academic/fields";
import { invalidForm, saved, saveFailed, unavailable, type ActionResult } from "@/features/academic/mutation";
import { requireStudent } from "@/lib/auth/student";
import { deadlineInput } from "@/lib/time/academic-time";
import { assignmentFieldNames, assignmentFields } from "./fields";

function refreshAssignmentViews() {
  revalidatePath("/assignments");
  revalidatePath("/dashboard");
  revalidatePath("/calendar");
}

export async function createAssignment(semesterId: string, _previous: ActionResult | null, form: FormData): Promise<ActionResult> {
  const { supabase, user } = await requireStudent("write");
  const course = recordId.safeParse(form.get("course_id"));
  if (!course.success || !recordId.safeParse(semesterId).success) return unavailable;
  const input = assignmentFields.safeParse(formFields(form, assignmentFieldNames));
  if (!input.success) return invalidForm(input.error);

  const parent = await supabase.from("courses").select("id").eq("id", course.data)
    .eq("semester_id", semesterId).eq("owner_id", user.id).maybeSingle();
  if (parent.error) return saveFailed;
  if (!parent.data) return unavailable;
  const { data, error } = await supabase.from("assignments").insert({
    ...input.data, course_id: parent.data.id, owner_id: user.id,
  }).select("id").single();
  if (error?.code === "23503") return unavailable;
  if (error || !data) return saveFailed;

  refreshAssignmentViews();
  redirect(`/assignments/${data.id}`);
}

export async function updateAssignment(id: string, _previous: ActionResult | null, form: FormData): Promise<ActionResult> {
  const { supabase, user } = await requireStudent("write");
  if (!recordId.safeParse(id).success) return unavailable;
  const input = assignmentFields.safeParse(formFields(form, assignmentFieldNames));
  if (!input.success) return invalidForm(input.error);

  const current = await supabase.from("assignments").select("deadline")
    .eq("id", id).eq("owner_id", user.id).maybeSingle();
  if (current.error) return saveFailed;
  if (!current.data) return unavailable;
  const { deadline, ...fields } = input.data;
  // Preserve the stored instant when an existing deadline falls in a repeated local hour.
  const changes = deadlineInput(deadline) === deadlineInput(current.data.deadline) ? fields : input.data;

  const { data, error } = await supabase.from("assignments").update(changes)
    .eq("id", id).eq("owner_id", user.id).select("id").maybeSingle();
  if (error) return saveFailed;
  if (!data) return unavailable;
  refreshAssignmentViews();
  revalidatePath(`/assignments/${id}`);
  return saved;
}

export async function changeAssignmentCompletion(id: string, completed: boolean): Promise<ActionResult> {
  const { supabase, user } = await requireStudent("write");
  if (!recordId.safeParse(id).success || typeof completed !== "boolean") return unavailable;

  let query = supabase.from("assignments").update({ status: completed ? "COMPLETED" : "TODO" })
    .eq("id", id).eq("owner_id", user.id);
  query = completed ? query.neq("status", "COMPLETED") : query.eq("status", "COMPLETED");
  const { data, error } = await query.select("id").maybeSingle();
  if (error) return saveFailed;
  if (!data) return { ok: false, message: "Mục này không còn khả dụng hoặc trạng thái đã đổi. Hãy tải lại trang." };
  refreshAssignmentViews();
  revalidatePath(`/assignments/${id}`);
  return saved;
}

export async function deleteAssignment(id: string): Promise<ActionResult> {
  const { supabase, user } = await requireStudent("write");
  if (!recordId.safeParse(id).success) return unavailable;

  const { data, error } = await supabase.from("assignments").delete()
    .eq("id", id).eq("owner_id", user.id).select("id").maybeSingle();
  if (error) return { ok: false, message: "Không thể xóa bài tập. Vui lòng thử lại." };
  if (!data) return unavailable;
  refreshAssignmentViews();
  revalidatePath(`/assignments/${id}`);
  redirect("/assignments");
}
