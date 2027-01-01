import { displaySemesterDate } from "@/features/semesters/date-format";
import { Icon } from "@/components/visuals";
import type { Metadata } from "next";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { AcademicForm } from "@/features/academic/forms";
import { ListPagination, pageNumber, pageSize } from "@/features/academic/list";
import { createSemester } from "@/features/semesters/actions";
import { activeSemester } from "@/features/semesters/queries";
import { SemesterFields } from "@/features/semesters/semester-fields";
import { requireStudent } from "@/lib/auth/student";

export const metadata: Metadata = { title: "Học kỳ" };

export default async function Semesters({ searchParams }: { searchParams: Promise<{ page?: string | string[] }> }) {
  const session = await requireStudent();
  const page = pageNumber((await searchParams).page);
  const start = (page - 1) * pageSize;
  const [semesters, active] = await Promise.all([
    session.supabase.from("semesters").select("id, name, start_date, end_date, is_active")
      .eq("owner_id", session.user.id).order("start_date", { ascending: false }).order("id")
      .range(start, start + pageSize),
    activeSemester(session),
  ]);
  if (semesters.error || active.error) throw new Error("Không thể tải danh sách học kỳ.");

  return (
    <div className="grid gap-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Học kỳ</h1>
        {active.data && <p className="mt-2 text-muted-foreground">Học kỳ hiện hành: {active.data.name}</p>}
        {!active.data && semesters.data.length > 0 &&
          <p className="mt-2 text-muted-foreground">Mở một học kỳ để chọn làm học kỳ hiện hành.</p>}
      </div>
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.8fr)]">
        <section className="grid gap-4" aria-label="Danh sách học kỳ">
          {semesters.data.length === 0 && (
            <p className="text-muted-foreground">{page === 1 ? "Chưa có học kỳ. Hãy tạo học kỳ đầu tiên." : "Trang này không có học kỳ."}</p>
          )}
          {semesters.data.length > 0 && (
            <ul className="records grid gap-3">
              {semesters.data.slice(0, pageSize).map((semester) => (
                <li key={semester.id}>
                  <span className="tile"><Icon name="semesters" /></span>
                  <Link className="block font-semibold text-primary underline-offset-4 hover:underline"
                    href={`/semesters/${semester.id}`}>{semester.name}</Link>
                  <p className="mt-1 text-sm text-muted-foreground">{displaySemesterDate(semester.start_date)} – {displaySemesterDate(semester.end_date)}</p>
                  {semester.is_active && <p className="mt-2 inline-flex rounded-full bg-violet-50 px-3 py-1 text-sm font-semibold text-primary">Hiện hành</p>}
                </li>
              ))}
            </ul>
          )}
          <ListPagination page={page} more={semesters.data.length > pageSize} href={(next) => `/semesters?page=${next}`} />
        </section>
        <Card className="min-w-0 px-4 sm:px-6">
          <h2 className="text-lg font-semibold">Thêm học kỳ</h2>
          <AcademicForm action={createSemester} label="Tạo học kỳ"><SemesterFields /></AcademicForm>
        </Card>
      </div>
    </div>
  );
}
