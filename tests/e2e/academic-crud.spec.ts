import { expect, test, type Page } from "@playwright/test";
import { getLocalSupabase } from "../support/local-supabase";

type Local = ReturnType<typeof getLocalSupabase>;
type User = Awaited<ReturnType<Local["createUser"]>>;
let local: Local;
let accounts: User[];
test.use({ timezoneId: "America/Los_Angeles", viewport: { width: 1280, height: 900 } });

test.beforeEach(async () => {
  local = getLocalSupabase();
  accounts = [];
});

test.afterEach(async () => {
  for (const account of accounts) await local.removeUser(account.id);
});

async function newStudent(page: Page) {
  const account = await local.createUser();
  accounts.push(account);
  await page.goto("/login");
  await page.getByLabel("Email").fill(account.email);
  await page.getByLabel("Mật khẩu").fill(account.password);
  await page.getByRole("button", { name: "Đăng nhập", exact: true }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  return account;
}

async function fillSemester(page: Page, name: string) {
  await page.getByLabel("Tên học kỳ").fill(name);
  await page.getByLabel("Ngày bắt đầu").fill("01/09/2026");
  await page.getByLabel("Ngày kết thúc").fill("31/12/2026");
}

async function createSemester(page: Page, name: string) {
  await page.goto("/semesters");
  await fillSemester(page, name);
  await page.getByRole("button", { name: "Tạo học kỳ", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(name);
  return page.url();
}

async function createCourse(page: Page, name: string) {
  await page.goto("/courses");
  await page.getByLabel("Tên môn học").fill(name);
  await page.getByRole("button", { name: "Tạo môn học" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(name);
  return page.url();
}

async function createAssignment(page: Page, title: string, course: string, deadline?: string) {
  await page.goto("/assignments");
  await page.getByLabel("Môn của bài tập").selectOption({ label: course });
  await page.getByLabel("Tên bài tập").fill(title);
  if (deadline) await page.getByLabel("Hạn nộp (giờ Việt Nam)").fill(deadline);
  await page.getByRole("button", { name: "Tạo bài tập" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
  return page.url();
}

async function confirmDelete(page: Page, button: string) {
  await page.getByRole("button", { name: button, exact: true }).click();
  await page.getByRole("button", { name: "Xác nhận xóa", exact: true }).click();
}

test("AC-04 and AC-05: semesters activate explicitly, courses stay scoped, and edits persist", async ({ page }) => {
  test.setTimeout(60_000);
  await newStudent(page);
  await page.getByRole("link", { name: "Học kỳ", exact: true }).click();
  await expect(page.getByText("Chưa có học kỳ. Hãy tạo học kỳ đầu tiên.")).toBeVisible();
  await fillSemester(page, "Học kỳ A");
  await page.getByLabel("Ngày kết thúc").fill("31/08/2026");
  await page.getByRole("button", { name: "Tạo học kỳ" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toHaveText("Ngày kết thúc phải bằng hoặc sau ngày bắt đầu.");
  await expect(page.getByLabel("Tên học kỳ")).toHaveValue("Học kỳ A");
  await page.getByLabel("Ngày kết thúc").fill("31/12/2026");
  await page.getByRole("button", { name: "Tạo học kỳ" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Học kỳ A");
  await expect(page.getByRole("link", { name: "Xem môn học" })).toBeVisible();
  const first = page.url();
  await page.getByLabel("Tên học kỳ").fill("Học kỳ A cập nhật");
  await page.getByRole("button", { name: "Lưu học kỳ" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Học kỳ A cập nhật");

  await page.goto("/courses");
  await page.getByLabel("Tên môn học").fill("Cơ sở dữ liệu");
  await page.getByLabel("Số tín chỉ").fill("31");
  await page.getByRole("button", { name: "Tạo môn học" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toHaveText("Số tín chỉ phải là số nguyên từ 0 đến 30.");
  await page.getByLabel("Số tín chỉ").fill("3");
  await page.getByRole("button", { name: "Tạo môn học" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Cơ sở dữ liệu");
  const course = page.url();
  await page.getByLabel("Mã môn").fill("DB101");
  await page.getByLabel("Mô tả").fill("Mô tả kiểm thử");
  await page.getByRole("button", { name: "Lưu môn học" }).click();
  await expect(page.getByRole("status")).toHaveText("Đã lưu thay đổi.");
  await page.reload();
  await expect(page.getByLabel("Mã môn")).toHaveValue("DB101");
  await expect(page.getByLabel("Mô tả")).toHaveValue("Mô tả kiểm thử");
  await expect(page.getByLabel("Số tín chỉ")).toHaveValue("3");

  const second = await createSemester(page, "Học kỳ B");
  await expect(page.getByRole("button", { name: "Chọn làm học kỳ hiện hành" })).toBeVisible();
  await page.getByRole("button", { name: "Chọn làm học kỳ hiện hành" }).click();
  await expect(page.getByRole("link", { name: "Xem môn học" })).toBeVisible();
  await page.goto("/courses");
  await expect(page.getByText("Học kỳ hiện hành: Học kỳ B")).toBeVisible();
  await expect(page.getByRole("link", { name: "Cơ sở dữ liệu" })).toHaveCount(0);
  await page.reload();
  await expect(page.getByText("Học kỳ hiện hành: Học kỳ B")).toBeVisible();
  await page.goto(course);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Cơ sở dữ liệu");
  await confirmDelete(page, "Xóa môn học");
  await expect(page).toHaveURL(/\/courses$/);
  await page.goto(course);
  await expect(page.getByRole("heading", { name: "Không tìm thấy trang" })).toBeVisible();

  await page.goto(second);
  await confirmDelete(page, "Xóa học kỳ");
  await expect(page.getByText("Mở một học kỳ để chọn làm học kỳ hiện hành.")).toBeVisible();
  await page.goto("/assignments");
  await expect(page.getByRole("link", { name: "Tạo hoặc chọn học kỳ hiện hành" })).toBeVisible();
  await page.goto(first);
  await page.getByRole("button", { name: "Chọn làm học kỳ hiện hành" }).click();
  await expect(page.getByRole("link", { name: "Xem môn học" })).toBeVisible();
});

test("AC-06, AC-11 and AC-15: assignments validate, sort, filter, reopen, and guard deletes", async ({ page }) => {
  test.setTimeout(90_000);
  await newStudent(page);
  const semester = await createSemester(page, "Học kỳ bài tập");
  const course = await createCourse(page, "Toán");
  await createCourse(page, "Vật lý");
  const undated = await createAssignment(page, "Không hạn nộp", "Toán");
  await expect(page.getByLabel("Mức ưu tiên")).toHaveValue("MEDIUM");
  await expect(page.getByLabel("Trạng thái", { exact: true })).toHaveValue("TODO");
  await expect(page.getByLabel("Hạn nộp (giờ Việt Nam)")).toHaveValue("");
  await createAssignment(page, "Hạn nộp sau", "Vật lý", "2026-12-26T00:00");
  const dated = await createAssignment(page, "Hạn nộp trước", "Toán", "2026-12-25T00:00:00.123");
  await expect(page.getByLabel("Hạn nộp (giờ Việt Nam)")).toHaveValue("2026-12-25T00:00:00.123");
  await page.getByLabel("Tên bài tập").fill("   ");
  await page.getByRole("button", { name: "Lưu bài tập" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toHaveText("Nhập tên bài tập từ 1 đến 200 ký tự.");
  await page.getByLabel("Tên bài tập").fill("Bài tập đã sửa");
  await page.getByLabel("Trạng thái", { exact: true }).selectOption("IN_PROGRESS");
  await page.getByLabel("Mức ưu tiên").selectOption("HIGH");
  await page.getByRole("button", { name: "Lưu bài tập" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Bài tập đã sửa");
  await page.reload();
  await expect(page.getByLabel("Trạng thái", { exact: true })).toHaveValue("IN_PROGRESS");
  await expect(page.getByLabel("Mức ưu tiên")).toHaveValue("HIGH");

  await page.goto("/assignments");
  const list = page.getByRole("region", { name: "Danh sách bài tập" }).getByRole("list");
  await expect(list.getByRole("link")).toHaveText(["Bài tập đã sửa", "Hạn nộp sau", "Không hạn nộp"]);
  await expect(list.getByText(/Hạn nộp: 2026-12-25 00:00/)).toBeVisible();
  await page.getByLabel("Lọc môn học").selectOption({ label: "Toán" });
  await page.getByRole("button", { name: "Lọc", exact: true }).click();
  await expect(list.getByRole("link")).toHaveText(["Bài tập đã sửa", "Không hạn nộp"]);
  await page.getByLabel("Lọc trạng thái").selectOption("IN_PROGRESS");
  await page.getByRole("button", { name: "Lọc", exact: true }).click();
  await expect(list.getByRole("link")).toHaveText(["Bài tập đã sửa"]);

  await page.goto(dated);
  await page.getByRole("button", { name: "Đánh dấu hoàn thành" }).click();
  await expect(page.getByLabel("Trạng thái", { exact: true })).toHaveValue("COMPLETED");
  await page.getByRole("button", { name: "Mở lại bài tập" }).click();
  await expect(page.getByLabel("Trạng thái", { exact: true })).toHaveValue("TODO");

  await page.goto(semester);
  await confirmDelete(page, "Xóa học kỳ");
  await expect(page.getByRole("main").getByRole("alert")).toHaveText("Học kỳ còn môn học. Hãy xóa các môn học trước.");
  await page.goto(course);
  await confirmDelete(page, "Xóa môn học");
  await expect(page.getByRole("main").getByRole("alert")).toHaveText("Môn học còn bài tập hoặc lịch học. Hãy xóa các mục liên quan trước.");
  await page.goto(dated);
  await page.getByRole("button", { name: "Xóa bài tập" }).click();
  await page.getByRole("button", { name: "Hủy", exact: true }).press("Enter");
  await expect(page.getByRole("button", { name: "Xác nhận xóa" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Xóa bài tập" })).toBeFocused();
  await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Bài tập đã sửa");
  await confirmDelete(page, "Xóa bài tập");
  await expect(page).toHaveURL(/\/assignments$/);
  await expect(list.getByRole("link", { name: "Bài tập đã sửa" })).toHaveCount(0);
  await page.goto(undated);
  await confirmDelete(page, "Xóa bài tập");
  await expect(page).toHaveURL(/\/assignments$/);
  await page.goto(course);
  await confirmDelete(page, "Xóa môn học");
  await expect(page).toHaveURL(/\/courses$/);
});

test("AC-12 and AC-15: protected routes, cross-user isolation and responsive lists", async ({ page, browser, baseURL }) => {
  test.setTimeout(75_000);
  for (const path of ["/semesters", "/courses", "/assignments"]) {
    const guest = await page.request.get(path, { maxRedirects: 0 });
    expect(guest.status()).toBe(307);
    expect(guest.headers().location).toMatch(/\/login$/);
    expect(guest.headers()["cache-control"]).toContain("no-store");
  }

  const first = await newStudent(page);
  const firstSemester = await createSemester(page, "Học kỳ riêng của A");
  const firstCourse = await createCourse(page, "Môn riêng của A");
  const firstAssignment = await createAssignment(page, "Bài riêng của A", "Môn riêng của A");
  const foreignCourseId = firstCourse.split("/").at(-1)!;

  const other = await browser.newContext({ baseURL, viewport: { width: 360, height: 780 } });
  try {
    const second = await other.newPage();
    await newStudent(second);
    await createSemester(second, "Học kỳ của B");
    await createCourse(second, "Môn của B");
    for (const href of [firstSemester, firstCourse, firstAssignment, new URL("/courses/not-a-uuid", firstCourse).href]) {
      await second.goto(href);
      await expect(second.getByRole("heading", { name: "Không tìm thấy trang" })).toBeVisible();
    }
    await second.goto("/assignments");
    const courseSelect = second.getByLabel("Môn của bài tập");
    const assignmentTitle = second.getByLabel("Tên bài tập");
    const createButton = second.getByRole("button", { name: "Tạo bài tập" });
    const formAlert = second.getByRole("main").getByRole("alert");
    await courseSelect.selectOption({ label: "Môn của B" });
    await assignmentTitle.fill("   ");
    await createButton.click();
    await expect(formAlert).toHaveText("Nhập tên bài tập từ 1 đến 200 ký tự.");

    await courseSelect.evaluate((element, id) => {
      const select = element as HTMLSelectElement;
      select.add(new Option("Fixture môn ngoài phạm vi", id));
    }, foreignCourseId);
    await courseSelect.selectOption(foreignCourseId);
    await assignmentTitle.fill("Bài không được tạo");
    await createButton.click();
    await expect(formAlert).toHaveText("Mục này không còn khả dụng.");
    await expect(second.getByRole("link", { name: "Bài không được tạo" })).toHaveCount(0);

    await courseSelect.selectOption({ label: "Môn của B" });
    await assignmentTitle.fill("Bài hợp lệ của B");
    await assignmentTitle.evaluate((element, ownerId) => {
      const owner = document.createElement("input");
      owner.type = "hidden";
      owner.name = "owner_id";
      owner.value = ownerId;
      element.closest("form")!.append(owner);
    }, first.id);
    await createButton.click();
    await expect(second.getByRole("heading", { level: 1 })).toHaveText("Bài hợp lệ của B");
    await page.goto(second.url());
    await expect(page.getByRole("heading", { name: "Không tìm thấy trang" })).toBeVisible();

    for (const width of [360, 390, 1280]) {
      await second.setViewportSize({ width, height: 780 });
      for (const path of ["/semesters", "/courses", "/assignments"]) {
        await second.goto(path);
        const contentFits = await second.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
        expect(contentFits, `${path} at ${width}px`).toBe(true);
      }
    }
    await page.goto(firstAssignment);
    await expect(page.getByRole("heading", { name: "Bài riêng của A" })).toBeVisible();
  } finally {
    await other.close();
  }
});

test("editing an assignment preserves an existing deadline in a repeated local hour", async ({ page }) => {
  const student = await newStudent(page);
  await createSemester(page, "Học kỳ mẫu");
  const course = await createCourse(page, "Môn mẫu");
  const courseId = course.split("/").at(-1)!;
  const client = local.client();
  const signedIn = await client.auth.signInWithPassword({ email: student.email, password: student.password });
  expect(signedIn.error).toBeNull();
  const original = "1975-06-12T16:30:00Z";
  const created = await client.from("assignments").insert({
    title: "Bài mẫu", owner_id: student.id, course_id: courseId, deadline: original,
  }).select("id").single();
  expect(created.error).toBeNull();
  const id = created.data!.id;

  await page.goto(`/assignments/${id}`);
  await expect(page.getByLabel("Hạn nộp (giờ Việt Nam)")).toHaveValue("1975-06-12T23:30");
  await page.getByLabel("Tên bài tập").fill("Bài mẫu đã sửa");
  await page.getByRole("button", { name: "Lưu bài tập" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Bài mẫu đã sửa");
  const persisted = await client.from("assignments").select("deadline").eq("id", id).single();
  expect(persisted.error).toBeNull();
  expect(Date.parse(persisted.data!.deadline)).toBe(Date.parse(original));
});

test("AC-04: semester dates keep day/month order across typing, calendar and reload", async ({ page }) => {
  await newStudent(page);
  await page.goto("/semesters");
  await page.getByLabel("Tên học kỳ").fill("Học kỳ định dạng ngày");
  const start = page.getByLabel("Ngày bắt đầu", { exact: true });
  const end = page.getByLabel("Ngày kết thúc", { exact: true });
  await expect(start).toHaveAttribute("placeholder", "dd/mm/yyyy");
  await expect(end).toHaveAttribute("placeholder", "dd/mm/yyyy");
  await start.fill("04/01/2027");
  await end.fill("06/05/2027");
  await expect(page.locator('[name="start_date"]')).toHaveValue("2027-01-04");
  await expect(page.locator('[name="end_date"]')).toHaveValue("2027-05-06");
  await page.getByRole("button", { name: "Tạo học kỳ" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Học kỳ định dạng ngày");
  await expect(start).toHaveValue("04/01/2027");
  await expect(end).toHaveValue("06/05/2027");
  await page.locator('[name="end_date"]').fill("2027-06-01");
  await expect(end).toHaveValue("01/06/2027");
  await page.getByRole("button", { name: "Lưu học kỳ" }).click();
  await expect(page.getByRole("status")).toHaveText("Đã lưu thay đổi.");
  await page.reload();
  await expect(end).toHaveValue("01/06/2027");
  await expect(start).toHaveValue("04/01/2027");
  await start.fill("31/02/2027");
  await page.getByRole("button", { name: "Lưu học kỳ" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toBeVisible();
});
