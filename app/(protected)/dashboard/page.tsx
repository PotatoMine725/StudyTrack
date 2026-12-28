import type { Metadata } from "next";
import Link from "next/link";
import { SemesterPrompt } from "@/features/academic/list";
import { ensureOwnProfile } from "@/features/profile/profile";
import { activeSemester } from "@/features/semesters/queries";
import { requireStudent } from "@/lib/auth/student";

export const metadata: Metadata = { title: "Tổng quan" };

export default async function Dashboard() {
  const session = await requireStudent();
  const [profile, semester] = await Promise.all([ensureOwnProfile(session), activeSemester(session)]);

  return (
    <div className="grid gap-4">
      <h1 className="text-3xl font-bold tracking-tight">{profile ? `Xin chào, ${profile.full_name}` : "Tổng quan"}</h1>
      {!profile && <p role="alert" className="text-muted-foreground">Không thể tải hồ sơ. Vui lòng tải lại trang.</p>}
      {semester.error ? <p role="alert">Không thể tải học kỳ hiện hành.</p> : semester.data ? (
        <p className="break-words text-muted-foreground">Học kỳ hiện hành:{" "}
          <Link className="font-semibold text-primary underline" href={`/semesters/${semester.data.id}`}>{semester.data.name}</Link>
        </p>
      ) : <SemesterPrompt />}
    </div>
  );
}
