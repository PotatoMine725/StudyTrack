import { z } from "zod";
import { optionalText, requiredText } from "../academic/fields";

export const courseFields = z.object({
  name: requiredText("tên môn học", 150),
  course_code: optionalText("Mã môn", 30),
  credits: z.string().trim()
    .refine((value) => value === "" || (/^\d+$/.test(value) && Number(value) <= 30), {
      error: "Số tín chỉ phải là số nguyên từ 0 đến 30.",
    })
    .transform((value) => value === "" ? null : Number(value)),
  instructor: optionalText("Tên giảng viên", 100),
  description: optionalText("Mô tả", 2000),
});

export const courseFieldNames = ["name", "course_code", "credits", "instructor", "description"] as const;
