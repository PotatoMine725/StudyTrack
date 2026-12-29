import type { Metadata } from "next";
import Link from "next/link";
import { ListPagination, pageNumber, SemesterPrompt } from "@/features/academic/list";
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
        const urgency = level === "Overdue" || level === "Critical" ? "text-red-800" : "text-primary";
        return (
          <li key={task.id} className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1 py-3">
            <div className="min-w-0">
              <Link className="font-semibold text-primary hover:underline" href={`/assignments/${task.id}`}>{task.title}</Link>
              <p className="text-sm text-muted-foreground">{task.courses.name}</p>
              <p className="text-sm tabular-nums">{deadlineInput(task.deadline).slice(0, 16).replace("T", " ")}</p>
            </div>
            <span className={`text-sm font-semibold ${urgency}`}>{riskLabels[level]}</span>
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
  const data = await dashboardData(session, semester.data?.id ?? null, now, pageNumber(params.overdue));
  const maxDue = Math.max(1, ...data.workload.map(day => day.count));
  const metrics = [
    ["Môn học", data.courses],
    ["Bài chưa hoàn thành", data.pending],
    ["Bài đã hoàn thành", data.completed],
    ["Bài chưa có hạn nộp", data.unscheduled],
  ] as const;

  return (
    <div className="grid gap-6 [overflow-wrap:anywhere]">
      <header className="grid gap-2">
        <h1 className="text-3xl font-bold tracking-tight">{profile ? `Xin chào, ${profile.full_name}` : "Tổng quan"}</h1>
        {!profile && <p role="alert" className="text-muted-foreground">Không thể tải hồ sơ. Vui lòng tải lại trang.</p>}
        {semester.data ? (
          <p className="text-muted-foreground">Học kỳ hiện hành:{" "}
            <Link className="font-semibold text-primary underline" href={`/semesters/${semester.data.id}`}>{semester.data.name}</Link>
            {" · "}Giờ Việt Nam
          </p>
        ) : <SemesterPrompt />}
      </header>
      <section className="grid gap-4 rounded-xl border border-border bg-card p-4 sm:p-6" aria-label="Tiến độ học kỳ">
        <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {metrics.map(([label, value]) => (
            <div key={label} className="grid gap-1">
              <dt className="text-sm text-muted-foreground">{label}</dt>
              <dd className="text-2xl font-semibold tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
        <div className="grid gap-2 border-t border-border pt-4">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="semester-progress" className="font-semibold">Tỷ lệ hoàn thành</label>
            <span className="font-semibold tabular-nums">{data.progress}%</span>
          </div>
          <progress id="semester-progress" max={100} value={data.progress} className="h-2 w-full accent-primary" />
        </div>
      </section>
      <section className="grid gap-3 rounded-xl border border-border bg-card p-4 sm:p-6" aria-labelledby="workload-title">
        <div>
          <h2 className="text-xl font-semibold" id="workload-title">Khối lượng 7 ngày</h2>
          <p className="text-sm text-muted-foreground">Số bài chưa hoàn thành đến hạn mỗi ngày, từ hôm nay.</p>
        </div>
        <ol className="grid grid-cols-7 gap-1 text-center sm:gap-3">
          {data.workload.map(({ date, count }) => (
            <li key={date} className="grid min-w-0 gap-1 text-xs tabular-nums sm:text-sm">
              <span className="font-semibold">{count}<span className="sr-only"> bài tập</span></span>
              <div className="flex h-16 items-end justify-center rounded-sm bg-background" aria-hidden="true">
                <div className="w-full rounded-t-sm bg-primary sm:w-2/3" style={{ height: `${count / maxDue * 100}%` }} />
              </div>
              <time dateTime={date}>{date.slice(5).split("-").reverse().join("/")}</time>
            </li>
          ))}
        </ol>
      </section>
      <div className="grid items-start gap-4 md:grid-cols-2">
        <section className="rounded-xl border border-border bg-card p-4 sm:p-6" aria-labelledby="upcoming-title">
          <h2 className="mb-2 text-xl font-semibold" id="upcoming-title">Sắp đến hạn ({data.upcoming})</h2>
          {data.upcoming > listSize && <p className="text-sm text-muted-foreground">Hiển thị {listSize} bài có hạn gần nhất.</p>}
          <Deadlines tasks={data.upcomingTasks} now={now} empty="Không có bài sắp đến hạn trong 7 ngày." />
        </section>
        <section id="qua-han" className="rounded-xl border border-border bg-card p-4 sm:p-6" aria-labelledby="overdue-title">
          <h2 className="mb-2 text-xl font-semibold" id="overdue-title">Quá hạn ({data.overdue})</h2>
          <Deadlines tasks={data.overdueTasks} now={now} empty="Không có bài quá hạn." />
          <ListPagination page={data.page} more={data.page * listSize < data.overdue}
            href={page => `/dashboard?overdue=${page}#qua-han`} />
        </section>
      </div>
    </div>
  );
}
