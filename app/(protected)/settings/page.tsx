import type { Metadata } from "next";
import { Card } from "@/components/ui/card";
import { DisplayNameForm } from "@/features/profile/display-name-form";
import { loadOwnProfile } from "@/features/profile/profile";

export const metadata: Metadata = { title: "Hồ sơ" };

export default async function Settings() {
  const profile = await loadOwnProfile();

  return (
    <Card className="max-w-md px-5 sm:px-7">
      <h1 className="text-3xl font-bold tracking-tight">Hồ sơ</h1>
      {profile ? <DisplayNameForm name={profile.full_name} /> :
        <p role="alert" className="text-muted-foreground">Không thể tải hồ sơ. Vui lòng tải lại trang.</p>}
    </Card>
  );
}
