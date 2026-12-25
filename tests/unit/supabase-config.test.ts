import { describe, expect, it } from "vitest";
import { parseSupabaseConfig } from "../../lib/supabase/config";

const url = "http://127.0.0.1:54321";
const publishableKey = "sb_publishable_fixture";

describe("Supabase public configuration", () => {
  it("accepts a local API URL and publishable key", () => {
    expect(parseSupabaseConfig(url, publishableKey)).toEqual({ url, publishableKey });
  });

  it.each([undefined, "", "javascript:alert(0)", "not a URL"])("rejects malformed URL %s", (input) => {
    expect(() => parseSupabaseConfig(input, publishableKey)).toThrow("NEXT_PUBLIC_SUPABASE_URL");
  });

  it.each([undefined, "", "sb_publishable_", "sb_secret_fixture"])("rejects non-publishable key %s", (input) => {
    expect(() => parseSupabaseConfig(url, input)).toThrow("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY");
  });

  it("keeps rejected values out of configuration errors", () => {
    const rejectedValue = "private-fixture-value";
    expect(() => parseSupabaseConfig(url, rejectedValue)).toThrow(/^Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY to valid public Supabase values\.$/);
  });
});
