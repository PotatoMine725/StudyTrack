import { z } from "zod";

export const displayNameSchema = z.string().trim().refine((name) => {
  const length = Array.from(name).length;
  return length > 0 && length <= 100;
});

export function initialDisplayName(metadataName: unknown) {
  const result = displayNameSchema.safeParse(metadataName);
  return result.success ? result.data : "Sinh viên";
}
