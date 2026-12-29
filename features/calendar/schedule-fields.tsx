import type { Tables } from "@/lib/supabase/database.types";
import { formatScheduleTime, weekdays } from "./fields";

function TimeField({ name, label, value }: { name: string; label: string; value?: string }) {
  // PostgreSQL can store more fractional digits than the native time input accepts.
  const finePrecision = value !== undefined && value.length > 12;
  return (
    <label className="grid min-w-0 gap-1.5 font-medium">
      {label}
      <input className="form-input" type={finePrecision ? "text" : "time"} name={name}
        step={finePrecision ? undefined : "any"} defaultValue={value && formatScheduleTime(value)} required />
      {finePrecision && <span className="text-sm text-muted-foreground">Dùng định dạng HH:mm hoặc HH:mm:ss.ffffff.</span>}
    </label>
  );
}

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
        <TimeField label="Giờ bắt đầu" name="start_time" value={slot?.start_time} />
        <TimeField label="Giờ kết thúc" name="end_time" value={slot?.end_time} />
      </div>
      <label className="grid gap-1.5 font-medium">
        Địa điểm (tùy chọn)
        <input className="form-input" name="location" defaultValue={slot?.location ?? ""} />
      </label>
    </>
  );
}
