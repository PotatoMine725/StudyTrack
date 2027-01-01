import { expect, test, type Page } from "@playwright/test";
import { getLocalSupabase } from "../support/local-supabase";
import { academicDate, addDays } from "../../lib/time/academic-time";
import { calendarWeek } from "../../features/calendar/week";

type Local = ReturnType<typeof getLocalSupabase>;
let local: Local;
let account: Awaited<ReturnType<Local["createUser"]>>;
test.use({ timezoneId: "America/Los_Angeles", viewport: { width: 1280, height: 900 } });

test.beforeEach(async () => {
  local = getLocalSupabase();
  account = await local.createUser();
});

test.afterEach(async () => {
  if (account) await local.removeUser(account.id);
});

async function signIn(page: Page) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(account.email);
  await page.getByLabel("Mật khẩu").fill(account.password);
  await page.getByRole("button", { name: "Đăng nhập", exact: true }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Xin chào, Sinh viên");
  const db = local.client();
  const { error } = await db.auth.signInWithPassword({ email: account.email, password: account.password });
  expect(error?.code).toBeUndefined();
  return db;
}

async function fixture(db: ReturnType<Local["client"]>, name: string) {
  const { data: semester } = await db.rpc("create_semester", {
    p_name: name, p_start_date: "2026-12-23", p_end_date: "2026-12-26",
  }).throwOnError();
  const { data: course } = await db.from("courses").insert({
    semester_id: semester, owner_id: account.id, name: "Môn " + name,
  }).select("id").single().throwOnError();
  return { semester, course: course.id };
}

test("AC-08, AC-09, AC-16 • schedule CRUD, semester boundaries and local deadline days", async ({ page }) => {
  test.setTimeout(60_000);
  const guest = await page.request.get("/calendar", { maxRedirects: 0 });
  expect(guest.status()).toBe(307);
  expect(guest.headers()["cache-control"]).toContain("no-store");
  const db = await signIn(page);
  const first = await fixture(db, "Học kỳ A");
  const second = await fixture(db, "Học kỳ B");
  await db.from("class_schedules").insert([
    { course_id: first.course, day_of_week: 1, location: "Ngoài kỳ thứ Hai" },
    { course_id: first.course, day_of_week: 3, location: "Phòng trùng" },
    { course_id: first.course, day_of_week: 6, location: "Cuối kỳ thứ Bảy" },
    { course_id: first.course, day_of_week: 7, location: "Ngoài kỳ Chủ nhật" },
    { course_id: second.course, day_of_week: 3, location: "Phòng học kỳ B" },
  ].map(slot => ({ ...slot, owner_id: account.id, start_time: "08:00", end_time: "09:00" }))).throwOnError();
  await db.from("assignments").insert([
    { course_id: first.course, title: "Bài lúc nửa đêm", deadline: "2026-12-24T17:00:00Z", status: "COMPLETED" },
    { course_id: first.course, title: "Bài sau học kỳ", deadline: "2026-12-26T17:00:00Z" },
    { course_id: first.course, title: "Bài không có hạn", deadline: null },
    { course_id: second.course, title: "Bài học kỳ B", deadline: "2026-12-24T17:00:00Z" },
  ].map(task => ({ status: "TODO", ...task, owner_id: account.id }))).throwOnError();

  const weekUrl = "/calendar?week=2026-12-21";
  await page.goto(weekUrl);
  const privateResponse = await page.reload();
  expect(privateResponse?.headers()["cache-control"]).toContain("no-store");
  const grid = page.getByRole("region", { name: "Lịch trong tuần" });
  const day = (date: string) => grid.getByRole("region", { name: date, exact: true });
  await expect(grid.getByRole("heading", { level: 2 })).toHaveText("21/12/2026 – 27/12/2026");
  await expect(day("21/12/2026").getByText("Trống")).toBeVisible();
  await expect(day("23/12/2026").getByText("Phòng trùng")).toBeVisible();
  await expect(day("25/12/2026").getByRole("link", { name: /Bài lúc nửa đêm/ })).toContainText("Hạn 00:00");
  await expect(day("25/12/2026").getByText("Đã hoàn thành")).toBeVisible();
  await expect(day("26/12/2026").getByText("Cuối kỳ thứ Bảy")).toBeVisible();
  await expect(day("27/12/2026").getByText("Bài sau học kỳ")).toBeVisible();
  await expect(grid.getByText(/Bài không có hạn|Ngoài kỳ|học kỳ B/i)).toHaveCount(0);

  await page.getByRole("link", { name: "Tuần trước" }).click();
  await expect(grid.getByRole("heading", { level: 2 })).toHaveText("14/12/2026 – 20/12/2026");
  await expect(grid.getByText("Phòng trùng")).toHaveCount(0);
  await page.getByRole("link", { name: "Tuần sau" }).click();
  await expect(grid.getByRole("heading", { level: 2 })).toHaveText("21/12/2026 – 27/12/2026");
  await page.getByRole("link", { name: "Tuần này" }).click();
  await expect(page).toHaveURL(/\/calendar$/);
  const today = academicDate(Date.now()).split("-").reverse().join("/");
  await expect(grid.getByRole("region", { name: today })).toContainText("Hôm nay");

  await page.goto(weekUrl);
  await page.getByLabel("Môn học của ca").selectOption(first.course);
  await page.getByLabel("Ngày học").selectOption("3");
  await page.getByLabel("Giờ bắt đầu").fill("08:15");
  await page.getByLabel("Giờ kết thúc").fill("08:00");
  await page.getByLabel("Địa điểm (tùy chọn)").fill("Phòng mới");
  await page.getByRole("button", { name: "Tạo ca học" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText("Giờ kết thúc phải sau giờ bắt đầu");
  await page.getByLabel("Giờ kết thúc").fill("09:15");
  await page.getByRole("button", { name: "Tạo ca học" }).click();
  await expect(page.getByRole("heading", { name: "Sửa ca học" })).toBeVisible();
  const slotUrl = page.url();

  await page.goto(weekUrl);
  await expect(day("23/12/2026").getByRole("link")).toHaveCount(2);
  await day("23/12/2026").getByRole("link", { name: /Phòng mới/ }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Sửa ca học" })).toBeVisible();
  await page.getByLabel("Ngày học").selectOption("5");
  await page.getByLabel("Địa điểm (tùy chọn)").fill("Phòng đã sửa");
  await page.getByRole("button", { name: "Lưu ca học" }).click();
  await expect(page.getByRole("status")).toHaveText("Đã lưu thay đổi.");
  const { data: stored } = await db.from("class_schedules").select("day_of_week, location")
    .eq("id", slotUrl.split("/").at(-1)).single().throwOnError();
  expect(stored).toEqual({ day_of_week: 5, location: "Phòng đã sửa" });
  await page.reload();
  await expect(page.getByLabel("Ngày học")).toHaveValue("5");
  await page.goto(weekUrl);
  await expect(day("25/12/2026").getByText("Phòng đã sửa")).toBeVisible();
  await expect(day("23/12/2026").getByRole("link")).toHaveCount(1);

  await page.goto(slotUrl);
  await page.getByRole("button", { name: "Xóa ca học" }).click();
  await page.getByRole("button", { name: "Hủy", exact: true }).click();
  await expect(page.getByLabel("Địa điểm (tùy chọn)")).toHaveValue("Phòng đã sửa");
  await page.getByRole("button", { name: "Xóa ca học" }).click();
  await page.getByRole("button", { name: "Xác nhận xóa" }).click();
  await expect(page).toHaveURL(/\/calendar$/);
  await page.goto(weekUrl);
  await expect(day("25/12/2026").getByText("Phòng đã sửa")).toHaveCount(0);
  await page.goto(slotUrl);
  await expect(page.getByRole("heading", { name: "Không tìm thấy trang" })).toBeVisible();

  await page.goto(`/semesters/${second.semester}`);
  await page.getByRole("button", { name: "Chọn làm học kỳ hiện hành" }).click();
  await expect(page.getByRole("link", { name: "Xem môn học" })).toBeVisible();
  await page.goto(weekUrl);
  await expect(day("23/12/2026").getByText("Phòng học kỳ B")).toBeVisible();
  await expect(day("25/12/2026").getByText("Bài học kỳ B")).toBeVisible();
  await expect(grid.getByText(/Bài lúc nửa đêm|Phòng trùng/)).toHaveCount(0);
  for (const width of [360, 390, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
});

test("AC-10, AC-16 • progress, risk and workload refresh after completing and reopening an assignment", async ({ page }) => {
  const db = await signIn(page);
  const progress = page.getByRole("progressbar", { name: "Tỷ lệ hoàn thành" });
  await expect(progress).toHaveAttribute("value", "0");
  await expect(page.getByRole("link", { name: "Tạo hoặc chọn học kỳ hiện hành" })).toBeVisible();
  const active = await fixture(db, "Kỳ hiện hành");
  const other = await fixture(db, "Kỳ khác");
  const now = Date.now();
  const soon = new Date(now + 3_600_000);
  const late = new Date(now - 48 * 3_600_000);
  const dueDate = academicDate(+soon);
  await db.from("assignments").insert([
    { course_id: active.course, title: "Bài sắp nộp", deadline: soon.toISOString() },
    { course_id: active.course, title: "Bài trễ", deadline: late.toISOString() },
    { course_id: active.course, title: "Bài chưa có ngày", deadline: null },
    { course_id: other.course, title: "Bài ngoài học kỳ", deadline: soon.toISOString() },
  ].map(task => ({ ...task, owner_id: account.id }))).throwOnError();

  await page.reload();
  const stats = page.getByRole("region", { name: "Tiến độ học kỳ" });
  const workload = page.getByRole("region", { name: "Khối lượng 7 ngày" });
  const dueDay = workload.locator(`li:has(time[datetime="${dueDate}"])`);
  const count = (label: string) => stats.getByText(label, { exact: true }).locator("+ dd");
  await expect(count("Môn học")).toHaveText("1");
  await expect(count("Bài chưa hoàn thành")).toHaveText("3");
  await expect(count("Bài chưa có hạn nộp")).toHaveText("1");
  await expect(workload.getByRole("listitem")).toHaveCount(7);
  await expect(workload.locator("time").last()).toHaveAttribute("datetime", addDays(academicDate(Date.now()), 6));
  await expect(dueDay).toContainText("1 bài tập");
  const upcoming = page.getByRole("region", { name: "Sắp đến hạn (1)" });
  await expect(upcoming.getByText("Rất gấp")).toBeVisible();
  await page.getByRole("button", { name: "Quá hạn (1)" }).click();
  await expect(page.getByRole("region", { name: "Quá hạn (1)" }).getByRole("link")).toHaveText("Bài trễ");
  await expect(page.getByText("Bài ngoài học kỳ")).toHaveCount(0);
  await page.getByRole("button", { name: "Sắp đến hạn (1)" }).click();
  await upcoming.getByRole("link", { name: "Bài sắp nộp" }).click();
  const taskUrl = page.url();
  await page.getByRole("button", { name: "Đánh dấu hoàn thành" }).click();
  await expect(page.getByRole("button", { name: "Mở lại bài tập" })).toBeVisible();
  await page.getByRole("link", { name: "Tổng quan" }).click();
  await expect(progress).toHaveAttribute("value", "33");
  await expect(count("Bài đã hoàn thành")).toHaveText("1");
  await expect(dueDay).toContainText("0 bài tập");
  await expect(page.getByRole("button", { name: "Sắp đến hạn (0)" })).toBeVisible();
  await page.reload();
  await expect(progress).toHaveAttribute("value", "33");
  await page.goto(taskUrl);
  await page.getByRole("button", { name: "Mở lại bài tập" }).click();
  await expect(page.getByRole("button", { name: "Đánh dấu hoàn thành" })).toBeVisible();
  await page.getByRole("link", { name: "Tổng quan" }).click();
  await expect(progress).toHaveAttribute("value", "0");
  await expect(upcoming.getByRole("link")).toHaveText("Bài sắp nộp");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.getByRole("button", { name: "Quá hạn (1)" }).click();
  const overdue = page.getByRole("region", { name: "Quá hạn (1)" });
  await expect(overdue).toHaveCSS("animation-name", "none");
  await overdue.getByRole("button", { name: "Hoàn thành Bài trễ" }).click();
  await expect(progress).toHaveAttribute("value", "33");
  await expect(page.getByText("Không có bài quá hạn.")).toBeVisible();
  await expect(dueDay).toContainText("1 bài tập");
  await page.goto(`/calendar?week=${calendarWeek(dueDate, now).days[0]}`);
  await expect(page.getByRole("region", { name: "Lịch trong tuần" }).getByText("Bài sắp nộp")).toBeVisible();
});

test("Dashboard shows today's first three classes in Vietnam and links to the assignment form", async ({ page }) => {
  const db = await signIn(page);
  const now = Date.now();
  const { today, days } = calendarWeek(undefined, now);
  const weekday = days.indexOf(today) + 1;
  const { data: semester } = await db.rpc("create_semester", {
    p_name: "Học kỳ 1 · 2026 – 2027", p_start_date: addDays(today, -30), p_end_date: addDays(today, 30),
  }).throwOnError();
  const { data: courses } = await db.from("courses").insert(
    ["Lập trình web", "Cơ sở dữ liệu", "Toán rời rạc", "Thiết kế giao diện", "Tiếng Anh"]
      .map(name => ({ name, owner_id: account.id, semester_id: semester })),
  ).select("id").throwOnError();
  await db.from("class_schedules").insert([14, 10, 16, 9, 8].map((hour, i) => ({
    owner_id: account.id, course_id: courses[i].id, location: "Phòng " + (201 + i),
    day_of_week: i === 4 ? weekday % 7 + 1 : weekday,
    start_time: String(hour).padStart(2, "0") + ":00", end_time: (hour + 1) + ":00",
  }))).throwOnError();
  await page.reload();
  const preview = page.getByRole("region", { name: "Lịch hôm nay" });
  await expect(preview.locator("a[href^='/calendar/']")).toHaveCount(3);
  await expect(preview).toContainText(/Phòng 204.*Phòng 202.*Phòng 201/);
  await expect(preview).not.toContainText(/Phòng 203|Phòng 205/);
  await page.getByRole("link", { name: "Thêm bài tập" }).click();
  await expect(page.getByLabel("Tên bài tập")).toBeInViewport();
});
