import { describe, expect, it } from "vitest";
import { displayNameSchema, initialDisplayName } from "../../features/profile/name";

describe("display name", () => {
  it("trims and preserves Vietnamese text", () => {
    expect(initialDisplayName("  Nguyễn Minh  ")).toBe("Nguyễn Minh");
  });

  it.each([null, "\t\n", "x".repeat(101)])("uses the default for invalid metadata", (value) => {
    expect(initialDisplayName(value)).toBe("Sinh viên");
  });

  it("matches the PostgreSQL character limit for supplementary characters", () => {
    expect(displayNameSchema.safeParse("😀".repeat(100)).success).toBe(true);
    expect(displayNameSchema.safeParse("😀".repeat(101)).success).toBe(false);
  });
});
