import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Card } from "@/components/ui/card";
import { recordId } from "@/features/academic/fields";
import { AcademicForm, DeleteRecord } from "@/features/academic/forms";
import { changeAssignmentCompletion, deleteAssignment, updateAssignment } from "@/features/assignments/actions";
import { AssignmentFields } from "@/features/assignments/assignment-fields";
import { assignmentStatus, statusLabels } from "@/features/assignments/fields";
import { requireStudent } from "@/lib/auth/student";

export const metadata: Metadata = { title: "Chi tiết bài tập" };

export default async function Assignment({ params }: { params: Promise<{ id: string }> }) {
  const { supabase, user } = await requireStudent();
  const { id } = await params;
  if (!recordId.safeParse(id).success) notFound();

  const { data, error } = await supabase.from("assignments")
    .select("title, description, deadline, status, priority, course_id, courses!inner(name)")
    .eq("owner_id", user.id).eq("id", id).maybeSingle();
  if (error) throw new Error("Không thể tải bài tập.");
  if (!data) notFound();
  const status = assignmentStatus.parse(data.status);
  const completed = status === "COMPLETED";

  return (
    <div className="grid max-w-2xl gap-5">
      <Link className="justify-self-start text-primary underline" href="/assignments">Về danh sách bài tập</Link>
      <h1 className="break-words text-3xl font-bold tracking-tight">{data.title}</h1>
      <p className="break-words text-muted-foreground">
        <Link className="text-primary underline" href={`/courses/${data.course_id}`}>{data.courses.name}</Link>
        {" · "}{statusLabels[status]}
      </p>
      <AcademicForm action={changeAssignmentCompletion.bind(null, id, !completed)}
        label={completed ? "Mở lại bài tập" : "Đánh dấu hoàn thành"} />
      <Card className="px-4 sm:px-6">
        <h2 className="text-lg font-semibold">Sửa bài tập</h2>
        <AcademicForm action={updateAssignment.bind(null, id)} label="Lưu bài tập">
          <AssignmentFields key={status} assignment={data} />
        </AcademicForm>
        <DeleteRecord action={deleteAssignment.bind(null, id)} label="Xóa bài tập" />
      </Card>
    </div>
  );
}
