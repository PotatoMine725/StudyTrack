import { describe, expect, it } from "vitest";
import { scheduleFields } from "../../features/calendar/fields";
import { calendarWeek, occursOn, deadlineDay } from "../../features/calendar/week";
import { risk, progress, workloadDays } from "../../features/dashboard/rules";
import { parseDeadline } from "../../lib/time/academic-time";

const now = Date.parse("2026-12-25T03:00:00Z");
const hour = 3_600_000;

describe("AC-07, AC-16 • deadline risk", () => {
  it.each([
    [-1, "Overdue"], [0, "Overdue"], [1, "Critical"], [24 * hour - 1, "Critical"],
    [24 * hour, "High"], [72 * hour - 1, "High"], [72 * hour, "Medium"],
    [144 * hour - 1, "Medium"], [144 * hour, "Low"],
  ] as const)("classifies %i ms as %s", (offset, expected) => {
    const deadline = new Date(now + offset).toISOString();
    for (const priority of ["LOW", "HIGH"]) {
      const task = { deadline, status: offset === 0 ? "IN_PROGRESS" : "TODO", priority };
      expect(risk(task, now)).toBe(expected);
    }
  });

  it("uses the clock without mutating status and re-evaluates reopened tasks", () => {
    const task = { status: "TODO", deadline: new Date(now).toISOString() };
    expect(risk(task, now - 1)).toBe("Critical");
    expect(risk(task, now)).toBe("Overdue");
    expect(task.status).toBe("TODO");
    for (const deadline of [null, task.deadline]) {
      expect(risk({ status: "COMPLETED", deadline }, now)).toBe("Completed");
      expect(risk({ status: "TODO", deadline }, now)).toBe(deadline ? "Overdue" : "Unscheduled");
    }
  });
});

describe("AC-08, AC-09, AC-16 • local week", () => {
  const semester = { start_date: "2026-12-23", end_date: "2026-12-26" };
  const week = calendarWeek("2026-12-27", now);

  it("includes both semester endpoints and retains overlapping slots", () => {
    expect(week.days).toEqual([21, 22, 23, 24, 25, 26, 27].map(day => `2026-12-${day}`));
    expect(week.previous).toBe("2026-12-14");
    expect(week.next).toBe("2026-12-28");
    expect(week.days.flatMap((date, index) =>
      [1, 3, 3, 6, 7].filter(day => occursOn(day, date, index + 1, semester))
    )).toEqual([3, 3, 6]);
  });

  it("places deadlines by local day even outside semester dates", () => {
    expect(deadlineDay(null)).toBeNull();
    expect(deadlineDay("2026-12-24T16:59:59.999Z")).toBe("2026-12-24");
    expect(deadlineDay("2026-12-24T17:00:00Z")).toBe("2026-12-25");
    expect(deadlineDay("2026-12-26T17:00:00Z")).toBe("2026-12-27");
    expect(calendarWeek("bad", now).days).toEqual(week.days);
    expect(calendarWeek(undefined, Date.parse("2026-12-27T17:00:00Z")).days.at(0)).toBe(week.next);
  });

  it("accepts midnight, normalizes location and rejects invalid weekdays and ranges", () => {
    const slot = { day_of_week: "1", start_time: "00:00", end_time: "09:30", location: " " };
    expect(scheduleFields.parse(slot)).toEqual({ ...slot, day_of_week: 1, location: null });
    expect(scheduleFields.safeParse({ ...slot, start_time: "09:30:00", end_time: "09:30:00.000001" }).success).toBe(true);
    for (const invalid of [{ day_of_week: "0" }, { day_of_week: "8" }, { day_of_week: "1.5" },
      { start_time: "09:30" }, { start_time: "09:30", end_time: "09:30:00" },
      { start_time: "09:31" }, { end_time: "24:00" },
      { end_time: "09:60" }, { location: "x".repeat(101) }]) {
      expect(scheduleFields.safeParse({ ...slot, ...invalid }).success).toBe(false);
    }
  });
});

it("AC-10, AC-16 • uses seven local days including past deadlines today and excludes next midnight", () => {
  const days = workloadDays(now);
  expect(days).toHaveLength(7);
  expect(days[0].start).toBe("2026-12-24T17:00:00.000Z");
  expect(days[6].end).toBe("2026-12-31T17:00:00.000Z");
  const tasks = ["12-25T09:00", "12-25T12:00", "12-26T09:00", "12-26T10:00", "12-31T23:59", "01-01T00:00", null]
    .map((time, index) => ({
      status: ["TODO", "IN_PROGRESS", "TODO", "COMPLETED"][index] ?? "TODO",
      deadline: time && parseDeadline((index === 5 ? "2027-" : "2026-") + time),
    }));
  function counts() {
    return days.map(({ start, end }) => tasks.filter(({ deadline, status }) =>
      status !== "COMPLETED" && deadline && start <= deadline && deadline < end).length);
  }
  expect(counts()).toEqual([2, 1, 0, 0, 0, 0, 1]);
  expect(progress(0, 0)).toBe(0);
  expect(progress(1, 6)).toBeCloseTo(100 / 7);
  tasks[1].status = "COMPLETED";
  expect(counts()).toEqual([1, 1, 0, 0, 0, 0, 1]);
  expect(Math.round(progress(2, 5))).toBe(29);
});
