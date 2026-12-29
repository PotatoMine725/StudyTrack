import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Card } from "@/components/ui/card";
import { recordId } from "@/features/academic/fields";
import { AcademicForm, DeleteRecord } from "@/features/academic/forms";
import { deleteSchedule, updateSchedule } from "@/features/calendar/actions";
import { ScheduleFields } from "@/features/calendar/schedule-fields";
import { requireStudent } from "@/lib/auth/student";

export const metadata: Metadata = { title: "Chi tiết ca học" };

export default async function Schedule({ params }: { params: Promise<{ id: string }> }) {
  const { supabase, user } = await requireStudent();
  const { id } = await params;
  if (!recordId.safeParse(id).success) notFound();

  const { data, error } = await supabase.from("class_schedules")
    .select("day_of_week, start_time, end_time, location, course_id, courses!inner(name)")
    .eq("owner_id", user.id).eq("id", id).maybeSingle();
  if (error) throw new Error("Không thể tải ca học.");
  if (!data) notFound();

  return (
    <div className="grid max-w-2xl gap-5">
      <Link className="justify-self-start text-primary underline" href="/calendar">Về lịch tuần</Link>
      <h1 className="text-3xl font-bold tracking-tight">Sửa ca học</h1>
      <p className="break-words text-muted-foreground">
        <Link className="text-primary underline" href={`/courses/${data.course_id}`}>{data.courses.name}</Link>
        {" · "}Lặp hằng tuần theo giờ Việt Nam
      </p>
      <Card className="px-4 sm:px-6">
        <AcademicForm action={updateSchedule.bind(null, id)} label="Lưu ca học">
          <ScheduleFields slot={data} />
        </AcademicForm>
        <DeleteRecord action={deleteSchedule.bind(null, id)} label="Xóa ca học" />
      </Card>
    </div>
  );
}
