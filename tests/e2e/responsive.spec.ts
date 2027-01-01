import { expect, test, type Locator, type Page } from "@playwright/test";
import { getLocalSupabase } from "../support/local-supabase";

async function fits(page: Page) {
  await expect(page.getByRole("main").getByRole("heading", { level: 1 })).toBeVisible();
  const dimensions = await page.evaluate(() => {
    const width = document.documentElement.clientWidth;
    const controls = Array.from(document.querySelectorAll("main :is(a, button, input, select, textarea)"));
    const outside = controls.filter(control => {
      const box = control.getBoundingClientRect();
      return box.width >= 2 && (box.left < 0 || box.right > width);
    }).map(control => control.tagName);
    return { width, scrollWidth: document.documentElement.scrollWidth, outside };
  });
  expect(dimensions.scrollWidth, "Page fits the current viewport").toBeLessThanOrEqual(dimensions.width);
  expect(dimensions.outside, "Controls fit the current viewport").toEqual([]);
}

async function openMenu(page: Page) {
  const toggle = page.getByRole("button", { name: "Mở menu" });
  if (await toggle.isVisible()) await toggle.click();
}

async function go(page: Page, name: string, heading = name) {
  const nav = page.getByRole("navigation", { name: "Điều hướng học tập" });
  const link = nav.getByRole("link", { name, exact: true });
  await openMenu(page);
  await link.click();
  await expect(page.getByRole("heading", { level: 1, name: heading, exact: true })).toBeVisible();
  await openMenu(page);
  await expect(link).toHaveAttribute("aria-current", "page");
  await page.keyboard.press("Escape");
  await fits(page);
}

async function clickButton(page: Page, name: string) {
  await page.getByRole("button", { name, exact: true }).click();
}

async function textContrast(locator: Locator) {
  return locator.evaluate(element => {
    const context = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
    function channels(color: string) {
      context.clearRect(0, 0, 1, 1);
      context.fillStyle = color;
      context.fillRect(0, 0, 1, 1);
      return context.getImageData(0, 0, 1, 1).data;
    }
    function luminance([red, green, blue]: Uint8ClampedArray) {
      const linear = (channel: number) => {
        const s = channel / 255;
        return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
      };
      return 0.2126 * linear(red) + 0.7152 * linear(green) + 0.0722 * linear(blue);
    }
    const foreground = luminance(channels(getComputedStyle(element).color));
    for (let node: Element | null = element; node; node = node.parentElement) {
      const background = channels(getComputedStyle(node).backgroundColor);
      if (background[3] === 255) {
        const other = luminance(background);
        return (Math.max(foreground, other) + 0.05) / (Math.min(foreground, other) + 0.05);
      }
    }
    throw new Error("Expected an opaque background for the tested element.");
  });
}

async function confirmedDelete(page: Page, name: string, downstreamHeading: string) {
  const trigger = page.getByRole("button", { name, exact: true });
  await trigger.focus();
  await trigger.press("Enter");
  const cancel = page.getByRole("button", { name: "Hủy", exact: true });
  await expect(cancel).toBeFocused();
  await cancel.press("Escape");
  await expect(trigger).toBeFocused();
  await trigger.press("Enter");
  await expect(cancel).toBeFocused();
  await page.keyboard.press("Tab");
  const confirm = page.getByRole("button", { name: "Xác nhận xóa", exact: true });
  await expect(confirm).toBeFocused();
  await confirm.press("Enter");
  await expect(page.getByRole("heading", { level: 1, name: downstreamHeading, exact: true })).toBeVisible();
  await fits(page);
}

for (const width of [360, 390, 1280]) {
  test(`AC-17 • all pages and CRUD at ${width}px`, async ({ page }) => {
    test.setTimeout(80_000);
    await page.setViewportSize({ width, height: 800 });
    const local = getLocalSupabase();
    const student = await local.createUser();
    try {
      await page.goto("/");
      await fits(page);
      await page.keyboard.press("Tab");
      const skipLink = page.getByRole("link", { name: "Đến nội dung chính" });
      await expect(skipLink).toBeFocused();
      await expect(skipLink).toHaveCSS("outline-style", "solid");
      await skipLink.press("Enter");
      await expect(page.getByRole("main")).toBeFocused();
      await page.getByRole("link", { name: "Đăng nhập", exact: true }).click();
      await fits(page);
      await page.getByLabel("Email").fill(student.email);
      await page.getByLabel("Mật khẩu").fill(student.password);
      await page.getByLabel("Mật khẩu").press("Enter");
      await expect(page.getByRole("heading", { level: 1 })).toHaveText("Xin chào, Sinh viên");
      await expect(page.getByRole("link", { name: "Tạo hoặc chọn học kỳ hiện hành" })).toBeVisible();
      await fits(page);
      if (width < 768) {
        const clearance = await page.locator(".campus").evaluate(hero =>
          hero.getBoundingClientRect().bottom - hero.querySelector("dl")!.getBoundingClientRect().bottom);
        expect(clearance).toBeGreaterThan(width * 0.32);
      }
      if (width === 360) {
        await openMenu(page);
        const nav = page.getByRole("navigation", { name: "Điều hướng học tập" });
        for (const item of ["Tổng quan", "Học kỳ"]) {
          const link = nav.getByRole("link", { name: item, exact: true });
          expect(await textContrast(link)).toBeGreaterThanOrEqual(4.5);
          expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(44);
        }
        await page.keyboard.press("Escape");
      }

      await go(page, "Học kỳ");
      await expect(page.getByText("Chưa có học kỳ. Hãy tạo học kỳ đầu tiên.")).toBeVisible();
      const semester = "Học kỳ " + "A".repeat(90);
      await page.getByLabel("Tên học kỳ").fill(semester);
      await page.getByLabel("Ngày bắt đầu").fill("2026-12-01");
      await page.getByLabel("Ngày kết thúc").fill("2026-11-30");
      await clickButton(page, "Tạo học kỳ");
      const error = page.getByRole("main").getByRole("alert");
      await expect(error).toHaveText("Ngày kết thúc phải bằng hoặc sau ngày bắt đầu.");
      await expect(error).toBeFocused();
      await expect(page.getByLabel("Tên học kỳ")).toHaveValue(semester);
      if (width === 360) expect(await textContrast(error)).toBeGreaterThanOrEqual(4.5);
      await page.getByLabel("Ngày kết thúc").fill("2026-12-31");
      await clickButton(page, "Tạo học kỳ");
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(semester);
      await fits(page);
      const semesterUrl = page.url();
      await page.getByLabel("Tên học kỳ").fill("Học kỳ đã sửa");
      await clickButton(page, "Lưu học kỳ");
      await expect(page.getByRole("heading", { level: 1 })).toHaveText("Học kỳ đã sửa");

      await go(page, "Môn học");
      const course = "Môn " + "B".repeat(135);
      await page.getByLabel("Tên môn học").fill(course);
      await clickButton(page, "Tạo môn học");
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(course);
      await fits(page);
      const courseUrl = page.url();
      await page.getByLabel("Mã môn").fill("MA101");
      await clickButton(page, "Lưu môn học");
      await expect(page.getByRole("main").getByRole("status")).toHaveText("Đã lưu thay đổi.");

      await go(page, "Bài tập");
      const assignment = "Bài " + "C".repeat(185);
      await page.getByLabel("Môn của bài tập").selectOption({ label: course });
      await page.getByLabel("Tên bài tập").fill(assignment);
      await page.getByLabel("Hạn nộp (giờ Việt Nam)").fill("2026-12-25T15:00");
      await clickButton(page, "Tạo bài tập");
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(assignment);
      await fits(page);
      const assignmentUrl = page.url();
      await clickButton(page, "Đánh dấu hoàn thành");
      await expect(page.getByRole("button", { name: "Mở lại bài tập" })).toBeVisible();

      await go(page, "Lịch tuần");
      await page.getByLabel("Môn học của ca").selectOption({ label: course });
      await page.getByLabel("Ngày học").selectOption("5");
      await page.getByLabel("Giờ bắt đầu").fill("08:00");
      await page.getByLabel("Giờ kết thúc").fill("09:00");
      await clickButton(page, "Tạo ca học");
      await expect(page.getByRole("heading", { level: 1 })).toHaveText("Sửa ca học");
      await fits(page);
      const slotUrl = page.url();
      await page.getByLabel("Địa điểm (tùy chọn)").fill("Phòng mẫu");
      await clickButton(page, "Lưu ca học");
      await expect(page.getByRole("main").getByRole("status")).toHaveText("Đã lưu thay đổi.");
      await page.goto("/calendar?week=2026-12-21");
      await expect(page.getByText("Phòng mẫu").first()).toBeVisible();
      await fits(page);

      await go(page, "Hồ sơ", "Hồ sơ");
      await page.getByLabel("Tên hiển thị").fill("Sinh viên mẫu");
      await clickButton(page, "Lưu tên");
      await expect(page.getByRole("main").getByRole("status")).toHaveText("Đã lưu tên hiển thị.");
      await go(page, "Tổng quan", "Xin chào, Sinh viên mẫu");
      await expect(page.getByRole("progressbar", { name: "Tỷ lệ hoàn thành" })).toHaveAttribute("value", "100");

      await page.goto(slotUrl);
      await confirmedDelete(page, "Xóa ca học", "Lịch tuần");
      await page.goto(assignmentUrl);
      await confirmedDelete(page, "Xóa bài tập", "Bài tập");
      await page.goto(courseUrl);
      await confirmedDelete(page, "Xóa môn học", "Môn học");
      await page.goto(semesterUrl);
      await confirmedDelete(page, "Xóa học kỳ", "Học kỳ");
      await expect(page.getByText("Chưa có học kỳ. Hãy tạo học kỳ đầu tiên.")).toBeVisible();
      await openMenu(page);
      await clickButton(page, "Đăng xuất");
      await expect(page).toHaveURL(/\/login$/);
    } finally {
      await local.removeUser(student.id);
    }
  });
}
