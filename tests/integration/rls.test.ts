import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { deadlineInput, parseDeadline } from "../../lib/time/academic-time";
import { getLocalSupabase, localSql } from "../support/local-supabase";

type Local = ReturnType<typeof getLocalSupabase>;
type Client = ReturnType<Local["client"]>;
type User = Awaited<ReturnType<Local["createUser"]>>;
type Identity = User & { client: Client };
type Payload = Record<string, string | number | boolean | null>;

const dates = { start_date: "2026-12-01", end_date: "2026-12-31" };
const slot = { day_of_week: 1, start_time: "08:00", end_time: "09:00" };
const tables = ["profiles", "semesters", "courses", "assignments", "class_schedules"] as const;

function result<T>(response: { data: T; error: { code?: string } | null }): NonNullable<T> {
  if (response.error) throw new Error(`Expected success (${response.error.code ?? "unknown"}).`);
  if (response.data == null) throw new Error("Expected a response body.");
  return response.data;
}

async function insert(client: Client, table: string, payload: Payload): Promise<string> {
  return result(await client.from(table).insert(payload).select("id").single()).id;
}

async function semester(identity: Identity, name = "Học kỳ mẫu"): Promise<string> {
  return result(await identity.client.rpc("create_semester", {
    p_name: name, p_start_date: dates.start_date, p_end_date: dates.end_date,
  }));
}

async function selectActive(identity: Identity) {
  return result(await identity.client.from("semesters").select("id").eq("is_active", true)).map((row) => row.id);
}

async function activate(identity: Identity, id: string) {
  return identity.client.rpc("activate_semester", { p_semester_id: id });
}

describe("isolated Supabase Data API", () => {
  let local: Local;
  let a: Identity;
  let b: Identity;
  let anon: Client;
  const users: User[] = [];
  let academic: Record<string, { aId: string; aPayload: Payload; bPayload: Payload; edit: Payload }>;

  async function identity() {
    const user = await local.createUser();
    users.push(user);
    const client = local.client();
    const { error } = await client.auth.signInWithPassword({ email: user.email, password: user.password });
    if (error) throw new Error(`Local fixture sign-in failed (${error.code ?? "unknown"}).`);
    await insert(client, "profiles", { id: user.id, full_name: "Sinh viên thử nghiệm" });
    return { ...user, client };
  }

  beforeAll(async () => {
    local = getLocalSupabase();
    a = await identity();
    b = await identity();
    anon = local.client();
    const aSemester = await semester(a);
    const bSemester = await semester(b);
    const aCourse = await insert(a.client, "courses", { owner_id: a.id, semester_id: aSemester, name: "Môn học A" });
    const bCourse = await insert(b.client, "courses", { owner_id: b.id, semester_id: bSemester, name: "Môn học B" });
    const aAssignment = await insert(a.client, "assignments", { owner_id: a.id, course_id: aCourse, title: "Bài tập A" });
    const aSlot = await insert(a.client, "class_schedules", { owner_id: a.id, course_id: aCourse, ...slot });
    academic = {
      semesters: { aId: aSemester, aPayload: { name: "Bổ sung", ...dates }, bPayload: { name: "Bổ sung", ...dates }, edit: { name: "Đã sửa" } },
      courses: { aId: aCourse, aPayload: { semester_id: aSemester, name: "Môn bổ sung" }, bPayload: { semester_id: bSemester, name: "Môn bổ sung" }, edit: { credits: 3 } },
      assignments: { aId: aAssignment, aPayload: { course_id: aCourse, title: "Bài bổ sung" }, bPayload: { course_id: bCourse, title: "Bài bổ sung" }, edit: { status: "COMPLETED" } },
      class_schedules: { aId: aSlot, aPayload: { course_id: aCourse, ...slot }, bPayload: { course_id: bCourse, ...slot }, edit: { location: "Phòng 2" } },
    };
  }, 30_000);

  afterAll(async () => {
    for (const user of users) await local.removeUser(user.id);
  }, 30_000);

  it.each(tables)("%s protects A's row and rejects every guest operation", async (table) => {
    const isProfile = table === "profiles";
    const row = academic[table];
    const id = isProfile ? a.id : row.aId;
    const edit = isProfile ? { full_name: "Tên đã sửa" } : row.edit;
    const newRow: Payload = isProfile ? { id: a.id, full_name: "Khách" } : { owner_id: a.id, ...row.aPayload };

    const before = result(await a.client.from(table).select().eq("id", id).single());
    expect(result(await b.client.from(table).select().eq("id", id))).toEqual([]);
    expect(result(await b.client.from(table).update(edit).eq("id", id).select())).toEqual([]);
    const foreignDelete = await b.client.from(table).delete().eq("id", id).select();
    if (isProfile) expect(foreignDelete.error?.code).toBe("42501");
    else expect(result(foreignDelete)).toEqual([]);

    for (const response of await Promise.all([
      anon.from(table).select().eq("id", id), anon.from(table).insert(newRow),
      anon.from(table).update(edit).eq("id", id), anon.from(table).delete().eq("id", id),
    ])) expect(response.error?.code).toBe("42501");

    expect(result(await a.client.from(table).select().eq("id", id).single())).toEqual(before);
  });

  it.each(tables.slice(1))("%s allows both owners to CRUD and enforces protected columns", async (table) => {
    const row = academic[table];
    for (const [identity, payload] of [[a, row.aPayload], [b, row.bPayload]] as const) {
      const id = await insert(identity.client, table, { owner_id: identity.id, ...payload });
      const updated = result(await identity.client.from(table).update(row.edit).eq("id", id).select().single());
      expect(updated).toMatchObject(row.edit);
      for (const change of [{ id: randomUUID() }, { owner_id: a.id }, { updated_at: "2026-01-01T00:00:00Z" }]) {
        expect((await identity.client.from(table).update(change).eq("id", id)).error?.code).toBe("42501");
      }
      expect((await identity.client.from(table).insert({ id: randomUUID(), owner_id: identity.id, ...payload })).error?.code).toBe("42501");
      expect(result(await identity.client.from(table).delete().eq("id", id).select("id"))).toEqual([{ id }]);
    }
    expect((await b.client.from(table).insert({ owner_id: a.id, ...row.aPayload })).error?.code).toBe("42501");
  });

  it.each(["courses", "assignments", "class_schedules"])("%s rejects an owned row linked to A's parent", async (table) => {
    const row = academic[table];
    const parent = table === "courses" ? "semester_id" : "course_id";
    expect((await b.client.from(table).insert({ owner_id: b.id, ...row.aPayload })).error?.code).toBe("23503");
    const id = await insert(b.client, table, { owner_id: b.id, ...row.bPayload });
    expect((await b.client.from(table).update({ [parent]: row.aPayload[parent] }).eq("id", id)).error?.code).toBe("42501");
    expect(result(await b.client.from(table).select(parent).eq("id", id).single())).toMatchObject({ [parent]: row.bPayload[parent] });
    expect(result(await a.client.from(table).select("id").eq("id", row.aId).single()).id).toBe(row.aId);
  });

  it("profiles allow own display-name updates and forbid spoof, delete, and identifier writes", async () => {
    for (const identity of [a, b]) {
      const full_name = "Tên hiển thị mới";
      expect(result(await identity.client.from("profiles").update({ full_name }).eq("id", identity.id).select("full_name").single())).toEqual({ full_name });
      expect((await identity.client.from("profiles").delete().eq("id", identity.id)).error?.code).toBe("42501");
      expect((await identity.client.from("profiles").update({ id: randomUUID() }).eq("id", identity.id)).error?.code).toBe("42501");
    }
    expect((await b.client.from("profiles").insert({ id: a.id, full_name: "Tên khác" })).error?.code).toBe("42501");
  });

  it("enforces invalid domain values and restricted parent deletes at the database", async () => {
    const invalid = [
      ["semesters", { ...dates, name: "\t" }],
      ["semesters", { ...dates, name: "Ngày sai", end_date: "2026-11-30" }],
      ["semesters", { ...dates, name: "Ngày vô hạn", end_date: "infinity" }],
      ["courses", { ...academic.courses.aPayload, credits: 31 }],
      ["assignments", { ...academic.assignments.aPayload, status: "OVERDUE" }],
      ["assignments", { ...academic.assignments.aPayload, priority: "URGENT" }],
      ["assignments", { ...academic.assignments.aPayload, deadline: "infinity" }],
      ["assignments", { ...academic.assignments.aPayload, description: "x".repeat(4001) }],
      ["class_schedules", { ...academic.class_schedules.aPayload, day_of_week: 0 }],
      ["class_schedules", { ...academic.class_schedules.aPayload, end_time: "08:00" }],
      ["class_schedules", { ...academic.class_schedules.aPayload, end_time: "24:00" }],
    ] as const;
    for (const [table, payload] of invalid) {
      expect((await a.client.from(table).insert({ owner_id: a.id, ...payload })).error?.code).toBe("23514");
    }
    expect((await a.client.from("assignments").insert({ owner_id: a.id, ...academic.assignments.aPayload, title: null })).error?.code).toBe("23502");
    expect((await a.client.from("assignments").insert({ owner_id: a.id, ...academic.assignments.aPayload, title: "x".repeat(201) })).error?.code).toBe("22001");
    for (const table of ["semesters", "courses"]) {
      expect((await a.client.from(table).delete().eq("id", academic[table].aId)).error?.code).toBe("23503");
      expect(result(await a.client.from(table).select("id").eq("id", academic[table].aId).single()).id).toBe(academic[table].aId);
    }
  });

  it("blocks signup and anonymous identities at Auth and denies guest RPCs", async () => {
    const signup = await anon.auth.signUp({ email: `signup-${randomUUID()}@example.test`, password: randomUUID() });
    expect(signup.error?.code).toBe("signup_disabled");
    expect((await anon.auth.signInAnonymously()).error?.code).toBe("anonymous_provider_disabled");
    expect((await activate({ ...a, client: anon }, academic.semesters.aId)).error).not.toBeNull();
    expect((await anon.rpc("create_semester", { p_name: "Khách", p_start_date: dates.start_date, p_end_date: dates.end_date })).error).not.toBeNull();
  });

  it("serializes concurrent first creates, supports idempotent switches and enforces unique active status", async () => {
    const fresh = await identity();
    const ids = await Promise.all([semester(fresh, "Học kỳ 1"), semester(fresh, "Học kỳ 2")]);
    expect(new Set(ids).size).toBe(2);
    const [initialActive] = await selectActive(fresh);
    expect(ids).toContain(initialActive);
    expect(await selectActive(fresh)).toHaveLength(1);
    const inactive = ids.find((id) => id !== initialActive);
    expect(inactive).toBeDefined();
    expect((await fresh.client.from("semesters").update({ is_active: true }).eq("id", inactive)).error?.code).toBe("23505");
    for (const switched of await Promise.all(ids.map((id) => activate(fresh, id)))) result(switched);
    expect(await selectActive(fresh)).toHaveLength(1);
    result(await activate(fresh, ids[0]));
    result(await activate(fresh, ids[0]));
    expect(await selectActive(fresh)).toEqual([ids[0]]);
    expect(await selectActive(a)).toEqual([academic.semesters.aId]);
    const bActive = await selectActive(b);
    expect((await activate(fresh, bActive[0])).error?.code).toBe("P0002");
    expect(await selectActive(fresh)).toEqual([ids[0]]);
    expect(await selectActive(b)).toEqual(bActive);
  });

  it("uses the committed row order when switching races target deletion", async () => {
    const previous = await semester(a, "Đang chọn");
    const target = await semester(a, "Mục tiêu");
    result(await activate(a, previous));
    const [switched, deleted] = await Promise.all([
      activate(a, target), a.client.from("semesters").delete().eq("id", target).select("id"),
    ]);
    expect(result(deleted)).toEqual([{ id: target }]);
    if (switched.error) {
      expect(switched.error.code).toBe("P0002");
      expect(await selectActive(a)).toEqual([previous]);
    } else {
      expect(await selectActive(a)).toEqual([]);
    }
    result(await activate(a, previous));
    expect((await activate(a, target)).error?.code).toBe("P0002");
    expect(await selectActive(a)).toEqual([previous]);
    const nextTarget = await semester(a, "Mục tiêu mới");
    result(await activate(a, nextTarget));
    result(await a.client.from("semesters").delete().eq("id", nextTarget).select("id"));
    expect(await selectActive(a)).toEqual([]);
    await semester(a, "Học kỳ tiếp theo");
    expect(await selectActive(a)).toEqual([]);
  });

  it("checks RLS and least privilege from catalog metadata", () => {
    expect(localSql(`select count(*) from pg_class c join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public' and c.relkind = 'r' and c.relrowsecurity
      and c.relname in ('profiles','semesters','courses','assignments','class_schedules');`)).toBe("5");
    expect(localSql(`select count(*) from pg_policies where schemaname = 'public'
      and roles = array['authenticated']::name[];`)).toBe("19");
    expect(localSql(`select count(*) from pg_class c join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public' and c.relkind = 'r' and
      (has_table_privilege('anon', c.oid, 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER')
       or has_table_privilege('authenticated', c.oid, 'TRUNCATE,REFERENCES,TRIGGER'));`)).toBe("0");
    expect(localSql(`select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
      where n.nspname = 'public' and p.proname in ('create_semester','activate_semester') and not p.prosecdef
      and has_function_privilege('authenticated', p.oid, 'EXECUTE')
      and not has_function_privilege('anon', p.oid, 'EXECUTE');`)).toBe("2");
    expect(localSql("select to_regclass('public.notes') is null;")).toBe("t");
  });

  it("round-trips the full four-digit local deadline range through PostgreSQL and the Data API", async () => {
    for (const localDeadline of ["0001-01-01T00:00:00.000", "2026-12-25T00:00:00.123", "9999-12-31T23:59:59.999"]) {
      const deadline = parseDeadline(localDeadline);
      expect(deadline).not.toBeNull();
      const row = result(await a.client.from("assignments").insert({
        ...academic.assignments.aPayload, owner_id: a.id, deadline,
      }).select("deadline").single());
      expect(deadlineInput(row.deadline)).toBe(localDeadline);
    }
  });
});
