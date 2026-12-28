import { describe, expect, it } from "vitest";
import { assignmentFields } from "../../features/assignments/fields";
import { courseFields } from "../../features/courses/fields";
import { semesterFields } from "../../features/semesters/fields";
import { deadlineInput } from "../../lib/time/academic-time";

describe("academic form validation", () => {
  it("validates inclusive, real, four-digit semester dates", () => {
    const semester = { name: "  Học kỳ  ", start_date: "2028-02-29", end_date: "2028-02-29" };
    expect(semesterFields.parse(semester)).toEqual({ ...semester, name: "Học kỳ" });
    for (const end_date of ["2028-02-28", "2028-02-30", "0000-01-01", "10000-01-01"]) {
      expect(semesterFields.safeParse({ ...semester, end_date }).success).toBe(false);
    }
  });

  it("accepts optional integer credits and normalizes whitespace", () => {
    const course = { name: "  Lập trình  ", course_code: " ", credits: "", instructor: "", description: " " };
    expect(courseFields.parse(course)).toEqual({
      name: "Lập trình", course_code: null, credits: null, instructor: null, description: null,
    });
    expect(courseFields.parse({ ...course, credits: "0" }).credits).toBe(0);
    expect(courseFields.parse({ ...course, credits: "30" }).credits).toBe(30);
    for (const credits of ["-1", "31", "2.5", "1e1", "0xA"]) {
      expect(courseFields.safeParse({ ...course, credits }).success).toBe(false);
    }
  });

  it("validates assignment defaults, titles, deadlines and explicitly supplied enums", () => {
    const assignment = { title: "  Đọc tài liệu  ", description: " ", deadline: "" };
    expect(assignmentFields.parse(assignment)).toEqual({
      title: "Đọc tài liệu", description: null, deadline: null, priority: "MEDIUM", status: "TODO",
    });
    expect(assignmentFields.safeParse({ ...assignment, title: " " }).success).toBe(false);
    expect(assignmentFields.safeParse({ ...assignment, status: "OVERDUE" }).success).toBe(false);
    expect(assignmentFields.safeParse({ ...assignment, priority: "URGENT" }).success).toBe(false);
    for (const deadline of ["2026-04-31T09:00", "2026-01-01T24:00", "2026-01-01T09:00Z"]) {
      expect(assignmentFields.safeParse({ ...assignment, deadline }).success).toBe(false);
    }
  });

  it("round-trips local deadlines with milliseconds and historical zone offsets", () => {
    for (const [local, persisted] of [
      ["2026-12-25T00:00:00.123", "2026-12-24T17:00:00.123Z"],
      ["1900-01-01T10:00:00.000", "1900-01-01T02:53:30.000Z"],
      ["0001-01-01T00:00:00.000", "0001-12-31 16:53:30.000+00 BC"],
      ["9999-12-31T23:59:59.999", "9999-12-31T16:59:59.999Z"],
    ]) {
      const row = assignmentFields.parse({ title: "Mẫu", description: "", deadline: local });
      expect(row.deadline).toBe(persisted);
      expect(deadlineInput(row.deadline)).toBe(local);
    }
    expect(deadlineInput(null)).toBe("");
  });

  it("rejects skipped wall times and resolves a repeated local time to its earlier instant", () => {
    const fields = { title: "Bài tập mẫu", description: "" };
    expect(assignmentFields.safeParse({ ...fields, deadline: "1959-12-31T23:30" }).success).toBe(false);
    expect(assignmentFields.parse({ ...fields, deadline: "1975-06-12T23:30" }).deadline).toBe("1975-06-12T15:30:00.000Z");
    expect(deadlineInput("1975-06-12T16:30:00Z")).toBe("1975-06-12T23:30:00.000");
  });
});
