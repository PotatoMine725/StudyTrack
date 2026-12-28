# StudyTrack — Development Starter Kit

**Phiên bản:** 0.4 · Quản lý học kỳ, môn học và bài tập · Phase 3

StudyTrack là ứng dụng web quản lý hoạt động học tập cá nhân cho sinh viên. Đây là nhánh web độc lập, rút gọn từ các ý tưởng nghiệp vụ của SmartStudyPlanner, không phải port desktop và không phải dịch vụ tạo e-portfolio. Nhà tài trợ đã có công cụ e-portfolio, do đó sản phẩm tập trung vào giá trị sử dụng hàng ngày.

## Quyết định phát hành đầu

Giao diện tiếng Việt. Đăng nhập email/password dành cho tài khoản demo tạo trước. Hoãn Notes và khôi phục mật khẩu. Quyết định và phạm vi được duyệt nằm trong SDD D-06–D-10.

## Chạy local

Dùng Node.js 24.x, npm 11.x và Docker đang chạy. Supabase CLI được khóa ở `3.8.0` trong `package-lock.json`.

```powershell
npm ci
$null = npx supabase start --output json
$localSupabase = npx supabase status --output json | ConvertFrom-Json
if (-not (Test-Path .env.local)) {
  @(
    "NEXT_PUBLIC_SUPABASE_URL=$($localSupabase.API_URL)"
    "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=$($localSupabase.PUBLISHABLE_KEY)"
  ) | Set-Content -Encoding utf8 .env.local
}
npm run dev
```

Mở [Studio local](http://127.0.0.1:54423), vào **Authentication → Users → Add user → Create new user** và tạo tài khoản demo với email giả, mật khẩu tối thiểu 12 ký tự và bật tự xác nhận email. Tại [StudyTrack](http://127.0.0.1:3000/login), đăng nhập để mở `/dashboard`. Sửa tên hiển thị ở `/settings`.

- Tạo học kỳ tại `/semesters`. Học kỳ đầu tiên tự được chọn. Mở một học kỳ khác để chọn làm học kỳ hiện hành.
- `/courses` và `/assignments` hiển thị dữ liệu của học kỳ hiện hành. Mở từng mục để sửa hoặc xóa. Muốn xóa học kỳ hoặc môn học, hãy xóa các mục phụ thuộc trước.
- Có thể lọc bài tập theo môn và trạng thái. Hạn nộp dùng giờ Việt Nam. Bài chưa có hạn xếp cuối danh sách. Mở lại bài đã hoàn thành đưa bài về **Cần làm**.

API local dùng cổng `54421`, PostgreSQL dùng `54422`. Docker CLI có thể công bố các cổng này và Studio trên mọi giao diện mạng. Dùng stack với dữ liệu giả trên máy và mạng tin cậy. Dừng bằng `npx supabase stop --project-id studytrack` khi xong. Lệnh giữ volume local.

## Kiểm thử

```sh
npm run lint
npm run typecheck
npm test
npm run test:integration
npm run build
```

Với stack local đang chạy, dùng `npx playwright install chromium` rồi `npm run test:e2e`. Trên Windows có thể đặt `$env:STUDYTRACK_E2E_CHANNEL = 'msedge'` để dùng Edge đã cài. E2E tự chạy production build trên cổng `3219`. Test tích hợp và E2E tạo tài khoản giả tạm thời, dùng role thông thường để kiểm tra truy cập và xóa fixture sau mỗi bộ test. Publishable key là khóa duy nhất dùng trong app.

Các ca Phase 3 kiểm tra AC-04–06, AC-11 và AC-15. Bộ tích hợp chạy lại AC-12–14. E2E đặt múi giờ trình duyệt khác Việt Nam để kiểm tra hiển thị hạn nộp.

`npx supabase start` áp dụng migration khi tạo stack lần đầu. Dùng `npx supabase db push` để áp dụng migration mới lên stack local đã có. `npx supabase db reset --no-seed` xóa dữ liệu và dựng lại **chỉ trên stack local dùng riêng cho kiểm thử**. Chi tiết migration và sinh type nằm trong [DATABASE.md](docs/DATABASE.md).

## Bản đồ tài liệu

| File | Vai trò |
|---|---|
| [AGENTS.md](AGENTS.md) | Quy tắc cho agent, phase gates, báo cáo và kiểm thử |
| [docs/SDD.md](docs/SDD.md) | Mục tiêu, phạm vi, quyết định, những điểm cần owner duyệt |
| [docs/REQUIREMENTS.md](docs/REQUIREMENTS.md) | FR/NFR có ID, nghiệp vụ và use cases |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Stack, request flow, cấu trúc code và deployment |
| [docs/DATABASE.md](docs/DATABASE.md) | Logical schema, constraints, RLS, migrations |
| [docs/IMPLEMENTATION_PLAN.md](docs/IMPLEMENTATION_PLAN.md) | Milestones, dependency, exit gate, contingency |
| [docs/ACCEPTANCE_CRITERIA.md](docs/ACCEPTANCE_CRITERIA.md) | Tiêu chí nghiệm thu và test matrix |
| [CODEX_BOOTSTRAP_PROMPT.md](CODEX_BOOTSTRAP_PROMPT.md) | Prompt design review đầu tiên |

## Baseline stack
Next.js App Router + React + TypeScript, Tailwind CSS + shadcn/ui, Supabase PostgreSQL/Auth/JS + SSR cookie integration, Zod, Vercel Hobby, GitHub. Không cần Prisma, backend server riêng, AI/ML, file storage hoặc cron jobs trong MVP.

## Phạm vi
Bắt buộc: Auth, semester/course CRUD, assignment CRUD, lịch tuần, dashboard deadline/risk/progress/workload.
Đã hoãn: Notes và khôi phục mật khẩu. Landing tối giản là phạm vi thiết kế hiện tại.

Mục tiêu chi phí là 0 USD trong hạn mức và điều kiện sử dụng free tier. Phase 6 sẽ ghi thông tin về môi trường deploy và URL sau khi owner duyệt và xác minh.

## Trạng thái tài liệu

- **LOCKED:** Ràng buộc do owner xác nhận/yêu cầu trong brief hiện tại.
- **PROPOSED:** Thiết kế cụ thể đề xuất để review; không phải quyết định owner đã duyệt.
- **OPEN:** Cần owner quyết định trước phase liên quan.
- Khi có xung đột: LOCKED > quyết định owner đã ghi > baseline PROPOSED; báo cáo và dừng ở phần mâu thuẫn, không tự ý sửa contract.
