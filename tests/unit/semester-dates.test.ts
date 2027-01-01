import { expect, test } from "vitest";
import { displaySemesterDate, semesterDateValue } from "../../features/semesters/date-format";

test.each([
  ["2027-01-04", "04/01/2027"],
  ["2027-06-01", "01/06/2027"],
  ["2028-02-29", "29/02/2028"],
  ["0001-01-01", "01/01/0001"],
])("semester date %s round-trips as day/month/year", (iso, text) => {
  expect(displaySemesterDate(iso)).toBe(text);
  expect(semesterDateValue(text)).toBe(iso);
});

test("invalid or incomplete input clears the submitted date", () => {
  for (const text of ["", "02/29/2028", "29/02/2027", "31/04/2027", "04/01/27"]) {
    expect(semesterDateValue(text)).toBe("");
  }
});
