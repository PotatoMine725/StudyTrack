import type { Metadata } from "next";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { AcademicForm } from "@/features/academic/forms";
import { SemesterPrompt } from "@/features/academic/list";
import { assignmentStatus, statusLabels } from "@/features/assignments/fields";
import { createSchedule } from "@/features/calendar/actions";
import { formatScheduleTime, weekdays } from "@/features/calendar/fields";
import { schedules, weeklyAssignments } from "@/features/calendar/queries";
import { ScheduleFields } from "@/features/calendar/schedule-fields";
import { calendarWeek, deadlineDay, occursOn } from "@/features/calendar/week";
import { courseOptions } from "@/features/courses/queries";
import { risk } from "@/features/dashboard/rules";
import { activeSemester } from "@/features/semesters/queries";
import { requireStudent } from "@/lib/auth/student";
import { deadlineInput, isAcademicDate } from "@/lib/time/academic-time";

export const metadata: Metadata = { title: "Lịch tuần" };

function localDate(date: string) {
  return date.split("-").reverse().join("/");
}

type Slot = Awaited<ReturnType<typeof schedules>>[number];

function SlotLink({ slot }: { slot: Slot }) {
  return (
    <Link href={`/calendar/${slot.id}`} className="grid gap-1 rounded-xl border-l-4 border-primary bg-violet-50 p-2 text-sm hover:underline">
      <span className="font-semibold tabular-nums text-primary">
        {formatScheduleTime(slot.start_time)}–{formatScheduleTime(slot.end_time)}
      </span>
      <strong>{slot.courses.name}</strong>
      {slot.location && <span>{slot.location}</span>}
    </Link>
  );
}

export default async function Calendar({ searchParams }: { searchParams: Promise<{ week?: string | string[] }> }) {
  const session = await requireStudent();
  const { data: semester, error } = await activeSemester(session);
  if (error) throw new Error("Không thể tải học kỳ hiện hành.");
  const heading = <h1 className="text-3xl font-bold tracking-tight">Lịch tuần</h1>;
  if (!semester) return <div className="grid gap-4">{heading}<SemesterPrompt /></div>;

  const now = Date.now();
  const week = calendarWeek((await searchParams).week, now);
  const [courses, slots, assignments] = await Promise.all([
    courseOptions(session, semester.id), schedules(session, semester.id), weeklyAssignments(session, semester.id, week),
  ]);
  if (!courses) throw new Error("Không thể tải môn học.");

  return (
    <div className="grid gap-6 [overflow-wrap:anywhere]">
      <header>
        {heading}
        <p className="mt-2 text-muted-foreground">{semester.name} · Giờ Việt Nam</p>
      </header>
      <section className="grid gap-3" aria-label="Lịch trong tuần">
        <div className="flex flex-wrap items-center justify-between gap-x-4">
          <h2 className="text-lg font-semibold tabular-nums">
            {localDate(week.days[0])} – {localDate(week.days.at(-1)!)}
          </h2>
          <nav aria-label="Chọn tuần" className="flex flex-wrap items-center gap-4 font-semibold text-primary">
            {isAcademicDate(week.previous) && <Link className="py-3 hover:underline" href={`/calendar?week=${week.previous}`}>Tuần trước</Link>}
            <Link className="rounded-xl border border-border bg-card px-3 py-2.5 hover:underline" href="/calendar">Tuần này</Link>
            {isAcademicDate(week.next) && <Link className="py-3 hover:underline" href={`/calendar?week=${week.next}`}>Tuần sau</Link>}
          </nav>
        </div>
        <div key={week.days[0]} className="week-grid grid gap-px overflow-hidden rounded-2xl border border-border bg-border lg:grid-cols-7">
          {week.days.map((date, index) => {
            const today = date === week.today;
            const classes = slots.filter(slot => occursOn(slot.day_of_week, date, index + 1, semester));
            const due = assignments.filter(task => deadlineDay(task.deadline) === date);
            return (
              <section key={date} aria-label={localDate(date)} className="min-w-0 bg-card lg:min-h-52">
                <h3 className={`px-3 py-2 text-sm font-semibold ${today ? "bg-primary text-white" : "bg-slate-50"}`}>
                  {weekdays[index]} · {localDate(date).slice(0, 5)}
                  {today && <span className="block text-xs">Hôm nay</span>}
                </h3>
                <div className="grid gap-2 p-2">
                  {!classes.length && !due.length && <p className="p-1 text-sm text-muted-foreground">Trống</p>}
                  {classes.map(slot => <SlotLink key={slot.id} slot={slot} />)}
                  {due.map(task => (
                    <Link key={task.id} href={`/assignments/${task.id}`}
                      className="grid gap-1 rounded-xl border-l-4 border-teal-700 bg-teal-50 p-2 text-sm hover:underline">
                      <span className="font-semibold tabular-nums text-teal-900">Hạn {deadlineInput(task.deadline).slice(11, 16)}</span>
                      <strong>{task.title}</strong>
                      <span>{task.courses.name}</span>
                      <span>{statusLabels[assignmentStatus.parse(task.status)]}</span>
                      {risk(task, now) === "Overdue" && <strong className="text-red-800">Quá hạn</strong>}
                    </Link>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      </section>
      {!courses.length ? (
        <p>Học kỳ này chưa có môn học. <Link className="font-semibold text-primary underline" href="/courses">Thêm môn học</Link> để tạo ca học.</p>
      ) : (
        <div className="grid items-start gap-6 lg:grid-cols-2">
          <section aria-label="Ca học định kỳ" className="panel grid gap-3">
            <h2 className="text-xl font-semibold">Ca học định kỳ</h2>
            <p className="text-muted-foreground">Từ {localDate(semester.start_date)} đến {localDate(semester.end_date)}. Chọn ca để sửa hoặc xóa.</p>
            {!slots.length && <p>Chưa có ca học trong học kỳ này.</p>}
            {slots.map(slot => (
              <div key={slot.id} className="grid grid-cols-[5rem_1fr] items-center gap-3">
                <span className="text-sm font-semibold">{weekdays[slot.day_of_week - 1]}</span>
                <SlotLink slot={slot} />
              </div>
            ))}
          </section>
          <Card className="min-w-0 px-4 sm:px-6">
            <h2 className="text-lg font-semibold">Thêm ca học</h2>
            <AcademicForm action={createSchedule.bind(null, semester.id)} label="Tạo ca học">
              <label className="grid min-w-0 gap-1.5 font-medium">
                Môn học của ca
                <select className="form-input" name="course_id" defaultValue="" required>
                  <option value="" disabled>Chọn môn học</option>
                  {courses.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
                </select>
              </label>
              <ScheduleFields />
            </AcademicForm>
          </Card>
        </div>
      )}
    </div>
  );
}
