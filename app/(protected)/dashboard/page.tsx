import type { Metadata } from "next";
import Link from "next/link";
import { CourseTile, Icon } from "@/components/visuals";
import { ListPagination, pageNumber, SemesterPrompt } from "@/features/academic/list";
import { formatScheduleTime } from "@/features/calendar/fields";
import { todayPreview } from "@/features/calendar/queries";
import { calendarWeek } from "@/features/calendar/week";
import { CompleteTask, DeadlineTabs } from "@/features/dashboard/deadline-tabs";
import { dashboardData, listSize } from "@/features/dashboard/queries";
import { risk } from "@/features/dashboard/rules";
import { ensureOwnProfile } from "@/features/profile/profile";
import { activeSemester } from "@/features/semesters/queries";
import { requireStudent } from "@/lib/auth/student";
import { deadlineInput } from "@/lib/time/academic-time";

export const metadata: Metadata = { title: "Tổng quan" };

const riskLabels = {
  Completed: "Đã hoàn thành",
  Unscheduled: "Chưa có hạn nộp",
  Overdue: "Quá hạn",
  Critical: "Rất gấp",
  High: "Gấp",
  Medium: "Trung bình",
  Low: "Thấp",
};

type Task = Awaited<ReturnType<typeof dashboardData>>["upcomingTasks"][number];

function Deadlines({ tasks, now, empty }: { tasks: Task[]; now: number; empty: string }) {
  if (!tasks.length) return <p className="text-sm text-muted-foreground">{empty}</p>;
  return (
    <ul className="divide-y divide-border">
      {tasks.map(task => {
        const level = risk(task, now);
        const urgency = level === "Overdue" || level === "Critical" ? "text-rose-700" :
          level === "High" ? "text-amber-800" : "text-muted-foreground";
        const date = deadlineInput(task.deadline).slice(0, 16);
        return (
          <li key={task.id} className="-ml-2 grid grid-cols-[auto_1fr_auto] items-center gap-2 py-3">
            <CompleteTask id={task.id} title={task.title} />
            <div className="flex min-w-0 items-center gap-3">
              <CourseTile name={task.courses.name} />
              <div className="min-w-0">
                <Link className="font-semibold hover:text-primary" href={`/assignments/${task.id}`}>{task.title}</Link>
                <p className="mt-1 text-sm text-muted-foreground">{task.courses.name}</p>
              </div>
            </div>
            <div className={`text-right text-xs tabular-nums sm:text-sm ${urgency}`}>
              <strong>{riskLabels[level]}</strong>
              <time className="block" dateTime={date}>{date.slice(0, 10).split("-").reverse().join("/")}<br />{date.slice(11)}</time>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ overdue?: string | string[] }> }) {
  const session = await requireStudent();
  const [profile, semester, params] = await Promise.all([ensureOwnProfile(session), activeSemester(session), searchParams]);
  if (semester.error) throw new Error("Không thể tải học kỳ hiện hành.");
  const now = Date.now();
  const { today, days } = calendarWeek(undefined, now);
  const weekday = days.indexOf(today) + 1;
  const [data, preview] = await Promise.all([
    dashboardData(session, semester.data?.id ?? null, now, pageNumber(params.overdue)),
    semester.data && semester.data.start_date <= today && today <= semester.data.end_date
      ? todayPreview(session, semester.data.id, weekday) : null,
  ]);
  const maxDue = Math.max(1, ...data.workload.map(day => day.count));
  const metrics = [
    ["Môn học", data.courses],
    ["Bài chưa hoàn thành", data.pending],
    ["Bài đã hoàn thành", data.completed],
    ["Bài chưa có hạn nộp", data.unscheduled],
  ] as const;

  return (
    <div className="grid min-w-0 gap-5 sm:gap-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{profile ? `Xin chào, ${profile.full_name}` : "Tổng quan"}</h1>
          {!profile && <p role="alert">Không thể tải hồ sơ. Vui lòng tải lại trang.</p>}
          <p className="mt-1 text-sm text-muted-foreground">
            {new Intl.DateTimeFormat("vi-VN", { dateStyle: "full", timeZone: "Asia/Ho_Chi_Minh" }).format(now)} · Giờ Việt Nam
          </p>
        </div>
        {data.courses > 0 && <Link className="form-button inline-flex items-center gap-2" href="/assignments#them-bai">
          <Icon name="plus" />Thêm bài tập
        </Link>}
      </header>
      <section className="campus" aria-label="Tiến độ học kỳ">
        {semester.data ? (
          <Link className="inline-flex items-center gap-1 font-semibold text-violet-900 hover:underline"
            href={`/semesters/${semester.data.id}`}>{semester.data.name}<Icon name="right" /></Link>
        ) : <SemesterPrompt />}
        <div className="mt-2 flex items-center gap-3">
          <strong className="text-4xl tracking-tight">{data.progress}%</strong>
          <label htmlFor="semester-progress">Tỷ lệ hoàn thành</label>
        </div>
        <progress id="semester-progress" max={100} value={data.progress} className="my-3 block h-2.5 w-full accent-primary" />
        <dl className="grid grid-cols-2 gap-x-2 gap-y-1 text-sm">
          {metrics.map(([label, value]) => (
            <div key={label} className="flex flex-row-reverse items-baseline justify-end gap-2">
              <dt>{label}</dt><dd className="font-bold tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
      </section>
      <div className="dashboard-grid">
        <div className="panel">
          <div className="flex items-center justify-between gap-2">
            <h2>Hạn nộp bài</h2>
            <Link className="inline-flex min-h-11 items-center text-sm font-semibold text-primary" href="/assignments">
              Xem tất cả<Icon name="right" />
            </Link>
          </div>
          <DeadlineTabs upcoming={data.upcoming} overdue={data.overdue}
            showLate={!!params.overdue || (!data.upcoming && data.overdue > 0)}>
            <section className="enter" aria-label={`Sắp đến hạn (${data.upcoming})`}>
              {data.upcoming > listSize && <p className="text-sm text-muted-foreground">Hiển thị {listSize} bài có hạn gần nhất.</p>}
              <Deadlines tasks={data.upcomingTasks} now={now} empty="Không có bài sắp đến hạn trong 7 ngày." />
            </section>
            <section className="enter" id="qua-han" aria-label={`Quá hạn (${data.overdue})`}>
              <Deadlines tasks={data.overdueTasks} now={now} empty="Không có bài quá hạn." />
              <ListPagination page={data.page} more={data.page * listSize < data.overdue}
                href={page => `/dashboard?overdue=${page}#qua-han`} />
            </section>
          </DeadlineTabs>
        </div>
        <div className="grid min-w-0 gap-5">
          <section className="panel" aria-labelledby="workload-title">
            <h2 id="workload-title">Khối lượng 7 ngày</h2>
            <p className="mt-1 text-sm text-muted-foreground">Số bài chưa hoàn thành đến hạn mỗi ngày</p>
            <ol className="mt-5 grid grid-cols-7 gap-1 text-center text-xs tabular-nums">
              {data.workload.map(({ date, count }) => (
                <li key={date} className="flex min-w-0 flex-col items-center justify-end gap-1">
                  <strong>{count}<span className="sr-only"> bài tập</span></strong>
                  <div aria-hidden="true" className={`w-3/4 max-w-8 rounded-t-md ${date === today ? "bg-primary" : "bg-[#c5bcfc]"}`}
                    style={{ height: Math.max(2, count / maxDue * 90) }} />
                  <time dateTime={date}>{date.slice(5).split("-").reverse().join("/")}</time>
                </li>
              ))}
            </ol>
          </section>
          <section className="panel" aria-label="Lịch hôm nay">
            <div className="flex items-center justify-between gap-2">
              <h2>Lịch hôm nay</h2>
              <Link className="inline-flex min-h-11 items-center text-sm font-semibold text-primary" href="/calendar">
                Xem tuần<Icon name="right" />
              </Link>
            </div>
            {preview?.data?.length === 3 && <p className="text-sm text-muted-foreground">Hiển thị 3 ca đầu tiên.</p>}
            {preview?.error ? <p role="alert">Không thể tải lịch hôm nay.</p> :
              !preview?.data.length ? <p className="text-sm text-muted-foreground">Hôm nay không có ca học.</p> :
              preview.data.map(slot => (
                <Link key={slot.id} href={`/calendar/${slot.id}`} className="mt-4 block border-l-4 border-primary pl-3 even:border-teal-600 hover:text-primary">
                  <strong>{slot.courses.name}</strong>
                  <span className="block text-sm text-muted-foreground">
                    {formatScheduleTime(slot.start_time)} – {formatScheduleTime(slot.end_time)}{slot.location && ` · ${slot.location}`}
                  </span>
                </Link>
              ))}
          </section>
        </div>
      </div>
    </div>
  );
}
