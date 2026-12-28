import { z } from "zod";
import { parseDeadline } from "../../lib/time/academic-time";
import { optionalText, requiredText } from "../academic/fields";

export const assignmentStatus = z.enum(["TODO", "IN_PROGRESS", "COMPLETED"], { error: "Chọn trạng thái hợp lệ." });
export const assignmentPriority = z.enum(["LOW", "MEDIUM", "HIGH"], { error: "Chọn mức ưu tiên hợp lệ." });

export const assignmentFields = z.object({
  title: requiredText("tên bài tập", 200),
  description: optionalText("Mô tả", 4000),
  deadline: z.string().transform((value, context) => {
    if (!value) return null;
    const deadline = parseDeadline(value);
    if (deadline) return deadline;
    context.addIssue({ code: "custom", message: "Nhập hạn nộp hợp lệ theo giờ Việt Nam." });
    return z.NEVER;
  }),
  status: assignmentStatus.default("TODO"),
  priority: assignmentPriority.default("MEDIUM"),
});

export const assignmentFieldNames = ["title", "description", "deadline", "status", "priority"] as const;

export const statusLabels = {
  TODO: "Cần làm", IN_PROGRESS: "Đang làm", COMPLETED: "Đã hoàn thành",
};

export const priorityLabels = {
  LOW: "Thấp", MEDIUM: "Trung bình", HIGH: "Cao",
};
