# StudyTrack — Development Starter Kit

**Phiên bản:** 0.2 · Nền tảng Phase 1 · 2026-12-25

StudyTrack là ứng dụng web quản lý hoạt động học tập cá nhân cho sinh viên. Đây là nhánh web độc lập, rút gọn từ các ý tưởng nghiệp vụ của SmartStudyPlanner, không phải port desktop và không phải dịch vụ tạo e-portfolio. Nhà tài trợ đã có công cụ e-portfolio, do đó sản phẩm tập trung vào giá trị sử dụng hàng ngày.

## Quyết định phát hành đầu

Giao diện tiếng Việt. Đăng nhập email/password dành cho tài khoản demo tạo trước. Hoãn Notes và khôi phục mật khẩu. Quyết định và bước duyệt tiếp theo nằm trong SDD D-06–D-09.

## Chạy local

Dùng Node.js 24.x và npm 11.x. Phiên bản dùng để kiểm tra Phase 1 là Node `24.14.1` và npm `11.11.0`.

```sh
npm ci
npm run dev
```

Mở [localhost:3000](http://localhost:3000). Trang `/login` thông báo trạng thái tài khoản demo trong Phase 1. Có thể chạy web và build mà không cần tài khoản hoặc biến môi trường. Khi Phase 2 được duyệt, dùng `.env.example` làm mẫu cho `.env.local` và lấy URL cùng publishable key từ Supabase được phê duyệt.

```sh
npm run lint
npm run typecheck
npm test
npm run build
npm run start
```

`typecheck` tạo kiểu route trước khi chạy TypeScript. `npm test` chạy unit test cho cấu hình Supabase. ESLint dùng trực tiếp rule Next.js và TypeScript để giữ tương thích với ESLint 10. `clsx` và `tailwind-merge` hỗ trợ gộp class cho component shadcn/ui.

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
