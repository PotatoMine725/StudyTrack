"use client";

import { useActionState, useState, type ReactNode } from "react";
import { Icon } from "@/components/visuals";
import { changeAssignmentCompletion } from "@/features/assignments/actions";

export function CompleteTask({ id, title }: { id: string; title: string }) {
  const [result, submit, pending] = useActionState(changeAssignmentCompletion.bind(null, id, true), null);
  return (
    <form action={submit} className="contents">
      <button disabled={pending} aria-label={`Hoàn thành ${title}`} title="Đánh dấu hoàn thành"
        className="grid size-11 place-items-center rounded-full text-slate-500 hover:bg-violet-50 hover:text-primary disabled:opacity-50">
        <Icon name={pending ? "done" : "circle"} />
      </button>
      {!pending && result && !result.ok &&
        <p className="order-last col-span-full text-sm text-red-800" role="alert">{result.message}</p>}
    </form>
  );
}

export function DeadlineTabs({ upcoming, overdue, showLate, children }: {
  upcoming: number; overdue: number; showLate: boolean; children: [ReactNode, ReactNode];
}) {
  const [late, setLate] = useState(showLate);
  return (
    <>
      <div className="tabs" role="group" aria-label="Lọc hạn nộp">
        <button aria-pressed={!late} onClick={() => setLate(false)}>
          Sắp đến hạn <span>({upcoming})</span>
        </button>
        <button aria-pressed={late} onClick={() => setLate(true)}>
          Quá hạn <span>({overdue})</span>
        </button>
      </div>
      <div hidden={late}>{children[0]}</div>
      <div hidden={!late}>{children[1]}</div>
    </>
  );
}
