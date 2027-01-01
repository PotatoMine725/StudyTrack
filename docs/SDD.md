# StudyTrack — Preliminary Software Design Document
**Version:** 0.7 · **Status:** Phase 6 local verification authorized

## 1. Context and objectives
Sinh viên thường quản lý lịch học, bài tập và hạn nộp ở LMS, chat, ghi chú và lịch cá nhân rời rạc. StudyTrack gom các dữ liệu do người dùng tự nhập vào một dashboard nhằm:
- Quản lý học kỳ, môn học, nhiệm vụ và lịch học.
- Nhận biết deadline gần hoặc quá hạn, theo dõi số lượng công việc và tỷ lệ hoàn thành.
- Hoạt động trên web responsive, có dữ liệu riêng tư theo tài khoản, deploy nhanh với free tier.
- Trình diễn một quy trình hoàn chỉnh thay vì tối đa số tính năng.

StudyTrack kế thừa kiến thức domain của SmartStudyPlanner, nhưng xây dựng codebase độc lập. Không gọi đây là một planning engine thông minh; risk và workload chỉ là chỉ số xác định theo quy tắc. E-portfolio của nhà tài trợ không bị sao chép, không giả định tích hợp hay truy cập dữ liệu của họ.

**Actor:** Guest (landing/auth) và Student (chủ dữ liệu); không có teacher/admin hay cộng tác.

## 2. Scope and priorities
P0 = bắt buộc; P1 = UI polish trong MVP; P2 = stretch, cắt khi owner duyệt.

| Module | Priority | Outcome |
|---|---|---|
| Auth/session and profile | P0 | Đăng nhập bằng tài khoản demo, đăng xuất, bảo vệ dữ liệu và sửa tên hiển thị |
| Semester & Course | P0 | CRUD + chọn học kỳ hiện hành |
| Assignment | P0 | CRUD, deadline tùy chọn, priority, status, filter/sort |
| Weekly Calendar | P0 | Lịch học định kỳ + deadline, CRUD lịch |
| Dashboard | P0 | Counts, progress, deadline/risk, workload 7 ngày |
| Responsive UI | P0 | Desktop/mobile, empty/loading/error |
| Personal notes | Deferred (D-08) | CRUD text, tìm kiếm và liên kết course/assignment |
| Password recovery | Deferred (D-08) | Cần quyết định mới và xác minh gửi email trước khi bật |
| Landing polish | P1 | Giao diện landing tối giản |

Out of scope: AI/ML, automatic study scheduling, estimated-hour optimization, notifications, LMS, groups, native app, offline-first, calendar export/sync, upload tài liệu, public profile, analytics/grades tracker, quản trị hệ thống, subscription. Không thêm tính năng vì giả định thể lệ cuộc thi.

## 3. Design overview
- Modular monolith cloud-first: Next.js App Router (presentation + thin server application/data access), Supabase managed PostgreSQL/Auth (identity + storage of structured records).
- Next.js server components render private reads; Server Actions mutate; Route Handlers only for auth callback or genuine endpoint needs. User-scoped Supabase server client with verified auth cookie, never admin key.
- Database relations: profiles → semesters → courses → assignments/class_schedules/notes; notes có thể liên kết assignment cùng course. Direct owner identifiers + composite foreign keys proposed for independent RLS and structural isolation.
- Dashboard derived at read time, no scheduled jobs or aggregate tables. All local calendar/day logic uses Asia/Ho_Chi_Minh provisionally; absolute deadlines stored as timestamptz.
- See DATABASE and ARCHITECTURE for the Phase 2 schema and request flow.

## 4. Decision ledger

### LOCKED — brief đã xác nhận
| ID | Decision |
|---|---|
| D-01 | StudyTrack là academic planner Web gọn, ứng dụng độc lập, không tái sử dụng desktop architecture/code. |
| D-02 | Next.js App Router + TypeScript + Tailwind + shadcn/ui + Supabase PostgreSQL/Auth/JS; Vercel free tier. |
| D-03 | Không AI/ML, không mở rộng scope MVP. |
| D-04 | Starter Kit thiết kế trước; không application code; review trước khi triển khai. |
| D-05 | Free-tier deployment là mục tiêu, không tự mua dịch vụ. |
| D-06 | Bản phát hành đầu dùng email/password cho tài khoản demo tạo trước. Tắt public signup và anonymous sign-in tại Supabase. |
| D-07 | Giao diện tiếng Việt. |
| D-08 | Hoãn Notes và khôi phục mật khẩu. AC-18 và nhánh recovery của AC-03 là N/A cho bản phát hành này. |
| D-09 | Owner duyệt review và cho phép Phase 1 foundation, bao gồm khởi tạo Git local. Các phase sau cần ủy quyền riêng. |
| D-10 | Owner duyệt Phase 2: Supabase local, migrations, demo-only auth và kiểm thử RLS với hai tài khoản. |
| D-11 | Owner duyệt Phase 3: CRUD học kỳ, môn học, bài tập và chọn học kỳ hiện hành. Thực hiện trên `feat/academic-crud`, kiểm thử theo AC và mở PR vào `develop`. |
| D-12 | Owner duyệt Phase 4 trên `feat/calendar-dashboard` với CRUD lịch học, lịch tuần và dashboard. Kiểm thử AC-07–10, AC-16 và mở PR vào `develop`. |
| D-13 | Owner duyệt merge PR #2 vào `develop` và triển khai Phase 5. Rà soát mobile, khả năng truy cập và hiệu năng dashboard theo AC-17 và AC-19, rồi mở PR vào `develop`. |
| D-14 | Owner duyệt merge PR #3 vào `develop` và chạy kiểm thử local Phase 6 theo AC-20 từ `develop` đã cập nhật. Migration hosted, deploy và smoke test HTTPS chờ phê duyệt môi trường. |
| D-16 | Owner duyệt mock StudyTrack cho toàn bộ giao diện và hiệu ứng chuyển trang, mở tab. Giữ nguyên nghiệp vụ. Dashboard dùng lại thao tác hoàn thành bài, hiển thị lịch hôm nay và liên kết đến lịch tuần. Không thay đổi schema hay cấu hình triển khai. |

### BASELINE — thiết kế sau review
| ID | Decision | Rationale |
|---|---|---|
| P-01 | Single Next.js app, Supabase JS, no Prisma; server-side mutations/reads | giảm boilerplate |
| P-02 | Direct owner_id trên mỗi bảng con, composite FK xuyên chain, RLS trực tiếp; profiles 1:1 Auth | ngăn liên kết cross-tenant ở DB, query RLS đơn giản |
| P-03 | Tối đa một semester active ở DB. Thao tác ứng dụng tạo/chuyển active qua giao dịch theo owner. Tự chọn học kỳ mới nếu trước đó owner không còn học kỳ nào. | active state nhất quán |
| P-04 | Restrict delete parent nếu còn children; user xóa/unlink dependency trước, confirmation | tránh cascade mất dữ liệu |
| P-05 | Nullable assignment deadline; risk theo thời gian/status, priority chỉ để hiển thị/sort | không giả vờ dự đoán workload |
| P-06 | Fixed academic timezone Asia/Ho_Chi_Minh; lịch tuần Monday–Sunday | đơn giản, phù hợp sinh viên VN |
| P-07 | Calendar class recurrence trong dates của semester; không auto xử lý holiday/conflict | scope nhỏ |
| P-08 | Hoãn Notes và recovery theo D-08; không storage/upload | giảm phạm vi bản phát hành đầu |
| P-09 | Status COMPLETED là trạng thái của task, không phải risk overdue; completion rate 0 khi empty | nhất quán |
| P-10 | Auth demo email/password với hai tài khoản demo riêng theo D-06 | tránh phụ thuộc SMTP mặc định |
| P-11 | Test-first cho pure domain/security; Vitest + Playwright và Supabase local integration là đề xuất tooling | verify theo phase |

### OPEN — cần owner quyết định
| ID | Question | Recommendation / gate |
|---|---|---|
| O-01 | Thể lệ về dự án phái sinh, e-portfolio, nộp theo nhóm, và quyền truy cập của giám khảo? | Owner xác nhận trước khi chốt phương án nộp và phát hành. |
| O-04 | Deadline, quyền GitHub, điều kiện Vercel Hobby và dung lượng Supabase Free? | Owner xác nhận trước khi cấp quyền thao tác hosted. Giữ thông tin bí mật ngoài chat và repo. |

O-02 được duyệt cho Phase 1 theo D-09. Trước Phase 2, kiểm tra thiết kế giao dịch và quyền thực tế theo DATABASE. O-03 đã chốt ở D-06. O-05 đã chốt ở D-07 và D-08.

Assumptions: một developer, khoảng 5–6 ngày, traffic cuộc thi nhỏ, user nhập tay dữ liệu, default local time Việt Nam, không có SLA. Không có deadline chính thức hoặc quota cam kết; phải xác minh trước release.

## 5. Success criteria and limitations
Academic CRUD có thể thực hiện end-to-end; dữ liệu bền vững khi reload; calendar và dashboard thống nhất; Student A/B bị cô lập cả đường UI và DB API; release build chạy và kiểm thử URL HTTPS. Đối chiếu AC matrix, không ghi “đã hoạt động” nếu chưa chạy.
Risk indicator không đo thời lượng/nỗ lực; workload theo đếm đầu việc; không tự tối ưu lịch. Hosting free có quota/pausing; demo backup bằng video/screenshots dữ liệu giả nếu cần (không thay cho deployment test).

## 6. Review checkpoints and references
- Phase 0 chốt ledger, schema/FR/AC, auth và quy chế.
- Phase 2 xác thực migration/RLS; Phase 6 triển khai chỉ sau scope sign-off.
- Tài liệu kỹ thuật và official hosting references ở ARCHITECTURE.md. Điều kiện nhà cung cấp có thể thay đổi.
