import type { Tables } from "@/lib/supabase/database.types";
import { deadlineInput } from "@/lib/time/academic-time";
import { priorityLabels, statusLabels } from "./fields";

export function AssignmentFields({ assignment }: {
  assignment?: Pick<Tables<"assignments">, "title" | "description" | "deadline" | "priority" | "status">;
}) {
  return (
    <>
      <label className="grid gap-1.5 font-medium">
        Tên bài tập
        <input className="form-input" name="title" defaultValue={assignment?.title} required />
      </label>
      <label className="grid gap-1.5 font-medium">
        Hạn nộp (giờ Việt Nam)
        <input className="form-input" name="deadline" type="datetime-local" step="0.001"
          defaultValue={deadlineInput(assignment?.deadline ?? null)} />
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid gap-1.5">
          <label className="font-medium" htmlFor="assignment-priority">Mức ưu tiên</label>
          <select id="assignment-priority" className="form-input" name="priority" defaultValue={assignment?.priority ?? "MEDIUM"}>
            {Object.entries(priorityLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </div>
        <div className="grid gap-1.5">
          <label className="font-medium" htmlFor="assignment-status">Trạng thái</label>
          <select id="assignment-status" className="form-input" name="status" defaultValue={assignment?.status ?? "TODO"}>
            {Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </div>
      </div>
      <label className="grid gap-1.5 font-medium">
        Mô tả
        <textarea className="form-input py-2" name="description" rows={3} defaultValue={assignment?.description ?? ""} />
      </label>
    </>
  );
}
