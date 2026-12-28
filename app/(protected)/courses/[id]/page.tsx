import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Card } from "@/components/ui/card";
import { recordId } from "@/features/academic/fields";
import { AcademicForm, DeleteRecord } from "@/features/academic/forms";
import { deleteCourse, updateCourse } from "@/features/courses/actions";
import { CourseFields } from "@/features/courses/course-fields";
import { requireStudent } from "@/lib/auth/student";

export const metadata: Metadata = { title: "Chi tiết môn học" };

export default async function Course({ params }: { params: Promise<{ id: string }> }) {
  const { supabase, user } = await requireStudent();
  const { id } = await params;
  if (!recordId.safeParse(id).success) notFound();

  const { data, error } = await supabase.from("courses")
    .select("name, course_code, credits, instructor, description, semester_id, semesters!inner(name, is_active)")
    .eq("owner_id", user.id).eq("id", id).maybeSingle();
  if (error) throw new Error("Không thể tải môn học.");
  if (!data) notFound();

  return (
    <div className="grid max-w-2xl gap-5">
      <Link className="justify-self-start text-primary underline" href="/courses">Về danh sách môn học</Link>
      <h1 className="break-words text-3xl font-bold tracking-tight">{data.name}</h1>
      <p className="break-words text-muted-foreground">Học kỳ:{" "}
        <Link className="text-primary underline" href={`/semesters/${data.semester_id}`}>{data.semesters.name}</Link>
        {data.semesters.is_active && <> · <Link className="text-primary underline" href={`/assignments?course=${id}`}>Xem bài tập</Link></>}
      </p>
      <Card className="px-4 sm:px-6">
        <h2 className="text-lg font-semibold">Sửa môn học</h2>
        <AcademicForm action={updateCourse.bind(null, id)} label="Lưu môn học"><CourseFields course={data} /></AcademicForm>
        <DeleteRecord action={deleteCourse.bind(null, id)} label="Xóa môn học" />
      </Card>
    </div>
  );
}
