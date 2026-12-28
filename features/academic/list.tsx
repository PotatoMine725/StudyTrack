import Link from "next/link";

export const pageSize = 24;

export function pageNumber(value: string | string[] | undefined) {
  if (typeof value !== "string" || !/^[1-9]\d{0,6}$/.test(value)) return 1;
  return Number(value);
}

export function ListPagination({ page, more, href }: {
  page: number;
  more: boolean;
  href: (page: number) => string;
}) {
  if (page === 1 && !more) return null;
  return (
    <nav className="flex flex-wrap items-center gap-4 text-sm" aria-label="Phân trang">
      {page > 1 && <Link className="py-3 font-semibold text-primary underline" href={href(page - 1)}>Trang trước</Link>}
      <span>Trang {page}</span>
      {more && <Link className="py-3 font-semibold text-primary underline" href={href(page + 1)}>Trang sau</Link>}
    </nav>
  );
}

export function SemesterPrompt() {
  return (
    <p className="text-muted-foreground">
      <Link className="font-semibold text-primary underline" href="/semesters">
        Tạo hoặc chọn học kỳ hiện hành
      </Link>{" "}để quản lý dữ liệu học tập.
    </p>
  );
}
