import Link from "next/link";
import type { ReactNode } from "react";
import { signOut } from "@/features/auth/actions";
import { requireStudent } from "@/lib/auth/student";

export const dynamic = "force-dynamic";

export default async function StudentLayout({ children }: { children: ReactNode }) {
  await requireStudent();
  return (
    <>
      <nav aria-label="Tài khoản" className="mb-6 flex flex-wrap items-center gap-x-5 gap-y-2 border-b border-border pb-3">
        <Link className="inline-flex min-h-10 items-center font-semibold text-primary" href="/dashboard">Tổng quan</Link>
        <Link className="inline-flex min-h-10 items-center font-semibold text-primary" href="/semesters">Học kỳ</Link>
        <Link className="inline-flex min-h-10 items-center font-semibold text-primary" href="/courses">Môn học</Link>
        <Link className="inline-flex min-h-10 items-center font-semibold text-primary" href="/assignments">Bài tập</Link>
        <Link className="inline-flex min-h-10 items-center font-semibold text-primary" href="/calendar">Lịch tuần</Link>
        <Link className="inline-flex min-h-10 items-center font-semibold text-primary" href="/settings">Hồ sơ</Link>
        <form action={signOut} className="ml-auto">
          <button className="min-h-10 cursor-pointer rounded-md px-2 font-semibold text-primary hover:bg-card" type="submit">Đăng xuất</button>
        </form>
      </nav>
      {children}
    </>
  );
}
