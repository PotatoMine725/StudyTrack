import "server-only";

import type { requireStudent } from "@/lib/auth/student";
import { isAcademicDate, startOfDay } from "@/lib/time/academic-time";
import type { calendarWeek } from "./week";

type Session = Awaited<ReturnType<typeof requireStudent>>;
const batch = 200;

export async function todayPreview({ supabase, user }: Session, semesterId: string, weekday: number) {
  return supabase.from("class_schedules")
    .select("id, start_time, end_time, location, courses!inner(name)")
    .eq("owner_id", user.id).eq("courses.semester_id", semesterId).eq("day_of_week", weekday)
    .order("start_time").order("id").limit(3);
}

export async function schedules({ supabase, user }: Session, semesterId: string) {
  const slots = [];
  for (let offset = 0; ; offset += batch) {
    const { data, error } = await supabase.from("class_schedules")
      .select("id, day_of_week, start_time, end_time, location, courses!inner(name)")
      .eq("owner_id", user.id).eq("courses.semester_id", semesterId)
      .order("day_of_week").order("start_time").order("id").range(offset, offset + batch - 1);
    if (error) throw new Error("Không thể tải lịch học.");
    slots.push(...data);
    if (data.length < batch) return slots;
  }
}

export async function weeklyAssignments({ supabase, user }: Session, semesterId: string, week: ReturnType<typeof calendarWeek>) {
  const assignments = [];
  const start = startOfDay(week.days[0]);
  const end = isAcademicDate(week.next) ? startOfDay(week.next) : null;
  for (let offset = 0; ; offset += batch) {
    let query = supabase.from("assignments").select("id, title, status, deadline, courses!inner(name)")
      .eq("owner_id", user.id).eq("courses.semester_id", semesterId).gte("deadline", start);
    if (end) query = query.lt("deadline", end);
    const { data, error } = await query.order("deadline").order("id").range(offset, offset + batch - 1);
    if (error) throw new Error("Không thể tải hạn nộp.");
    assignments.push(...data);
    if (data.length < batch) return assignments;
  }
}
