import { z } from "zod";
import { optionalText } from "../academic/fields";

export const weekdays = ["Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy", "Chủ nhật"];
const time = z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d{1,6})?)?$/, {
  error: "Nhập giờ hợp lệ trong ngày từ 00:00 đến trước 24:00.",
});

function comparableTime(value: string) {
  const [clock, fraction = ""] = value.split(".");
  const seconds = clock.length === 5 ? clock + ":00" : clock;
  return seconds + "." + fraction.padEnd(6, "0");
}

export function formatScheduleTime(value: string) {
  return value.length === 8 && value.endsWith(":00") ? value.slice(0, 5) : value;
}

export const scheduleFields = z.object({
  day_of_week: z.string().regex(/^[1-7]$/, "Chọn thứ hợp lệ trong tuần.").transform(Number),
  start_time: time,
  end_time: time,
  location: optionalText("Địa điểm", 100),
}).refine(({ start_time, end_time }) => comparableTime(end_time) > comparableTime(start_time), {
  error: "Giờ kết thúc phải sau giờ bắt đầu trong cùng ngày.",
});

export const scheduleFieldNames = ["day_of_week", "start_time", "end_time", "location"] as const;
