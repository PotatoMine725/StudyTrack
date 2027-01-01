import Link from "next/link";

export default function NotFound() {
  return (
    <main id="noi-dung" tabIndex={-1} className="campus mx-auto my-12 max-w-4xl">
      <h1 className="text-3xl font-bold tracking-tight">Không tìm thấy trang</h1>
      <Link className="mt-4 inline-flex min-h-10 items-center font-semibold text-primary underline" href="/">
        Về trang chủ
      </Link>
    </main>
  );
}
