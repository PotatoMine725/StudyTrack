import "server-only";

import type { requireStudent } from "../../lib/auth/student";
import { progress, workloadDays } from "./rules";

export const listSize = 5;
type Session = Awaited<ReturnType<typeof requireStudent>>;

function exact({ count, error }: { count: number | null; error: unknown }) {
  if (error || count === null) throw new Error("Không thể tải số liệu học tập.");
  return count;
}

export async function dashboardData({ supabase, user }: Session, semesterId: string | null, now: number, page: number) {
  const days = workloadDays(now);
  if (!semesterId) {
    return {
      courses: 0, pending: 0, completed: 0, unscheduled: 0, progress: 0, upcoming: 0, overdue: 0,
      upcomingTasks: [], overdueTasks: [], page: 1, workload: days.map(({ date }) => ({ date, count: 0 })),
    };
  }

  const countOptions = { count: "exact", head: true } as const;
  const assignments = () => supabase.from("assignments").select("id, courses!inner(id)", countOptions)
    .eq("owner_id", user.id).eq("courses.semester_id", semesterId);
  const pendingTasks = () => assignments().neq("status", "COMPLETED");
  const dueTasks = () => supabase.from("assignments")
    .select("id, title, deadline, status, courses!inner(name)", { count: "exact" })
    .eq("owner_id", user.id).eq("courses.semester_id", semesterId).neq("status", "COMPLETED")
    .order("deadline").order("id");

  const instant = new Date(now).toISOString();
  const offset = (page - 1) * listSize;
  const [courses, pending, completed, unscheduled, upcoming, requested, workload] = await Promise.all([
    supabase.from("courses").select("id", countOptions)
      .eq("owner_id", user.id).eq("semester_id", semesterId).then(exact),
    pendingTasks().then(exact),
    assignments().eq("status", "COMPLETED").then(exact),
    pendingTasks().is("deadline", null).then(exact),
    dueTasks().gt("deadline", instant).lt("deadline", days[6].end).limit(listSize),
    dueTasks().lte("deadline", instant).range(offset, offset + listSize - 1),
    Promise.all(days.map(async ({ date, start, end }) => ({
      date, count: exact(await pendingTasks().gte("deadline", start).lt("deadline", end)),
    }))),
  ]);
  // PostgREST returns 416 for a stale page after completing or deleting tasks.
  const stale = requested.status === 416 && page > 1;
  const overdue = stale ? await dueTasks().lte("deadline", instant).limit(listSize) : requested;
  if (!upcoming.data || !overdue.data) throw new Error("Không thể tải hạn nộp.");
  return {
    courses, pending, completed, unscheduled, progress: Math.round(progress(completed, pending)), workload,
    upcoming: exact(upcoming), upcomingTasks: upcoming.data,
    overdue: exact(overdue), overdueTasks: overdue.data, page: stale ? 1 : page,
  };
}
