import { expect, test, type Page } from "@playwright/test";
import { getLocalSupabase, localSql } from "../support/local-supabase";

type User = Awaited<ReturnType<ReturnType<typeof getLocalSupabase>["createUser"]>>;
const accounts: User[] = [];
let local: ReturnType<typeof getLocalSupabase>;

test.beforeAll(async () => {
  local = getLocalSupabase();
  accounts.push(await local.createUser("  Linh Mẫu  "));
  accounts.push(await local.createUser());
});

test.afterAll(async () => {
  for (const account of accounts) await local.removeUser(account.id);
});

async function signIn(page: Page, account: User) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(account.email);
  await page.getByLabel("Mật khẩu").fill(account.password);
  await page.getByRole("button", { name: "Đăng nhập" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
}

test("guest and invalid-cookie requests redirect, and bad credentials show a safe error", async ({ page, context, baseURL }) => {
  for (const path of ["/dashboard", "/settings"]) {
    const guest = await page.request.get(path, { maxRedirects: 0 });
    expect(guest.status()).toBe(307);
    expect(guest.headers().location).toMatch(/\/login$/);
    expect(guest.headers()["cache-control"]).toContain("no-store");
  }
  await context.addCookies([{ name: "studytrack-auth", value: "invalid-test-session", url: baseURL! }]);
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login$/);
  await page.getByLabel("Email").fill("incorrect@example.test");
  await page.getByLabel("Mật khẩu").fill("invalid-local-fixture");
  await page.getByRole("button", { name: "Đăng nhập" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText("Không thể đăng nhập");
  await expect(page.getByRole("link", { name: /đăng ký|khôi phục/i })).toHaveCount(0);
});

test("profiles bootstrap once, preserve edits, and stay isolated across sessions", async ({ page, browser, baseURL }) => {
  const secondContext = await browser.newContext({ baseURL });
  try {
    const secondPage = await secondContext.newPage();
    await Promise.all([signIn(page, accounts[0]), signIn(secondPage, accounts[1])]);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Xin chào, Linh Mẫu");
    await expect(secondPage.getByRole("heading", { level: 1 })).toHaveText("Xin chào, Sinh viên");
    const privateResponse = await page.reload();
    expect(privateResponse?.headers()["cache-control"]).toContain("no-store");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Xin chào, Linh Mẫu");

    await page.getByRole("link", { name: "Hồ sơ" }).click();
    for (const invalidName of ["   ", "x".repeat(101)]) {
      await page.getByLabel("Tên hiển thị").fill(invalidName);
      await page.getByRole("button", { name: "Lưu tên" }).click();
      await expect(page.getByRole("main").getByRole("alert")).toHaveText("Nhập tên hiển thị từ 1 đến 100 ký tự.");
    }
    await page.getByLabel("Tên hiển thị").fill("  Linh Đã Sửa  ");
    await page.getByRole("button", { name: "Lưu tên" }).click();
    await expect(page.getByRole("status")).toHaveText("Đã lưu tên hiển thị.");
    expect(localSql(`select full_name from public.profiles where id = '${accounts[0].id}';`)).toBe("Linh Đã Sửa");
    await page.getByRole("button", { name: "Đăng xuất" }).click();
    await expect(page).toHaveURL(/\/login$/);
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/login$/);

    await signIn(page, accounts[1]);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Xin chào, Sinh viên");
    await secondPage.reload();
    await expect(secondPage.getByRole("heading", { level: 1 })).toHaveText("Xin chào, Sinh viên");
    await page.getByRole("button", { name: "Đăng xuất" }).click();
    await signIn(page, accounts[0]);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Xin chào, Linh Đã Sửa");
    expect(localSql(`select count(*) from public.profiles where id = '${accounts[0].id}';`)).toBe("1");
  } finally {
    await secondContext.close();
  }
});

test("a settings form rendered before logout cannot write as a guest", async ({ page, context }) => {
  await signIn(page, accounts[0]);
  await page.goto("/settings");
  const oldName = await page.getByLabel("Tên hiển thị").inputValue();
  await context.clearCookies();
  await page.getByLabel("Tên hiển thị").fill("Thay đổi khi đã thoát");
  await page.getByRole("button", { name: "Lưu tên" }).click();
  await expect(page).toHaveURL(/\/login$/);
  await signIn(page, accounts[0]);
  await page.goto("/settings");
  await expect(page.getByLabel("Tên hiển thị")).toHaveValue(oldName);
});
