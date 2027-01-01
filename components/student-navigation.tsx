"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef } from "react";
import { signOut } from "@/features/auth/actions";
import { Brand, Icon } from "./visuals";

const links = [
  ["dashboard", "Tổng quan"],
  ["calendar", "Lịch tuần"],
  ["courses", "Môn học"],
  ["assignments", "Bài tập"],
  ["semesters", "Học kỳ"],
  ["settings", "Hồ sơ"],
] as const;

export function StudentNavigation() {
  const pathname = usePathname();
  const drawer = useRef<HTMLDialogElement>(null);
  const close = () => drawer.current?.close();
  const navigation = (
    <nav aria-label="Điều hướng học tập" className="student-nav">
      {links.map(([route, label]) => {
        const href = "/" + route;
        const current = pathname === href ? "page" : pathname.startsWith(href + "/") ? "location" : undefined;
        return (
          <Link key={route} href={href} aria-current={current} onClick={close}>
            <Icon name={route === "settings" ? "profile" : route} />{label}
          </Link>
        );
      })}
      <form action={signOut}>
        <button type="submit"><Icon name="logout" />Đăng xuất</button>
      </form>
    </nav>
  );

  return (
    <>
      <aside className="sidebar hidden lg:flex"><Brand />{navigation}</aside>
      <header className="flex items-center justify-between px-4 pt-4 lg:hidden">
        <Brand />
        <button className="grid size-11 place-items-center" aria-label="Mở menu" aria-haspopup="dialog"
          onClick={() => drawer.current?.showModal()}><Icon name="menu" /></button>
      </header>
      <dialog ref={drawer} aria-label="Menu" onClick={event => {
        if (event.target === event.currentTarget) close();
      }}>
        <div className="sidebar flex">
          <div className="flex items-center justify-between">
            <Brand />
            <button className="grid size-11 place-items-center" aria-label="Đóng menu" onClick={close}>
              <Icon name="close" />
            </button>
          </div>
          {navigation}
        </div>
      </dialog>
    </>
  );
}
