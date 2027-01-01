import type { ReactNode } from "react";
import { StudentNavigation } from "@/components/student-navigation";
import { requireStudent } from "@/lib/auth/student";

export const dynamic = "force-dynamic";

export default async function StudentLayout({ children }: { children: ReactNode }) {
  await requireStudent();
  return (
    <>
      <StudentNavigation />
      <main id="noi-dung" tabIndex={-1} className="workspace">
        {children}
      </main>
    </>
  );
}
