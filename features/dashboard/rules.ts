import { academicDate, addDays, deadlineInstant, startOfDay } from "../../lib/time/academic-time";

export function risk(task: { deadline: string | null; status: string }, now: number) {
  if (task.status === "COMPLETED") return "Completed";
  if (!task.deadline) return "Unscheduled";
  const remaining = deadlineInstant(task.deadline) - now;
  const hour = 3_600_000;
  if (remaining <= 0) return "Overdue";
  if (remaining < 24 * hour) return "Critical";
  if (remaining < 72 * hour) return "High";
  if (remaining < 144 * hour) return "Medium";
  return "Low";
}

export function progress(completed: number, pending: number) {
  const total = completed + pending;
  return total ? completed / total * 100 : 0;
}

export function workloadDays(now: number) {
  const today = academicDate(now);
  const dates = Array.from({ length: 8 }, (_, index) => addDays(today, index));
  const boundaries = dates.map(startOfDay);
  return dates.slice(0, 7).map((date, index) => ({
    date, start: boundaries[index], end: boundaries[index + 1],
  }));
}
