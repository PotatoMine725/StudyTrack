"use client";

import { startTransition, useActionState, useRef, useState, type ReactNode, type SubmitEvent } from "react";
import type { AcademicAction } from "./mutation";

export function AcademicForm({ action, label, children }: {
  action: AcademicAction;
  label: string;
  children?: ReactNode;
}) {
  const [result, submit, pending] = useActionState(action, null);

  function submitForm(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    // Keep user input available when server validation rejects the submission.
    startTransition(() => submit(values));
  }

  return (
    <form action={submit} onSubmit={submitForm} className="grid gap-4">
      <fieldset disabled={pending} className="grid min-w-0 gap-4">
        {children}
        <button className="form-button justify-self-start" type="submit">{pending ? "Đang lưu…" : label}</button>
      </fieldset>
      {!pending && result && (
        <p className={result.ok ? "text-sm text-primary" : "text-sm text-red-800"}
          role={result.ok ? "status" : "alert"}>{result.message}</p>
      )}
    </form>
  );
}

export function DeleteRecord({ action, label }: { action: AcademicAction; label: string }) {
  const [confirming, setConfirming] = useState(false);
  const [result, submit, pending] = useActionState(action, null);
  const trigger = useRef<HTMLButtonElement>(null);

  function cancel() {
    setConfirming(false);
    requestAnimationFrame(() => trigger.current?.focus());
  }

  return (
    <div className="border-t border-border pt-4">
      {confirming ? (
        <form action={submit} className="grid gap-3">
          <p>Xóa mục này vĩnh viễn?</p>
          <div className="flex flex-wrap gap-3">
            <button autoFocus className="min-h-11 rounded-lg border border-border px-4 font-semibold" type="button"
              disabled={pending} onClick={cancel}>Hủy</button>
            <button className="min-h-11 rounded-lg bg-red-800 px-4 font-semibold text-white" type="submit"
              disabled={pending}>{pending ? "Đang xóa…" : "Xác nhận xóa"}</button>
          </div>
          {!pending && result && <p role="alert" className="text-sm text-red-800">{result.message}</p>}
        </form>
      ) : (
        <button ref={trigger} className="min-h-11 font-semibold text-red-800 underline underline-offset-4" type="button"
          onClick={() => setConfirming(true)}>{label}</button>
      )}
    </div>
  );
}
