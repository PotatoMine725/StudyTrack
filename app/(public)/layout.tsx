import type { ReactNode } from "react";
import { Brand } from "@/components/visuals";

export default function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto max-w-6xl px-5 py-6 sm:px-8">
      <header><Brand /></header>
      <main id="noi-dung" tabIndex={-1} className="py-8 sm:py-16">{children}</main>
    </div>
  );
}
