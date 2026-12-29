import type { Tables } from "@/lib/supabase/database.types";
import { weekdays } from "./fields";

export function ScheduleFields({ slot }: {
  slot?: Pick<Tables<"class_schedules">, "day_of_week" | "start_time" | "end_time" | "location">;
}) {
  return (
    <>
      <label className="grid gap-1.5 font-medium">
        Ngày học
        <select className="form-input" name="day_of_week" defaultValue={slot?.day_of_week ?? 1}>
          {weekdays.map((label, index) => <option key={label} value={index + 1}>{label}</option>)}
        </select>
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="grid min-w-0 gap-1.5 font-medium">
          Giờ bắt đầu
          <input className="form-input" type="time" name="start_time" step="any" defaultValue={slot?.start_time} required />
        </label>
        <label className="grid min-w-0 gap-1.5 font-medium">
          Giờ kết thúc
          <input className="form-input" type="time" name="end_time" step="any" defaultValue={slot?.end_time} required />
        </label>
      </div>
      <label className="grid gap-1.5 font-medium">
        Địa điểm (tùy chọn)
        <input className="form-input" name="location" defaultValue={slot?.location ?? ""} />
      </label>
    </>
  );
}
