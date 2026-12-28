import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Card } from "@/components/ui/card";
import { recordId } from "@/features/academic/fields";
import { AcademicForm, DeleteRecord } from "@/features/academic/forms";
import { activateSemester, deleteSemester, updateSemester } from "@/features/semesters/actions";
import { SemesterFields } from "@/features/semesters/semester-fields";
import { requireStudent } from "@/lib/auth/student";

export const metadata: Metadata = { title: "Chi tiết học kỳ" };

export default async function Semester({ params }: { params: Promise<{ id: string }> }) {
  const { supabase, user } = await requireStudent();
  const { id } = await params;
  if (!recordId.safeParse(id).success) notFound();

  const { data, error } = await supabase.from("semesters").select("name, start_date, end_date, is_active")
    .eq("owner_id", user.id).eq("id", id).maybeSingle();
  if (error) throw new Error("Không thể tải học kỳ.");
  if (!data) notFound();

  return (
    <div className="grid max-w-2xl gap-5">
      <Link className="justify-self-start text-primary underline" href="/semesters">Về danh sách học kỳ</Link>
      <h1 className="break-words text-3xl font-bold tracking-tight">{data.name}</h1>
      {data.is_active ? (
        <p className="text-muted-foreground">Học kỳ hiện hành.{" "}
          <Link className="font-semibold text-primary underline" href="/courses">Xem môn học</Link>
        </p>
      ) : <AcademicForm action={activateSemester.bind(null, id)} label="Chọn làm học kỳ hiện hành" />}
      <Card className="px-4 sm:px-6">
        <h2 className="text-lg font-semibold">Sửa học kỳ</h2>
        <AcademicForm action={updateSemester.bind(null, id)} label="Lưu học kỳ"><SemesterFields semester={data} /></AcademicForm>
        <DeleteRecord action={deleteSemester.bind(null, id)} label="Xóa học kỳ" />
      </Card>
    </div>
  );
}
