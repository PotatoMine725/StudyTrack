"use client";

import { useActionState } from "react";
import { signIn } from "./actions";

export function SignInForm() {
  const [error, action, pending] = useActionState(signIn, null);

  return (
    <form action={action} className="grid gap-4">
      <label className="grid gap-1.5 font-medium">
        Email
        <input className="form-input" type="email" name="email" autoComplete="username" maxLength={254} required />
      </label>
      <label className="grid gap-1.5 font-medium">
        Mật khẩu
        <input className="form-input" type="password" name="password" autoComplete="current-password" maxLength={256} required />
      </label>
      {error && <p role="alert" className="text-sm font-medium text-red-800">{error}</p>}
      <button className="form-button" type="submit" disabled={pending}>
        {pending ? "Đang đăng nhập…" : "Đăng nhập"}
      </button>
    </form>
  );
}
