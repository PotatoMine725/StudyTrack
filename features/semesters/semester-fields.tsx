type Semester = { name: string; start_date: string; end_date: string };

export function SemesterFields({ semester }: { semester?: Semester }) {
  return (
    <>
      <label className="grid gap-1.5 font-medium">
        Tên học kỳ
        <input className="form-input" name="name" defaultValue={semester?.name} required />
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="grid min-w-0 gap-1.5 font-medium">
          Ngày bắt đầu
          <input className="form-input" name="start_date" type="date" min="0001-01-01" max="9999-12-31"
            defaultValue={semester?.start_date} required />
        </label>
        <label className="grid min-w-0 gap-1.5 font-medium">
          Ngày kết thúc
          <input className="form-input" name="end_date" type="date" min="0001-01-01" max="9999-12-31"
            defaultValue={semester?.end_date} required />
        </label>
      </div>
    </>
  );
}
