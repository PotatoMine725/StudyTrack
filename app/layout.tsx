import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "StudyTrack", template: "%s | StudyTrack" },
  description: "Quản lý học kỳ, bài tập và lịch học trong StudyTrack.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="vi">
      <body>
        <a className="sr-only focus:not-sr-only focus:absolute focus:z-10 focus:bg-card focus:p-3" href="#noi-dung">
          Đến nội dung chính
        </a>
        <header className="border-b border-border bg-card">
          <div className="mx-auto max-w-6xl px-5 py-4 sm:px-8">
            <Link className="inline-flex min-h-10 items-center gap-2 text-lg font-bold" href="/">
              <span aria-hidden="true" className="h-4 w-1.5 rounded-sm bg-primary" />
              StudyTrack
            </Link>
          </div>
        </header>
        <main id="noi-dung" tabIndex={-1}
          className="mx-auto max-w-6xl px-5 py-6 [overflow-wrap:anywhere] focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-ring sm:px-8 sm:py-12">
          {children}
        </main>
      </body>
    </html>
  );
}
