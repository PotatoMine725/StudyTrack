import Link from "next/link";

const paths = {
  dashboard: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
  calendar: "M3 5h18v16H3zM7 3v4m10-4v4M3 10h18M8 14h2m4 0h2m-8 3h2",
  courses: "M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1v15",
  assignments: "M8 5H5v16h14V5h-3M8 3h8v4H8zm0 11 3 3 5-6",
  semesters: "M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5",
  logout: "M10 4H4v16h6m-1-8h12m-5-5 5 5-5 5",
  plus: "M12 4v16M4 12h16",
  right: "M9 6l6 6-6 6",
  circle: "M12 2a10 10 0 1 0 .01 0",
  menu: "M4 6h16M4 12h16M4 18h16",
  close: "M6 6l12 12M6 18 18 6",
  code: "M8 6l-6 6 6 6M16 6l6 6-6 6M14 3l-4 18",
  database: "M3 6a9 3 0 1 0 18 0 9 3 0 1 0-18 0v12a9 3 0 0 0 18 0V6M3 12a9 3 0 0 0 18 0",
  math: "M4 20L10 4l6 16M7 13h6m2-6 6 10m0-10-6 10",
  screen: "M3 4h18v13H3zm9 13v4m-5 0h10",
  done: "M12 2a10 10 0 1 0 .01 0M7 12l3 3 7-7",
  profile: "M12 3a4 4 0 1 0 .01 0M4 21a8 8 0 0 1 16 0Z",
};

export function Icon({ name }: { name: keyof typeof paths }) {
  return (
    <svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d={paths[name]} />
    </svg>
  );
}

export function Brand() {
  return (
    <Link href="/" className="inline-flex min-h-11 items-center gap-2 text-[23px] font-bold tracking-tight">
      <svg width="37" height="37" viewBox="0 0 40 40" aria-hidden="true"><rect width="40" height="40" rx="12" fill="#5a46d9"/><path fill="#fff" d="M7 12q7 0 12 4v15q-6-4-12-4zm14 4q5-4 12-4v15q-6 0-12 4z"/><path fill="#ffdf91" d="M20 4l1.5 4L26 9.5 21.5 11 20 15l-1.5-4L14 9.5 18.5 8z"/></svg>
      StudyTrack
    </Link>
  );
}

export function CourseTile({ name }: { name: string }) {
  const icon = /toán|đại số|giải tích/iu.test(name) ? "math" :
    /cơ sở dữ liệu|sql|database/iu.test(name) ? "database" :
    /lập trình|web|programming/iu.test(name) ? "code" :
    /thiết kế|design/iu.test(name) ? "screen" : "courses";
  const index = Array.from(name).reduce((sum, char) => sum + char.codePointAt(0)!, 0) % 5;
  return <span className={`tile tone-${index}`}><Icon name={icon} /></span>;
}
