import { afterAll, expect, it, vi } from "vitest";
import { dashboardData } from "../../features/dashboard/queries";
import { parseDeadline } from "../../lib/time/academic-time";
import { getLocalSupabase } from "../support/local-supabase";

vi.mock("server-only", () => ({}));

const local = getLocalSupabase();
const users: string[] = [];
const now = Date.parse("2026-12-25T03:00:00Z");

afterAll(async () => {
  for (const id of users) await local.removeUser(id);
});

async function student() {
  const account = await local.createUser();
  users.push(account.id);
  const supabase = local.client();
  const { data, error } = await supabase.auth.signInWithPassword({ email: account.email, password: account.password });
  if (error || !data.user) throw new Error("Fixture login failed.");
  const user = data.user;
  await supabase.from("profiles").insert({ id: user.id, full_name: "Sinh viên mẫu" }).throwOnError();
  return { user, supabase };
}

async function semester({ supabase, user }: Awaited<ReturnType<typeof student>>) {
  const { data: id } = await supabase.rpc("create_semester", {
    p_name: "Học kỳ mẫu", p_start_date: "2026-12-23", p_end_date: "2026-12-26",
  }).throwOnError();
  const { data: courses } = await supabase.from("courses").insert(["Toán", "Lý"].map(name =>
    ({ name, owner_id: user.id, semester_id: id }))).select("id").throwOnError();
  return { id, courses };
}

it("AC-10, AC-16 • counts the selected semester, orders lists and paginates past the API cap", async () => {
  const a = await student();
  const b = await student();
  const selected = await semester(a);
  for (const session of [a, b]) {
    const other = await semester(session);
    await session.supabase.from("assignments").insert({
      title: "Ngoài phạm vi", course_id: other.courses[0].id, owner_id: session.user.id, deadline: new Date(now).toISOString(),
    }).throwOnError();
  }

  const read = (page = 1) => dashboardData(a, selected.id, now, page);
  expect(await read()).toMatchObject({ courses: 2, pending: 0, completed: 0, progress: 0, overdue: 0 });
  const deadlines = ["2026-12-25T09:00", "2026-12-25T12:00", "2026-12-26T09:00", "2026-12-26T10:00",
    "2026-12-31T23:59", "2027-01-01T00:00", null];
  const rows = deadlines.map((deadline, index) => ({
    owner_id: a.user.id, course_id: selected.courses[index % 2].id, title: "ABCDEFG"[index],
    deadline: deadline && parseDeadline(deadline), status: index === 1 ? "IN_PROGRESS" : index === 3 ? "COMPLETED" : "TODO",
  }));
  await a.supabase.from("assignments").insert(rows.reverse()).throwOnError();
  const first = await read();
  expect(first).toMatchObject({ courses: 2, pending: 6, completed: 1, upcoming: 3, overdue: 1, unscheduled: 1, progress: 14 });
  expect(first.workload.map(day => day.count)).toEqual([2, 1, 0, 0, 0, 0, 1]);
  expect(first.upcomingTasks.map(task => task.title)).toEqual(["B", "C", "E"]);
  expect(first.overdueTasks.map(task => task.title)).toEqual(["A"]);

  await a.supabase.from("assignments").update({ status: "COMPLETED" }).eq("title", "B").throwOnError();
  const second = await read();
  expect(second).toMatchObject({ pending: 5, completed: 2, upcoming: 2, progress: 29 });
  expect(second.workload.map(day => day.count)).toEqual([1, 1, 0, 0, 0, 0, 1]);

  const extra = Array.from({ length: 1010 }, (_, index) => ({
    title: "Mẫu " + index, course_id: selected.courses[0].id, owner_id: a.user.id,
    deadline: new Date(now + (index < 1001 ? 0 : 1)).toISOString(),
  }));
  await a.supabase.from("assignments").insert(extra).throwOnError();
  const large = await read();
  expect(large).toMatchObject({ pending: 1015, overdue: 1002, upcoming: 11 });
  expect(large.workload[0].count).toBe(1011);
  expect(large.upcomingTasks).toHaveLength(5);
  expect(large.overdueTasks).toHaveLength(5);
  expect((await read(201)).overdueTasks).toHaveLength(2);
  const ids = large.upcomingTasks.map(task => task.id);
  expect(ids).toEqual([...ids].sort());
}, 30_000);
