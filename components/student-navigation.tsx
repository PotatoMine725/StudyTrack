"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "@/features/auth/actions";

const links = [
  ["/dashboard", "Tổng quan"],
  ["/semesters", "Học kỳ"],
  ["/courses", "Môn học"],
  ["/assignments", "Bài tập"],
  ["/calendar", "Lịch tuần"],
  ["/settings", "Hồ sơ"],
] as const;

export function StudentNavigation() {
  const pathname = usePathname();

  return (
    <nav aria-label="Điều hướng học tập" className="mb-6 grid grid-cols-3 gap-2 border-b border-border pb-3 sm:flex sm:flex-wrap">
      {links.map(([href, label]) => {
        const current = pathname === href ? "page" : pathname.startsWith(href + "/") ? "location" : undefined;
        return (
          <Link key={href} href={href} aria-current={current}
            className="flex min-h-11 items-center justify-center rounded-md px-2 text-center font-semibold text-primary hover:bg-card aria-[current]:bg-primary aria-[current]:text-primary-foreground aria-[current]:underline sm:px-3">
            {label}
          </Link>
        );
      })}
      <form action={signOut} className="col-span-3 justify-self-end sm:ml-auto">
        <button className="min-h-11 cursor-pointer rounded-md px-3 font-semibold text-primary hover:bg-card" type="submit">Đăng xuất</button>
      </form>
    </nav>
  );
}
