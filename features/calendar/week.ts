import { academicDate, addDays, deadlineInput, isAcademicDate } from "../../lib/time/academic-time";

export function calendarWeek(requested: unknown, now: number) {
  const today = academicDate(now);
  const date = typeof requested === "string" && isAcademicDate(requested) ? requested : today;
  const weekday = new Date(date + "T00:00:00Z").getUTCDay() || 7;
  const monday = addDays(date, 1 - weekday);
  const days = Array.from({ length: 7 }, (_, index) => addDays(monday, index)).filter(isAcademicDate);
  return { today, days, previous: addDays(monday, -7), next: addDays(monday, 7) };
}

export function occursOn(day: number, date: string, weekday: number, semester: { start_date: string; end_date: string }) {
  return day === weekday && semester.start_date <= date && date <= semester.end_date;
}

export function deadlineDay(deadline: string | null) {
  return deadline ? deadlineInput(deadline).slice(0, 10) : null;
}
