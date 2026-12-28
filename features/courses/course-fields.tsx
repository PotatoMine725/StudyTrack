import type { Tables } from "@/lib/supabase/database.types";

export function CourseFields({ course }: {
  course?: Pick<Tables<"courses">, "name" | "course_code" | "credits" | "instructor" | "description">;
}) {
  return (
    <>
      <label className="grid gap-1.5 font-medium">
        Tên môn học
        <input className="form-input" name="name" defaultValue={course?.name} required />
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="grid gap-1.5 font-medium">
          Mã môn
          <input className="form-input" name="course_code" defaultValue={course?.course_code ?? ""} />
        </label>
        <label className="grid gap-1.5 font-medium">
          Số tín chỉ
          <input className="form-input" name="credits" inputMode="numeric" defaultValue={course?.credits ?? ""} />
        </label>
      </div>
      <label className="grid gap-1.5 font-medium">
        Giảng viên
        <input className="form-input" name="instructor" defaultValue={course?.instructor ?? ""} />
      </label>
      <label className="grid gap-1.5 font-medium">
        Mô tả
        <textarea className="form-input py-2" name="description" rows={3} defaultValue={course?.description ?? ""} />
      </label>
    </>
  );
}
