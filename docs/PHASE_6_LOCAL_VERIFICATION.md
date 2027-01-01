# Kiểm thử local Phase 6

Phạm vi D-14 là cổng local của Phase 6. PR #3 được merge vào `develop` tại `b2de88e`. Bộ kiểm thử chạy từ checkout sạch của `6465488`, trên nhánh làm việc `chore/phase6-local-verification`. Commit này bổ sung cách chọn stack kiểm thử qua `STUDYTRACK_TEST_STACK` và tài liệu chạy lại.

## Môi trường và lệnh

Windows build 26300, Docker 29.8.0, Node.js 24.14.1, npm 11.11.0, Next.js 16.5.3, Supabase CLI 3.8.0, PostgreSQL 17.12 và Microsoft Edge 159.0.4402.78. Stack `studytrack-phase6` dùng volume mới và API local tại `127.0.0.1:45421`. Playwright chạy production build tại `127.0.0.1:3219`, với `TZ=America/New_York` và dữ liệu giả.

| Lệnh | Kết quả |
|---|---|
| `npm ci --no-audit --no-fund --cache D:/Code/StudyTrack/.npm-cache/phase6-npm` | Cài 206 gói trên checkout sạch từ lockfile. |
| `npm ci --offline --no-audit --no-fund --cache D:/Code/StudyTrack/.npm-cache/phase6-npm` | Cài lại 206 gói tại `6465488` từ cache đã tạo. |
| `supabase start --workdir .npm-cache/phase6-local --output json` | Stack mới áp dụng `20261227150237_studytrack_schema.sql`. Catalog xác nhận phiên bản migration `20261227150237` và RLS bật trên cả 5 bảng ứng dụng. |
| `npm run lint` | Qua, 0 cảnh báo ESLint. |
| `npm run typecheck` | Qua, tạo type route và chạy `tsc --noEmit`. |
| `npm test` | 34/34 unit. |
| `npm run test:integration` | 20/20 integration. |
| `npm run build` | Qua trên checkout sạch. Tệp môi trường duy nhất trong checkout là `.env.example`. |
| `npm run test:e2e` | 13/13 trên Edge. Playwright tự chạy lại production build. |
| `supabase stop --workdir .npm-cache/phase6-local --project-id studytrack-phase6` | Đã dừng stack. Kiểm tra trước khi dừng xác nhận 0 tài khoản và 0 dòng trong cả 5 bảng ứng dụng sau khi dọn fixture. |

## Chạy lại trên HEAD của PR #4 khi review

Lượt review chạy từ bản trích xuất sạch của `3c323b49e9c37f9bc8eabfe7f0825871700ddb0a`. Phần chênh từ `6465488` đến commit này chỉ gồm tài liệu Markdown. Lượt review dùng Node.js 24.14.1, npm 11.11.0, Docker 29.8.0 và một stack local mới tại `127.0.0.1:45421`. Playwright chạy Edge với `TZ=America/New_York`.

| Lệnh | Kết quả |
|---|---|
| `npm ci --offline --no-audit --no-fund --cache D:/Code/StudyTrack/.npm-cache/phase6-npm` | Cài 206 gói từ lockfile. |
| `npm run lint` | Qua. |
| `npm run typecheck` | Qua. |
| `npm test` | 34/34 unit qua. |
| `.\node_modules\.bin\supabase.cmd start --workdir .npm-cache/pr4-review-10a1f0690e-local --output json` | Áp dụng `20261227150237_studytrack_schema.sql` trên stack mới và xác nhận phiên bản trong lịch sử migration. |
| `npm run test:integration` | 20/20 integration qua. |
| `npm run build` | Qua. Next.js cảnh báo phát hiện hai lockfile vì bản trích xuất nằm trong thư mục repo. |
| `npm run test:e2e` | 13/13 trên Edge qua, gồm các độ rộng 360, 390 và 1280 px. |
| `.\node_modules\.bin\supabase.cmd stop --workdir .npm-cache/pr4-review-10a1f0690e-local --project-id studytrack-pr4-review-10a1f0690e` | Đã dừng stack local. |

Khối PowerShell đã sửa trong README được kiểm tra trên cùng bản mã. Khi cổng bận, khối dừng trước khi tạo stack. Khi mô phỏng lỗi `supabase start`, khối bỏ qua các lệnh test và chỉ gọi dọn project của lượt đó. Lượt chạy thật qua 20/20 integration và 13/13 E2E rồi dừng stack local.

## Bằng chứng nghiệm thu

| Phạm vi | Kết quả local |
|---|---|
| FR-01, FR-02, FR-11 · AC-01–03 | Đăng nhập demo, hồ sơ, điều hướng bảo vệ, chặn phiên không hợp lệ và đăng xuất. Integration xác nhận Auth chặn đăng ký công khai và đăng nhập ẩn danh. |
| FR-03–07, FR-10 · AC-04–11, AC-15–16 | CRUD, học kỳ hiện hành, xác nhận xóa, giới hạn phụ thuộc, lịch tuần và deadline theo múi giờ Việt Nam, tiến độ và khối lượng trên dashboard. |
| NFR-01, NFR-02, NFR-05 · AC-12–14 | Hai tài khoản dùng Data API với quyền thông thường. Kiểm tra chéo chủ sở hữu, khóa ngoại, quyền khách, RLS, grants và tính nhất quán khi cập nhật đồng thời. |
| FR-09, NFR-03 · AC-17 | E2E qua các luồng điều hướng, CRUD, focus, thông báo và reflow ở 360, 390 và 1280 px. Phase 5 đã ghi kiểm tra lỗi dịch vụ thủ công. [Báo cáo Phase 5](PHASE_5_VERIFICATION.md) |
| FR-08 · AC-18 và nhánh khôi phục của AC-03 | N/A theo D-08. |
| NFR-04, NFR-08 · AC-19 | E2E xác nhận số đếm vượt giới hạn API, danh sách tối đa 5 mục mỗi trang và cô lập cache khi đổi tài khoản. Kết quả đo loopback ở bảng dưới. |
| NFR-07 · AC-20 | PASS trên `6465488` và `3c323b4`. Cài từ lockfile, lint, typecheck, unit, integration, build và E2E đều qua. |
| NFR-06 · AC-21–22 | Chờ phê duyệt môi trường. Xác minh HTTPS, điều kiện free tier và smoke test với hai tài khoản trên hosted thuộc bước tiếp theo. |
| NFR-06, NFR-07 · AC-23 | Đã ghi commit, migration và bằng chứng local. URL, kết quả kiểm tra hosted và ký duyệt phát hành đang chờ. |

| Dữ liệu dashboard sau một lượt làm nóng tại `6465488` | Lượt đo | Trung vị | Tối đa |
|---|---:|---:|---:|
| 3 môn, 45 bài | 7 | 449 ms | 486 ms |
| 3 môn, 1.095 bài | 5 | 445 ms | 464 ms |

Cách dựng stack và chạy lại bộ test nằm trong [README](../README.md). Kiểm tra thiết bị thật, Safari và phần mềm đọc màn hình nằm ngoài lượt kiểm thử Edge này.

## Điều kiện tiếp tục

Owner cần xác nhận Supabase project ref và Vercel project, điều kiện Vercel Hobby và Supabase Free, phiên bản PostgreSQL hosted và quyền áp dụng migration, deploy và chạy smoke test HTTPS. Xác minh cấu hình demo-only và quyền truy cập của giám khảo trước khi phát hành. Nếu Supabase tạm dừng dự án, owner khôi phục trong dashboard rồi chạy lại smoke test. Khi cần quay lui, dùng deployment trước đã xác minh nếu tương thích schema. Với lần phát hành đầu, vô hiệu hóa deployment lỗi và xử lý dữ liệu theo kế hoạch được owner duyệt. [Checklist phát hành](ARCHITECTURE.md#release-checklist)
