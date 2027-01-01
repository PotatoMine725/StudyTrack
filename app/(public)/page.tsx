import Link from "next/link";
import { Icon } from "@/components/visuals";

const features = [
  ["semesters", "Học kỳ và môn học", "Sắp xếp các môn theo từng học kỳ."],
  ["assignments", "Bài tập", "Theo dõi hạn nộp và đánh dấu bài đã xong."],
  ["calendar", "Lịch tuần", "Xem các buổi học và hạn nộp trong tuần."],
] as const;

export default function Home() {
  return (
    <div className="grid gap-8">
      <section className="campus">
        <h1 className="text-4xl leading-tight font-bold tracking-tight text-pretty lg:text-5xl">
          Quản lý lịch học và hạn nộp
        </h1>
        <p className="my-5 text-lg text-slate-700">
          Theo dõi thời khóa biểu và tiến độ bài tập theo từng học kỳ với StudyTrack.
        </p>
        <Link className="form-button inline-flex items-center gap-2" href="/login">
          Đăng nhập <Icon name="right" />
        </Link>
      </section>
      <div className="grid gap-5 md:grid-cols-3">
        {features.map(([icon, title, text], index) => (
          <section key={icon} className="panel">
            <span className={`tile tone-${index}`}><Icon name={icon} /></span>
            <h2 className="mt-4 mb-1">{title}</h2>
            <p className="text-muted-foreground">{text}</p>
          </section>
        ))}
      </div>
    </div>
  );
}
