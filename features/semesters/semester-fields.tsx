"use client";

import { useRef, useState } from "react";
import { Icon } from "@/components/visuals";
import { displaySemesterDate, semesterDateValue } from "./date-format";

function SemesterDate({ name, label, initial = "" }: {
  name: "start_date" | "end_date"; label: string; initial?: string;
}) {
  const picker = useRef<HTMLInputElement>(null);
  const [text, setText] = useState(displaySemesterDate(initial));
  return (
    <div className="grid min-w-0 gap-1.5">
      <label className="font-medium" htmlFor={name}>{label}</label>
      <div className="relative">
        <input id={name} className="form-input pr-12" placeholder="dd/mm/yyyy"
          aria-describedby="semester-date-hint" required value={text}
          onChange={event => setText(event.target.value.replace(/^(\d{2})(\d{2})(\d{4})$/, "$1/$2/$3"))} />
        <input ref={picker} type="date" name={name} tabIndex={-1} aria-hidden="true"
          min="0001-01-01" max="9999-12-31" value={semesterDateValue(text)}
          className="pointer-events-none absolute inset-y-0 right-0 size-11 opacity-0"
          onChange={event => setText(displaySemesterDate(event.target.value))} />
        <button type="button" aria-label={name === "start_date" ? "Lịch bắt đầu" : "Lịch kết thúc"}
          className="absolute inset-y-0 right-0 grid size-11 place-items-center rounded-xl text-primary hover:bg-violet-50"
          onClick={() => {
            const input = picker.current;
            if (input?.showPicker) input.showPicker();
            else input?.click();
          }}>
          <Icon name="calendar" />
        </button>
      </div>
    </div>
  );
}

type Semester = { name: string; start_date: string; end_date: string };

export function SemesterFields({ semester }: { semester?: Semester }) {
  return (
    <>
      <label className="grid gap-1.5 font-medium">
        Tên học kỳ
        <input className="form-input" name="name" defaultValue={semester?.name} required />
      </label>
      <div className="grid gap-2">
        <div className="grid gap-4 sm:grid-cols-2">
          <SemesterDate name="start_date" label="Ngày bắt đầu" initial={semester?.start_date} />
          <SemesterDate name="end_date" label="Ngày kết thúc" initial={semester?.end_date} />
        </div>
        <p id="semester-date-hint" className="text-sm text-muted-foreground">Nhập ngày/tháng/năm, ví dụ 25/04/2027.</p>
      </div>
    </>
  );
}
