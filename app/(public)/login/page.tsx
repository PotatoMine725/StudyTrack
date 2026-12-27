import type { Metadata } from "next";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { SignInForm } from "@/features/auth/sign-in-form";

export const metadata: Metadata = { title: "Đăng nhập" };

export default function Login() {
  return (
    <Card className="max-w-md gap-4 px-5 sm:px-7">
      <h1 className="text-3xl font-bold tracking-tight">Đăng nhập demo</h1>
      <p className="leading-relaxed text-muted-foreground">
        Dùng email và mật khẩu của tài khoản demo được cấp.
      </p>
      <SignInForm />
      <Link className="inline-flex min-h-10 items-center self-start font-semibold text-primary underline" href="/">
        Về trang chủ
      </Link>
    </Card>
  );
}
