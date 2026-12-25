import Link from "next/link";
import { Card } from "@/components/ui/card";

export default function Home() {
  return (
    <div className="grid items-center gap-10 md:grid-cols-[minmax(0,5fr)_minmax(0,4fr)] md:gap-14">
      <div>
        <h1 className="max-w-xl text-4xl leading-tight font-bold tracking-tight text-pretty sm:text-6xl">
          Quản lý lịch học và hạn nộp
        </h1>
        <p className="mt-5 max-w-lg text-lg leading-relaxed text-muted-foreground">
          StudyTrack giúp bạn theo dõi thời khóa biểu và tiến độ bài tập theo từng học kỳ.
        </p>
        <Link
          className="mt-7 inline-flex min-h-12 items-center rounded-lg bg-primary px-5 font-semibold text-primary-foreground hover:bg-primary/90"
          href="/login"
        >
          Đăng nhập
        </Link>
      </div>

      <Card className="border-t-4 border-t-primary px-5 sm:px-7">
        <h2 className="text-xl font-semibold">Kế hoạch học tập</h2>
        <dl className="divide-y divide-border">
          <div className="pb-4">
            <dt className="font-semibold">Học kỳ và môn học</dt>
            <dd className="mt-1 text-sm leading-relaxed text-muted-foreground">Sắp xếp môn học theo học kỳ.</dd>
          </div>
          <div className="py-4">
            <dt className="font-semibold">Bài tập</dt>
            <dd className="mt-1 text-sm leading-relaxed text-muted-foreground">Xem hạn nộp và đánh dấu bài đã hoàn thành.</dd>
          </div>
          <div className="pt-4">
            <dt className="font-semibold">Lịch tuần</dt>
            <dd className="mt-1 text-sm leading-relaxed text-muted-foreground">Xem buổi học và hạn nộp trong tuần.</dd>
          </div>
        </dl>
      </Card>
    </div>
  );
}
