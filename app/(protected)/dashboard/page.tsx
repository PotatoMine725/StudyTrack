import type { Metadata } from "next";
import { loadOwnProfile } from "@/features/profile/profile";

export const metadata: Metadata = { title: "Tổng quan" };

export default async function Dashboard() {
  const profile = await loadOwnProfile();

  return (
    <div>
      <h1 className="text-3xl font-bold tracking-tight">{profile ? `Xin chào, ${profile.full_name}` : "Tổng quan"}</h1>
      {!profile && <p role="alert" className="mt-4 text-muted-foreground">Không thể tải hồ sơ. Vui lòng tải lại trang.</p>}
    </div>
  );
}
