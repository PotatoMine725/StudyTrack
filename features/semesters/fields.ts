import { z } from "zod";
import { isAcademicDate } from "../../lib/time/academic-time";
import { requiredText } from "../academic/fields";

const date = z.string({ error: "Nhập ngày bắt đầu và ngày kết thúc." })
  .refine(isAcademicDate, { error: "Nhập ngày hợp lệ với năm có bốn chữ số." });

export const semesterFields = z.object({
  name: requiredText("tên học kỳ", 100),
  start_date: date,
  end_date: date,
}).refine(({ start_date, end_date }) => end_date >= start_date, {
  error: "Ngày kết thúc phải bằng hoặc sau ngày bắt đầu.",
});

export const semesterFieldNames = ["name", "start_date", "end_date"] as const;
