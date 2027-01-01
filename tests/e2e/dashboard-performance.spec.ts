import { expect, test, type Page } from "@playwright/test";
import { getLocalSupabase } from "../support/local-supabase";

type Local = ReturnType<typeof getLocalSupabase>;
type Account = Awaited<ReturnType<Local["createUser"]>>;

async function openDashboard(page: Page, account: Account, name: string) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(account.email);
  await page.getByLabel("Mật khẩu").fill(account.password);
  await page.getByRole("button", { name: "Đăng nhập" }).click();
  await expect(page.getByRole("heading", { name: `Xin chào, ${name}` })).toBeVisible();
}

async function seed(local: Local, account: Account, semester: string, numberOfCourses: number) {
  const db = local.client();
  const result = await db.auth.signInWithPassword({ email: account.email, password: account.password });
  if (result.error) throw new Error("Không thể đăng nhập bằng tài khoản kiểm thử.");
  const { data: semesterId } = await db.rpc("create_semester", {
    p_name: semester, p_start_date: "2026-01-01", p_end_date: "2026-12-31",
  }).throwOnError();
  const { data: courses } = await db.from("courses").insert(Array.from({ length: numberOfCourses }, (_, i) => ({
    owner_id: account.id, semester_id: semesterId, name: `Môn mẫu ${i + 1}`,
  }))).select("id").throwOnError();
  return { db, courses };
}

test("AC-19 • warm production dashboard, bounded lists and account switching", async ({ page, browser, baseURL }) => {
  test.setTimeout(60_000);
  const local = getLocalSupabase();
  const accounts: Account[] = [];
  const otherContext = await browser.newContext({ baseURL });
  try {
    const a = await local.createUser("Tài khoản mẫu A");
    accounts.push(a);
    const b = await local.createUser("Tài khoản mẫu B");
    accounts.push(b);

    await openDashboard(page, a, "Tài khoản mẫu A");
    const { db, courses } = await seed(local, a, "Học kỳ mẫu A", 3);
    const now = Date.now();
    const deadlines = [new Date(now + 3_600_000).toISOString(), new Date(now - 86_400_000).toISOString(), null];
    function rows(count: number, prefix: string) {
      return Array.from({ length: count }, (_, i) => ({
        owner_id: a.id, course_id: courses[i % courses.length].id, title: `${prefix} ${i + 1}`,
        status: i % 5 === 0 ? "COMPLETED" : "TODO", deadline: deadlines[i % deadlines.length],
      }));
    }
    await db.from("assignments").insert(rows(45, "Bài mẫu A")).throwOnError();

    async function sample(label: string, count: number, repetitions: number) {
      await page.goto("/dashboard"); // Warmup outside the recorded samples.
      await expect(page.getByRole("region", { name: "Tiến độ học kỳ" })).toBeVisible();
      const times = [];
      for (let i = 0; i < repetitions; i++) {
        const response = await page.reload({ waitUntil: "domcontentloaded" });
        expect(response?.status()).toBe(200);
        expect(response?.headers()["cache-control"]).toContain("private");
        expect(response?.headers()["cache-control"]).toContain("no-store");
        await expect(page.getByRole("region", { name: "Tiến độ học kỳ" })).toBeVisible();
        const ms = await page.evaluate(() => {
          const navigation = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming;
          return Math.round(Math.max(navigation.domContentLoadedEventStart, performance.now()));
        });
        times.push(ms);
      }
      const sorted = [...times].sort((left, right) => left - right);
      const median = sorted[Math.floor(sorted.length / 2)];
      const max = sorted.at(-1)!;
      console.info(`AC-19 ${label} (${courses.length} courses, ${count} assignments) in ms: samples ${times.join(", ")}, median ${median}, max ${max}`);
      return max;
    }

    expect(await sample("demo", 45, 7)).toBeLessThan(3000);
    await expect(page.getByRole("region", { name: "Sắp đến hạn (12)" }).getByRole("link")).toHaveCount(5);
    await page.getByRole("button", { name: "Quá hạn (12)" }).click();
    await expect(page.getByRole("region", { name: "Quá hạn (12)" }).getByRole("link", { name: /^Bài mẫu A/ })).toHaveCount(5);

    await db.from("assignments").insert(rows(1_050, "Bài tải A")).throwOnError();
    await sample("over row cap", 1_095, 5);
    const stats = page.getByRole("region", { name: "Tiến độ học kỳ" });
    await expect(stats.getByText("876", { exact: true })).toBeVisible();
    await expect(stats.getByText("219", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Quá hạn (292)" }).click();
    const overdue = page.getByRole("region", { name: "Quá hạn (292)" });
    await expect(overdue.getByRole("link", { name: /^Bài (mẫu|tải) A/ })).toHaveCount(5);
    await overdue.getByRole("link", { name: "Trang sau" }).click();
    await expect(overdue.getByText("Trang 2")).toBeVisible();

    const other = await otherContext.newPage();
    await openDashboard(other, b, "Tài khoản mẫu B");
    const bFixture = await seed(local, b, "Học kỳ mẫu B", 1);
    await bFixture.db.from("assignments").insert({
      owner_id: b.id, course_id: bFixture.courses[0].id, title: "Bài chỉ tài khoản B", deadline: deadlines[1],
    }).throwOnError();
    await other.reload();
    await expect(other.getByRole("link", { name: "Bài chỉ tài khoản B" })).toBeVisible();
    await expect(other.getByText(/Học kỳ mẫu A|Bài (mẫu|tải) A/)).toHaveCount(0);
    await expect(page.getByText(/Học kỳ mẫu B|Bài chỉ tài khoản B/)).toHaveCount(0);

    await page.getByRole("button", { name: "Đăng xuất" }).click();
    await expect(page).toHaveURL(/\/login$/);
    await openDashboard(page, b, "Tài khoản mẫu B");
    await expect(page.getByRole("link", { name: "Bài chỉ tài khoản B" })).toBeVisible();
    await expect(page.getByText(/Học kỳ mẫu A|Bài (mẫu|tải) A/)).toHaveCount(0);
  } finally {
    await otherContext.close();
    for (const account of accounts) await local.removeUser(account.id);
  }
});
