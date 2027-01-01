import { CourseTile } from "@/components/visuals";
import type { Metadata } from "next";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { AcademicForm } from "@/features/academic/forms";
import { ListPagination, pageNumber, pageSize, SemesterPrompt } from "@/features/academic/list";
import { createAssignment } from "@/features/assignments/actions";
import { AssignmentFields } from "@/features/assignments/assignment-fields";
import { assignmentPriority, assignmentStatus, priorityLabels, statusLabels } from "@/features/assignments/fields";
import { courseOptions } from "@/features/courses/queries";
import { activeSemester } from "@/features/semesters/queries";
import { requireStudent } from "@/lib/auth/student";
import { deadlineInput } from "@/lib/time/academic-time";

export const metadata: Metadata = { title: "Bài tập" };

type Filters = { course?: string | string[]; status?: string | string[]; page?: string | string[] };

export default async function Assignments({ searchParams }: { searchParams: Promise<Filters> }) {
  const session = await requireStudent();
  const { data: semester, error: semesterError } = await activeSemester(session);
  if (semesterError) throw new Error("Không thể tải học kỳ hiện hành.");
  const heading = <h1 className="text-3xl font-bold tracking-tight">Bài tập</h1>;
  if (!semester) return <div className="grid gap-4">{heading}<SemesterPrompt /></div>;

  const [courses, filters] = await Promise.all([courseOptions(session, semester.id), searchParams]);
  if (!courses) throw new Error("Không thể tải các môn học của học kỳ.");
  const page = pageNumber(filters.page);
  const selectedCourse = courses.find(({ id }) => id === filters.course);
  const status = assignmentStatus.safeParse(filters.status);
  const start = (page - 1) * pageSize;
  let query = session.supabase.from("assignments")
    .select("id, title, deadline, priority, status, courses!inner(name)")
    .eq("owner_id", session.user.id).eq("courses.semester_id", semester.id);
  if (selectedCourse) query = query.eq("course_id", selectedCourse.id);
  if (status.success) query = query.eq("status", status.data);
  const { data, error } = await query.order("deadline", { ascending: true, nullsFirst: false }).order("id")
    .range(start, start + pageSize);
  if (error) throw new Error("Không thể tải danh sách bài tập.");

  function pageHref(next: number) {
    const search = new URLSearchParams({ page: String(next) });
    if (selectedCourse) search.set("course", selectedCourse.id);
    if (status.success) search.set("status", status.data);
    return `/assignments?${search}`;
  }

  return (
    <div className="grid gap-6">
      <div>
        {heading}
        <p className="mt-2 text-muted-foreground">Học kỳ hiện hành: {semester.name}</p>
      </div>
      {courses.length === 0 ? (
        <p className="text-muted-foreground">Học kỳ này chưa có môn học.{" "}
          <Link className="font-semibold text-primary underline" href="/courses">Thêm môn học</Link> để tạo bài tập.
        </p>
      ) : (
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.8fr)]">
          <section className="grid min-w-0 gap-4" aria-label="Danh sách bài tập">
            <form action="/assignments" className="panel grid items-end gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]">
              <label className="grid min-w-0 gap-1.5 font-medium">
                Lọc môn học
                <select className="form-input" name="course" defaultValue={selectedCourse?.id ?? ""}>
                  <option value="">Tất cả môn</option>
                  {courses.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
                </select>
              </label>
              <label className="grid min-w-0 gap-1.5 font-medium">
                Lọc trạng thái
                <select className="form-input" name="status" defaultValue={status.data ?? ""}>
                  <option value="">Tất cả trạng thái</option>
                  {Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </select>
              </label>
              <button className="form-button justify-self-start" type="submit">Lọc</button>
            </form>
            {data.length === 0 && (
              <p className="text-muted-foreground">
                {selectedCourse || status.success ? "Không có bài tập khớp bộ lọc." :
                  page === 1 ? "Học kỳ này chưa có bài tập." : "Trang này không có bài tập."}
              </p>
            )}
            {data.length > 0 && (
              <ul className="records grid gap-3">
                {data.slice(0, pageSize).map((assignment) => (
                  <li key={assignment.id}>
                    <CourseTile name={assignment.courses.name} />
                    <Link className="block font-semibold text-primary underline-offset-4 hover:underline"
                      href={`/assignments/${assignment.id}`}>{assignment.title}</Link>
                    <p className="my-1 text-sm text-muted-foreground">
                      {assignment.courses.name} · <span className={assignment.status === "COMPLETED" ? "text-teal-800" : "text-primary"}>{statusLabels[assignmentStatus.parse(assignment.status)]}</span>
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {assignment.deadline ? <>Hạn nộp: {deadlineInput(assignment.deadline).slice(0, 16).replace("T", " ")} (giờ Việt Nam)</> : "Chưa có hạn nộp"}
                      {" · "}Ưu tiên {priorityLabels[assignmentPriority.parse(assignment.priority)].toLowerCase()}
                    </p>
                  </li>
                ))}
              </ul>
            )}
            <ListPagination page={page} more={data.length > pageSize} href={pageHref} />
          </section>
          <Card id="them-bai" tabIndex={-1} className="scroll-mt-6 min-w-0 px-4 sm:px-6">
            <h2 className="text-lg font-semibold">Thêm bài tập</h2>
            <AcademicForm action={createAssignment.bind(null, semester.id)} label="Tạo bài tập">
              <label className="grid min-w-0 gap-1.5 font-medium">
                Môn của bài tập
                <select className="form-input" name="course_id" defaultValue={selectedCourse?.id ?? ""} required>
                  <option value="" disabled>Chọn môn học</option>
                  {courses.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
                </select>
              </label>
              <AssignmentFields />
            </AcademicForm>
          </Card>
        </div>
      )}
    </div>
  );
}
