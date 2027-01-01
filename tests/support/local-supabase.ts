import { execFileSync, execSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

// Named test stacks use the alternate local ports and a dedicated Docker volume.
const testStack = process.env.STUDYTRACK_TEST_STACK ??
  (process.env.STUDYTRACK_ISOLATED_STACK === "1" ? "phase4" : undefined);
if (testStack !== undefined && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(testStack)) {
  throw new Error("STUDYTRACK_TEST_STACK must be a lowercase name with letters, digits or hyphens.");
}
const statusCommand = testStack
  ? `supabase status --workdir .npm-cache/${testStack}-local --output json`
  : "supabase status --output json";
const container = testStack ? `supabase_db_studytrack-${testStack}` : "supabase_db_studytrack";

export function getLocalSupabase() {
  let status: { API_URL?: string; PUBLISHABLE_KEY?: string; SECRET_KEY?: string };
  try {
    status = JSON.parse(execSync(statusCommand, {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
      env: { ...process.env, SUPABASE_TELEMETRY_DISABLED: "1" },
    }));
  } catch {
    throw new Error("Start the local StudyTrack Supabase stack before running these tests.");
  }

  const url = testStack ? "http://127.0.0.1:45421" : "http://127.0.0.1:54421";
  if (status.API_URL !== url || !status.PUBLISHABLE_KEY?.startsWith("sb_publishable_") ||
      !status.SECRET_KEY?.startsWith("sb_secret_")) {
    throw new Error(`Expected the isolated StudyTrack Supabase stack at ${url}.`);
  }

  const options = { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } };
  const publishableKey = status.PUBLISHABLE_KEY;
  const admin = createClient(url, status.SECRET_KEY, options);

  return {
    url,
    publishableKey,
    client: () => createClient(url, publishableKey, options),
    async createUser(fullName?: string) {
      const email = `studytrack-${randomUUID()}@example.test`;
      const password = randomUUID();
      const { data, error } = await admin.auth.admin.createUser({
        email, password, email_confirm: true, user_metadata: { full_name: fullName },
      });
      if (error || !data.user) throw new Error(`Local fixture creation failed (${error?.code ?? "unknown"}).`);
      return { id: data.user.id, email, password };
    },
    async removeUser(id: string) {
      if (!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)) {
        throw new Error("Expected a fixture user UUID.");
      }
      localSql(`begin;
        delete from public.class_schedules where owner_id = '${id}';
        delete from public.assignments where owner_id = '${id}';
        delete from public.courses where owner_id = '${id}';
        delete from public.semesters where owner_id = '${id}';
        delete from public.profiles where id = '${id}';
      commit;`);
      const { error } = await admin.auth.admin.deleteUser(id);
      if (error) throw new Error(`Local fixture cleanup failed (${error.code ?? "unknown"}).`);
    },
  };
}

export function localSql(sql: string) {
  return execFileSync("docker", [
    "exec", "-i", container, "psql", "-XAtq", "-v", "ON_ERROR_STOP=1", "-U", "postgres", "-d", "postgres",
  ], { input: sql, encoding: "utf8" }).trim();
}
