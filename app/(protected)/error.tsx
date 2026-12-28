"use client";

export default function StudentPageError({ reset }: { reset: () => void }) {
  return (
    <div className="grid gap-4">
      <p role="alert">Không thể tải dữ liệu học tập.</p>
      <button className="form-button justify-self-start" type="button" onClick={reset}>Thử lại</button>
    </div>
  );
}
