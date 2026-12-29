const formatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Ho_Chi_Minh",
  calendar: "iso8601",
  era: "short",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  fractionalSecondDigits: 3,
  hourCycle: "h23",
});

export function isAcademicDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith("0000")) return false;
  const date = new Date(value + "T00:00:00Z");
  return Number.isFinite(+date) && date.toISOString().slice(0, 10) === value;
}

// Represent local wall time on a UTC clock to calculate the IANA offset for an instant.
function wallClock(instant: number) {
  const parts = Object.fromEntries(formatter.formatToParts(instant).map(({ type, value }) => [type, value]));
  const year = parts.era === "BC" ? 1 - Number(parts.year) : Number(parts.year);
  const isoYear = year === 10_000 ? "+010000" : String(year).padStart(4, "0");
  return Date.parse(`${isoYear}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}:${parts.second}.${parts.fractionalSecond}Z`);
}

export function parseDeadline(input: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d{1,3})?)?$/.test(input) ||
      !isAcademicDate(input.slice(0, 10))) return null;

  const desired = Date.parse(input + "Z");
  const day = 86_400_000;
  const samples = [desired - day, desired, desired + day];
  const candidates = samples.map((sample) => desired - (wallClock(sample) - sample))
    .filter((instant) => wallClock(instant) === desired);

  // Gaps have no matching instant. For a repeated time, choose the earlier instant.
  if (!candidates.length) return null;
  const iso = new Date(Math.min(...candidates)).toISOString();
  return iso.startsWith("0000") ? `0001${iso.slice(4, -1).replace("T", " ")}+00 BC` : iso;
}

export function deadlineInstant(deadline: string) {
  // PostgREST emits PostgreSQL's BC suffix for the first local day of year 1.
  const dateTime = deadline.endsWith(" BC") ? "0000" + deadline.slice(4, -3) : deadline;
  const iso = dateTime.replace(" ", "T").replace(/([+-]\d{2})$/, "$1:00");
  return Date.parse(iso);
}

export function deadlineInput(deadline: string | null) {
  if (!deadline) return "";
  return new Date(wallClock(deadlineInstant(deadline))).toISOString().slice(0, -1);
}

export function academicDate(instant: number) {
  return new Date(wallClock(instant)).toISOString().slice(0, 10);
}

// UTC here is only a coordinate system for arithmetic on ISO calendar dates.
export function addDays(date: string, days: number) {
  const value = new Date(date + "T00:00:00Z");
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().split("T")[0];
}

export function startOfDay(date: string) {
  // A historical clock jump may skip midnight in the academic zone.
  const start = parseDeadline(date + "T00:00") ?? parseDeadline(date + "T01:00");
  if (!start) throw new Error("Ngày không hợp lệ.");
  return start;
}
