import { isAcademicDate } from "../../lib/time/academic-time";

export function displaySemesterDate(iso: string) {
  return iso.split("-").reverse().join("/");
}

export function semesterDateValue(text: string) {
  const iso = /^\d{2}\/\d{2}\/\d{4}$/.test(text) ? text.split("/").reverse().join("-") : "";
  return isAcademicDate(iso) ? iso : "";
}
