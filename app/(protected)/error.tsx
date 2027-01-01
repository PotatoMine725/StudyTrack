"use client";

import { useRouter } from "next/navigation";
import { startTransition, useEffect, useRef } from "react";

export default function StudentPageError({ reset }: { reset: () => void }) {
  const router = useRouter();
  const message = useRef<HTMLParagraphElement>(null);

  useEffect(() => { message.current?.focus(); }, []);

  function retry() {
    startTransition(() => {
      router.refresh();
      reset();
    });
  }

  return (
    <div className="panel mx-auto grid max-w-lg gap-4">
      <h1 className="text-3xl font-bold tracking-tight">Không thể tải trang</h1>
      <p ref={message} tabIndex={-1} role="alert">Không thể tải dữ liệu học tập. Vui lòng thử lại.</p>
      <button className="form-button justify-self-start" type="button" onClick={retry}>Thử lại</button>
    </div>
  );
}
