import type { Metadata } from "next";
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
        <a className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-card focus:p-3" href="#noi-dung">
          Đến nội dung chính
        </a>
        {children}
      </body>
    </html>
  );
}
