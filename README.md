# StudyTrack — Development Starter Kit

**Phiên bản:** 0.6 · Rà soát mobile, khả năng truy cập và hiệu năng · Phase 5

StudyTrack là ứng dụng web quản lý hoạt động học tập cá nhân cho sinh viên. Đây là nhánh web độc lập, rút gọn từ các ý tưởng nghiệp vụ của SmartStudyPlanner, không phải port desktop và không phải dịch vụ tạo e-portfolio. Nhà tài trợ đã có công cụ e-portfolio, do đó sản phẩm tập trung vào giá trị sử dụng hàng ngày.

## Quyết định phát hành đầu

Giao diện tiếng Việt. Đăng nhập email/password dành cho tài khoản demo tạo trước. Hoãn Notes và khôi phục mật khẩu. Quyết định và phạm vi được duyệt nằm trong SDD D-06–D-14.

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

- Tạo học kỳ tại `/semesters`. Nhập cả hai ngày theo `dd/mm/yyyy` hoặc chọn trên lịch. Ví dụ `04/01/2027` là ngày 4 tháng 1 năm 2027. Học kỳ đầu tiên tự được chọn. Mở một học kỳ khác để chọn làm học kỳ hiện hành.
- `/courses` và `/assignments` hiển thị dữ liệu của học kỳ hiện hành. Mở từng mục để sửa hoặc xóa. Muốn xóa học kỳ hoặc môn học, hãy xóa các mục phụ thuộc trước.
- Có thể lọc bài tập theo môn và trạng thái. Hạn nộp dùng giờ Việt Nam. Bài chưa có hạn xếp cuối danh sách. Mở lại bài đã hoàn thành đưa bài về **Cần làm**.
- Trong **Lịch tuần** (`/calendar`), thêm ca theo môn, thứ, giờ và địa điểm tùy chọn. Chọn một ca để sửa giờ, thứ, địa điểm hoặc xóa. Ca lặp theo thứ trong khoảng ngày học kỳ. Danh sách **Ca học định kỳ** cho phép mở ca ngoài tuần đang xem. Lịch hiển thị cả bài có hạn nộp ngoài khoảng ngày học kỳ nếu hạn thuộc tuần đang xem.
- **Tổng quan** (`/dashboard`) hiển thị số môn, số bài và tiến độ học kỳ hiện hành. Xem 5 bài sắp đến hạn gần nhất, duyệt các trang bài quá hạn và xem số bài chưa hoàn thành đến hạn mỗi ngày từ hôm nay đến 6 ngày sau, theo giờ Việt Nam.
  - Chọn vòng tròn cạnh bài để hoàn thành, mở chi tiết bài để mở lại. Khi chỉ có bài quá hạn trong hai nhóm, trang mở sẵn nhóm đó. **Thêm bài tập** dẫn tới biểu mẫu hiện có.
  - **Lịch hôm nay** hiển thị tối đa 3 ca đầu ngày của học kỳ hiện hành. Chọn **Xem tuần** để xem đầy đủ.
  - Trên màn hình nhỏ, mở menu ở góc phải và nhấn Esc để đóng. Hiệu ứng chuyển trang, đổi nhóm và mở menu tuân theo tùy chọn giảm chuyển động của thiết bị.
- Liên kết đầu trang **Đến nội dung chính** xuất hiện khi dùng Tab. Menu học tập đánh dấu trang đang mở. Trong xác nhận xóa, nhấn Escape để hủy và trở về nút xóa.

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

Các ca Phase 3 kiểm tra AC-04–06, AC-11 và AC-15. Phase 4 thêm AC-07–10 và AC-16 trong `tests/unit/calendar-dashboard.test.ts`, `tests/integration/dashboard.test.ts` và `tests/e2e/calendar-dashboard.spec.ts`. Bộ tích hợp chạy lại AC-12–14 và kiểm tra số đếm dashboard vượt 1.000 bài. E2E đặt múi giờ trình duyệt khác Việt Nam để kiểm tra ngày và giờ nộp.

Phase 5 bổ sung AC-17 trong `tests/e2e/responsive.spec.ts` và AC-19 trong `tests/e2e/dashboard-performance.spec.ts`. Môi trường, kết quả và phạm vi rà soát nằm trong [Báo cáo Phase 5](docs/PHASE_5_VERIFICATION.md).

Phase 6 đã xác minh AC-20 trên checkout sạch và Supabase local. Xem kết quả và điều kiện phát hành trong [Báo cáo kiểm thử local Phase 6](docs/PHASE_6_LOCAL_VERIFICATION.md).

`npx supabase start` áp dụng migration khi tạo stack lần đầu. Dùng `npx supabase db push` để áp dụng migration mới lên stack local đã có. `npx supabase db reset --no-seed` xóa dữ liệu và dựng lại **chỉ trên stack local dùng riêng cho kiểm thử**. Chi tiết migration và sinh type nằm trong [DATABASE.md](docs/DATABASE.md).

### Stack kiểm thử riêng

Sau `npm ci`, chạy khối PowerShell dưới đây trong một phiên riêng với Docker đang chạy. Mỗi lượt tạo một project và volume mới để kiểm tra migration trên database trống. **Chạy một lượt tại một thời điểm trên mỗi máy** vì các stack dùng chung cổng `45420–45423` và E2E dùng cổng `3219`. Stack chỉ chứa dữ liệu giả và cấu hình nằm trong thư mục Git bỏ qua.

```powershell
$ErrorActionPreference = 'Stop'
$testPorts = 45420, 45421, 45422, 45423, 3219
$busyPorts = Get-NetTCPConnection -State Listen | Where-Object { $_.LocalPort -in $testPorts }
if ($busyPorts) { throw 'Cổng kiểm thử đang được sử dụng. Chạy lại sau khi lượt kia kết thúc.' }

Remove-Item Env:SUPABASE_STACK -ErrorAction SilentlyContinue
$env:STUDYTRACK_TEST_STACK = 'test-' + [guid]::NewGuid().ToString('N').Substring(0, 12)
$testProject = "studytrack-$env:STUDYTRACK_TEST_STACK"
$testWorkdir = ".npm-cache/${env:STUDYTRACK_TEST_STACK}-local"
New-Item -ItemType Directory -Path "$testWorkdir/supabase" -Force | Out-Null
Copy-Item -Recurse -LiteralPath supabase/migrations -Destination "$testWorkdir/supabase"
(Get-Content -Raw supabase/config.jsonc).Replace('"studytrack"', ('"' + $testProject + '"')).Replace('5442', '4542') |
  Set-Content -Encoding ascii "$testWorkdir/supabase/config.jsonc"
try {
  $null = npx supabase start --workdir $testWorkdir --output json
  if ($LASTEXITCODE -ne 0) { throw "Không khởi động được stack $testProject." }

  $env:STUDYTRACK_E2E_CHANNEL = 'msedge'
  $env:TZ = 'America/New_York'
  npm run test:integration
  if ($LASTEXITCODE -ne 0) { throw 'Integration test thất bại.' }
  npm run test:e2e
  if ($LASTEXITCODE -ne 0) { throw 'E2E test thất bại.' }
} finally {
  npx supabase stop --workdir $testWorkdir --project-id $testProject
  if ($LASTEXITCODE -ne 0) { Write-Warning "Cần dừng stack local $testProject." }
  Remove-Item Env:STUDYTRACK_TEST_STACK
}
```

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
