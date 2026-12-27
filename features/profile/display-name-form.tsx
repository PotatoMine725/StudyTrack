"use client";

import { useActionState, useState } from "react";
import { saveDisplayName } from "./actions";

export function DisplayNameForm({ name }: { name: string }) {
  const [value, setValue] = useState(name);
  const [result, action, pending] = useActionState(saveDisplayName, null);

  return (
    <form action={action} className="grid gap-4">
      <label className="grid gap-1.5 font-medium">
        Tên hiển thị
        <input
          className="form-input"
          name="full_name"
          autoComplete="name"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          disabled={pending}
          required
        />
      </label>
      {!pending && result && <p role={result.ok ? "status" : "alert"} className="text-sm font-medium">{result.message}</p>}
      <button className="form-button" type="submit" disabled={pending}>{pending ? "Đang lưu…" : "Lưu tên"}</button>
    </form>
  );
}
