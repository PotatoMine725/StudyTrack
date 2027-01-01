import { CourseTile } from "@/components/visuals";
import type { Metadata } from "next";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { AcademicForm } from "@/features/academic/forms";
import { ListPagination, pageNumber, pageSize, SemesterPrompt } from "@/features/academic/list";
import { createCourse } from "@/features/courses/actions";
import { CourseFields } from "@/features/courses/course-fields";
import { activeSemester } from "@/features/semesters/queries";
import { requireStudent } from "@/lib/auth/student";

export const metadata: Metadata = { title: "Môn học" };

export default async function Courses({ searchParams }: { searchParams: Promise<{ page?: string | string[] }> }) {
  const session = await requireStudent();
  const { data: semester, error: semesterError } = await activeSemester(session);
  if (semesterError) throw new Error("Không thể tải học kỳ hiện hành.");
  const heading = <h1 className="text-3xl font-bold tracking-tight">Môn học</h1>;
  if (!semester) return <div className="grid gap-4">{heading}<SemesterPrompt /></div>;

  const page = pageNumber((await searchParams).page);
  const start = (page - 1) * pageSize;
  const { data, error } = await session.supabase.from("courses").select("id, name, course_code, credits, instructor")
    .eq("owner_id", session.user.id).eq("semester_id", semester.id).order("name").order("id")
    .range(start, start + pageSize);
  if (error) throw new Error("Không thể tải danh sách môn học.");

  return (
    <div className="grid gap-6">
      <div>
        {heading}
        <p className="mt-2 text-muted-foreground">Học kỳ hiện hành: {semester.name}</p>
      </div>
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.8fr)]">
        <section className="grid gap-4" aria-label="Danh sách môn học">
          {data.length === 0 && (
            <p className="text-muted-foreground">{page === 1 ? "Học kỳ này chưa có môn học." : "Trang này không có môn học."}</p>
          )}
          {data.length > 0 && (
            <ul className="records grid gap-3">
              {data.slice(0, pageSize).map((course) => (
                <li key={course.id}>
                  <CourseTile name={course.name} />
                  <Link className="block font-semibold text-primary underline-offset-4 hover:underline"
                    href={`/courses/${course.id}`}>{course.name}</Link>
                  <div className="mt-1 flex flex-wrap gap-x-3 text-sm text-muted-foreground">
                    {course.course_code && <span className="min-w-0">{course.course_code}</span>}
                    {course.credits !== null && <span>{course.credits} tín chỉ</span>}
                    {course.instructor && <span className="min-w-0">{course.instructor}</span>}
                  </div>
                </li>
              ))}
            </ul>
          )}
          <ListPagination page={page} more={data.length > pageSize} href={(next) => `/courses?page=${next}`} />
        </section>
        <Card className="min-w-0 px-4 sm:px-6">
          <h2 className="text-lg font-semibold">Thêm môn học</h2>
          <AcademicForm action={createCourse.bind(null, semester.id)} label="Tạo môn học"><CourseFields /></AcademicForm>
        </Card>
      </div>
    </div>
  );
}
