# StudyTrack — Development Starter Kit

**Phiên bản:** 0.2 · Owner đã duyệt thiết kế và giao Phase 1 · 2026-12-25

StudyTrack là ứng dụng web quản lý hoạt động học tập cá nhân cho sinh viên. Đây là nhánh web độc lập, rút gọn từ các ý tưởng nghiệp vụ của SmartStudyPlanner, không phải port desktop và không phải dịch vụ tạo e-portfolio. Nhà tài trợ đã có công cụ e-portfolio, do đó sản phẩm tập trung vào giá trị sử dụng hàng ngày.

## Quyết định phát hành đầu

Giao diện tiếng Việt. Đăng nhập email/password dành cho tài khoản demo tạo trước. Hoãn Notes và khôi phục mật khẩu. Quyết định và bước duyệt tiếp theo nằm trong SDD D-06–D-09.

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

Chi phí mục tiêu: 0 USD nếu điều kiện sử dụng và hạn mức free tier đáp ứng. Chưa có tài khoản/dịch vụ được cấu hình, chưa có URL deploy. Hướng dẫn setup cụ thể, lệnh scripts và URL sẽ được cập nhật sau Phase 1 và Phase 6 từ những gì đã thực sự kiểm chứng.

## Trạng thái tài liệu

- **LOCKED:** Ràng buộc do owner xác nhận/yêu cầu trong brief hiện tại.
- **PROPOSED:** Thiết kế cụ thể đề xuất để review; không phải quyết định owner đã duyệt.
- **OPEN:** Cần owner quyết định trước phase liên quan.
- Khi có xung đột: LOCKED > quyết định owner đã ghi > baseline PROPOSED; báo cáo và dừng ở phần mâu thuẫn, không tự ý sửa contract.
