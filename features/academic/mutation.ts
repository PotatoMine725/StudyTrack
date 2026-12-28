import "server-only";

import type { ZodError } from "zod";

export type ActionResult = { ok: boolean; message: string };
export type AcademicAction = (previous: ActionResult | null, form: FormData) => Promise<ActionResult>;

export const unavailable: ActionResult = { ok: false, message: "Mục này không còn khả dụng." };
export const saveFailed: ActionResult = { ok: false, message: "Không thể lưu thay đổi. Vui lòng thử lại." };
export const saved: ActionResult = { ok: true, message: "Đã lưu thay đổi." };

export function invalidForm(error: ZodError): ActionResult {
  return { ok: false, message: error.issues[0].message };
}
