# Kiểm thử Phase 5

| Phạm vi | Kết quả |
|---|---|
| FR-09, NFR-03 và AC-17 | Kiểm tra thao tác và reflow ở 360, 390, 1280 px trên Edge |
| NFR-04, NFR-08 và AC-19 | Dashboard warm dưới mục tiêu khoảng 3 giây trên môi trường local. Số đếm, phân trang và cô lập người dùng được kiểm thử với số bài vượt giới hạn Data API |
| AC-18 | N/A theo D-08 |

Phase 5 bắt đầu từ `develop` tại `240d847` sau khi merge PR #2. Stack kiểm thử dùng migration `20261227150237_studytrack_schema.sql`. Thay đổi gồm menu nhận diện trang hiện hành, xử lý chuỗi dài, focus khi báo lỗi, hủy xác nhận xóa bằng Escape và thao tác thử lại khi tải lỗi. Các quy tắc dashboard, dashboard queries và schema giữ nguyên theo hợp đồng Phase 4.

## AC-17

- [responsive.spec.ts](../tests/e2e/responsive.spec.ts) mở tất cả trang P0 và kiểm tra CRUD học kỳ, môn học, bài tập, ca học tại mỗi độ rộng. Bộ kiểm thử kiểm tra trang và điều khiển nằm trong chiều ngang viewport, kể cả khi tên có đoạn liền chữ dài. Luồng cũng kiểm tra lưu hồ sơ, thông báo hợp lệ và không hợp lệ, trạng thái rỗng, liên kết bỏ qua điều hướng, focus nhìn thấy, Escape, Enter, Tab, tên điều khiển và tương phản chữ tối thiểu 4,5:1 cho các mẫu menu và lỗi.
- Kiểm tra trực quan dashboard 360 px và lịch tuần 1280 px với dữ liệu giả. Dashboard đọc được các con số và nhãn ngày. Lịch hiển thị đủ 7 ngày và form nằm trong viewport ngang.
- Kiểm tra lỗi dịch vụ trên stack riêng. Tạm pause container `supabase_rest_studytrack-phase4` khi mở **Môn học** để quan sát thông báo đang tải, rồi unpause và xác nhận trang hiện. Sau đó stop container khi mở **Tổng quan** để kiểm tra thông báo lỗi và focus. Khởi động lại container rồi dùng Tab và Enter trên **Thử lại** để xác nhận dashboard và bài tập xuất hiện.
- Điều kiện kiểm tra là Edge trên Windows với viewport giả lập. Thiết bị thật, Safari và phần mềm đọc màn hình chưa được kiểm tra.

## AC-19

Next.js 16.5.3 production build, Node 24.14.1, npm 11.11.0, Edge 159.0.4402.78, Windows và Supabase Docker local. Next chạy tại `127.0.0.1:3219`, API tại `127.0.0.1:45421`, không giả lập độ trễ. Ngày giờ ứng dụng theo `Asia/Ho_Chi_Minh` với tiến trình kiểm thử đặt `America/New_York`.

[dashboard-performance.spec.ts](../tests/e2e/dashboard-performance.spec.ts) đo từ lúc bắt đầu reload đến khi Playwright thấy vùng tiến độ sau DOMContentLoaded. Mỗi bộ dữ liệu có một lượt làm nóng riêng trước khi lấy mẫu. Kết quả local chỉ áp dụng cho cấu hình trên.

| Build | Dữ liệu một học kỳ | Mẫu (ms) | Trung vị (ms) | Max (ms) |
|---|---|---|---:|---:|
| Trước Phase 5 | 3 môn, 45 bài | 509, 360, 384, 455, 426, 118, 159 | 384 | 509 |
| Trước Phase 5 | 3 môn, 1.095 bài | 519, 443, 357, 143, 150 | 357 | 519 |
| Phase 5 | 3 môn, 45 bài | 426, 428, 420, 409, 406, 441, 429 | 426 | 441 |
| Phase 5 | 3 môn, 1.095 bài | 421, 405, 437, 440, 438 | 437 | 440 |

- Với 1.095 bài, dashboard đếm đúng 876 bài chưa hoàn thành, 219 bài đã hoàn thành và 292 bài quá hạn. E2E kiểm tra giới hạn 5 bài trên danh sách sắp đến hạn và 5 bài mỗi trang quá hạn. [Test tích hợp](../tests/integration/dashboard.test.ts) kiểm tra lại số đếm chính xác và trang cuối vượt quá dòng thứ 1.000.
- Hai phiên trình duyệt và lần đổi tài khoản trong cùng phiên chỉ thấy dữ liệu của tài khoản đã đăng nhập. Phản hồi dashboard có `Cache-Control: private, no-store`. Bộ tích hợp chạy lại kiểm tra RLS và khóa ngoại với hai danh tính.
- Kiểm tra log app trong các lượt đo và lỗi mô phỏng bằng cách rà dòng log lỗi và tìm mẫu email fixture, JWT, Authorization, token hoặc cookie nhạy cảm. Mẫu lỗi mô phỏng chỉ gồm thông báo chung và mã digest. Thời gian qua mạng đến Vercel và Supabase hosted sẽ được đo ở Phase 6.

## Chạy lại

Dùng khối PowerShell trong mục [Stack kiểm thử riêng](../README.md#stack-kiểm-thử-riêng). Khối này đặt `STUDYTRACK_TEST_STACK` theo tên của stack vừa tạo và cấu hình Edge với `TZ=America/New_York`. Để chỉ chạy các ca E2E Phase 5 trên production build, thay dòng `npm run test:e2e` trong khối bằng `npm run test:e2e -- responsive dashboard-performance`. Nếu kiểm tra thủ công lỗi dịch vụ, dùng container `supabase_rest_$testProject` của lượt chạy và khôi phục ngay sau phép thử.

| Lệnh | Kết quả |
|---|---|
| `npm run lint` | Qua |
| `npm run typecheck` | Qua |
| `npm test` | 34/34 |
| `npm run test:integration` | 20/20 |
| `npm run test:e2e` | 13/13 |
| `npm run build` | Qua |

Phase 6 cần owner duyệt môi trường deploy, điều kiện free tier và quyền chạy smoke test HTTPS theo AC-20–23.
