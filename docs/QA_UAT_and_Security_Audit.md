# Kế hoạch QA, Security Audit & Kịch bản Nghiệm thu UAT — Overlord Toys

Tài liệu minh chứng Chương 4.1 và 4.2 (Đảm bảo chất lượng, Defect Triage Log & Nghiệm thu UAT theo 3 Personas).

---

## 1. Tổng hợp Kết quả Kiểm thử Tự động (Unit & Security Tests)

- **Công cụ:** Vitest (`npm test`)
- **Phạm vi kiểm thử tự động:**
  1. `src/lib/__tests__/search.test.ts` — Chuẩn hóa tiếng Việt không dấu, mở rộng từ đồng nghĩa Anh–Việt, khớp sản phẩm/danh mục.
  2. `src/lib/__tests__/vouchers.test.ts` — Tính phí ship, freeship đơn đầu / đơn ≥ 1 triệu, mã giảm giá cố định & phần trăm (`OVERLORD50`, `WELCOMENEW`, `BIGSALE200`).
  3. `src/lib/__tests__/account-settings.test.ts` — Định dạng tiền tệ VND/USD, chuyển đổi legacy setting, sanitize JSON lỗi.
  4. `src/app/api/dev/force-paid/__tests__/route.test.ts` — Kiểm chứng Security Hardening (chặn `GET` 405, chặn Production 403, chặn chưa đăng nhập 401).

---

## 2. Sổ Phân loại Lỗi (Defect Triage Log — Chuẩn IEEE Sev 1–Sev 4)

| Mã lỗi | Mức độ | Mô tả sự cố | Trạng thái | Cách khắc phục |
|---|---|---|---|---|
| **DEF-001** | **Sev 1** | Endpoint `/api/dev/force-paid` cho phép gọi `GET` công khai cập nhật toàn bộ đơn `pending` thành `paid` | **Closed** | Chặn `GET` (405), khóa Production (403), bắt buộc phiên Admin + viết test tự động |
| **DEF-002** | **Sev 2** | Trạng thái đơn hàng giữa trang Admin và trang Customer không đồng bộ, thiếu hiển thị `order_items` trong modal | **Closed** | Đồng bộ enum trạng thái và join `order_items` (commit `85d52e2`) |
| **DEF-003** | **Sev 2** | Ảnh sản phẩm lưu trên Supabase bị Next.js Image chặn do thiếu `remotePatterns` | **Closed** | Cấu hình domain Supabase trong `next.config.ts` (commit `f04a5cd`) |
| **DEF-004** | **Sev 3** | Dropdown gợi ý của Header Search và Shop Search bị mở chồng lên nhau sau khi nhấn Enter | **Closed** | Chỉ mở dropdown khi input đang focus (commit `9d1c7d8`) |
| **DEF-005** | **Sev 3** | Giá trong dropdown gợi ý không đổi theo ngôn ngữ EN/VI | **Closed** | Dùng component `Price` / `formatAccountPrice` đồng bộ (commit `9d1c7d8`) |
| **DEF-006** | **Sev 4** | Logo header chưa cắt viền gọn và thiếu favicon chuẩn | **Closed** | Cập nhật `logo_web_cropped.png` và `src/app/icon.png` (commit `c757c19`) |

---

## 3. Tóm tắt Nghiệm thu UAT theo 3 Personas (24 Kịch bản)

- **Persona 1 — Khách vãng lai (Guest):** 8/8 kịch bản Pass (100%) — Xem trang chủ, tìm kiếm song ngữ, lọc danh mục/giá, xem chi tiết, thêm giỏ, kiểm tra tồn kho, đặt hàng COD guest, chặn truy cập `/admin`.
- **Persona 2 — Khách hàng thành viên (Customer):** 9/9 kịch bản Pass (100%) — Đăng ký/Đăng nhập + callbackUrl, cập nhật hồ sơ, đổi ngôn ngữ EN/VI & giá VND/USD, bật/tắt thông báo email, áp voucher + freeship đơn đầu, thanh toán PayOS, nhận email xác nhận, xem lịch sử đơn.
- **Persona 3 — Quản trị viên (Admin):** 7/7 kịch bản Pass (100%) — Middleware kiểm tra role admin, xem Dashboard thống kê doanh thu/top sản phẩm, tìm kiếm sản phẩm admin, tạo mới + upload ảnh Supabase, sửa/xóa sản phẩm, xem chi tiết & cập nhật trạng thái đơn hàng, kiểm tra chặn `/api/dev/force-paid`.
- **Tổng tỷ lệ UAT Pass:** **24/24 (100% ≥ yêu cầu 95%)** — **0 lỗi Sev 1/Sev 2 còn mở** → **ĐẠT CỔNG G5**.
