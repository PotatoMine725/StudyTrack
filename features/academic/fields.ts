import { z } from "zod";

export const recordId = z.uuid({ error: "Mục này không còn khả dụng." });

export function requiredText(label: string, limit: number) {
  return z.string({ error: `Nhập ${label}.` }).trim()
    .refine((value) => value.length > 0 && [...value].length <= limit && !value.includes("\0"), {
      error: `Nhập ${label} từ 1 đến ${limit} ký tự.`,
    });
}

export function optionalText(label: string, limit: number) {
  return z.string().trim()
    .refine((value) => [...value].length <= limit && !value.includes("\0"), {
      error: `${label} phải có tối đa ${limit} ký tự.`,
    })
    .transform((value) => value || null);
}

export function formFields(form: FormData, names: readonly string[]) {
  return Object.fromEntries(names.map((name) => [name, form.get(name) ?? undefined]));
}
