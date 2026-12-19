# Architecture Decision Records (ADRs) — Overlord Toys E-Commerce Platform

Tài liệu này lưu vết 05 quyết định kiến trúc công nghệ trọng yếu của dự án **Overlord Toys** theo chuẩn QLDAPM (Chương 3.4).

---

## ADR-01: Lựa chọn Next.js 15 (App Router) kết hợp Supabase (PostgreSQL, Auth, Storage)

- **Trạng thái:** Accepted
- **Bối cảnh:** Dự án có thời lượng 15 tuần với nhóm 4–5 sinh viên, cần triển khai đồng thời Storefront SSR/SEO, xác thực phân quyền (Guest/Customer/Admin), lưu trữ ảnh sản phẩm và API Webhook thanh toán.
- **Phương án xem xét:**
  1. React SPA + Node.js/Express + MySQL tự triển khai.
  2. **Next.js 15 App Router + Supabase (BaaS PostgreSQL + Auth + Storage) + Vercel.**
- **Quyết định:** Chọn Phương án 2.
- **Hệ quả:**
  - *Tích cực:* Rút ngắn ~35% thời gian dựng hạ tầng Auth/Storage/Deployment; bảo vệ route `/admin/*` và `/account/*` tập trung tại `src/middleware.ts`; hỗ trợ Server Components giúp tối ưu tốc độ tải trang và SEO.
  - *Tiêu cực & Kiểm soát:* Phụ thuộc vào chính sách RLS của Supabase; khắc phục bằng việc viết rõ các policy trong `supabase/*.sql` và chỉ dùng `createAdminClient()` ở phía server cho tác vụ Admin/Webhook.

---

## ADR-02: Áp dụng Factory Pattern cho Cổng Thanh toán (`PaymentFactory`)

- **Trạng thái:** Accepted
- **Bối cảnh:** Hệ thống cần hỗ trợ nhiều phương thức thanh toán (PayOS QR/chuyển khoản tức thời, COD thanh toán khi nhận hàng, và mở rộng VNPay ở Phase 2) mà không làm phình to hoặc gây lỗi dây chuyền trong `src/app/api/checkout/route.ts`.
- **Quyết định:** Tách lớp trừu tượng `IPaymentProvider` (`src/lib/payment/types.ts`), cài đặt riêng `PayOSProvider.ts` và `CODProvider.ts`, điều phối qua `PaymentFactory.ts`.
- **Hệ quả:**
  - *Tích cực:* Đạt nguyên lý Open/Closed (OCP); dễ bổ sung VNPay/Momo ở Phase 2 mà không sửa logic tính tiền hay tạo đơn cốt lõi.
  - *Tiêu cực:* Tăng nhẹ số lượng tệp mã nguồn; dễ kiểm soát nhờ TypeScript strict typing.

---

## ADR-03: Chuẩn hóa Giá gốc VND trong Database và Đổi Hiển thị Tiền tệ/Ngôn ngữ theo Account Settings

- **Trạng thái:** Accepted
- **Bối cảnh:** Khách hàng sưu tầm mô hình có cả người dùng Việt Nam và quốc tế (EN/VI). Nếu lưu song song hai loại tiền tệ trong DB sẽ phát sinh sai lệch kế toán và lỗi khi đối soát Webhook PayOS (chỉ nhận VND).
- **Quyết định:** Lưu 100% giá sản phẩm, phí ship, voucher và đơn hàng bằng `BIGINT` (VND) trong PostgreSQL; dùng `src/lib/account-settings.ts` (`VND_TO_USD_RATE = 25000`) và component `Price.tsx` để định dạng hiển thị theo ngôn ngữ lưu trong `localStorage` của từng user.
- **Hệ quả:**
  - *Tích cực:* Bảo toàn tính toàn vẹn tài chính 100% khi thanh toán PayOS; trải nghiệm đổi EN/VI tức thời không tốn round-trip database.
  - *Tiêu cực:* Cài đặt chưa tự đồng bộ giữa nhiều thiết bị (đã ghi nhận vào Phase 2 để chuyển lên bảng `profiles` nếu cần).

---

## ADR-04: Tìm kiếm Song ngữ Anh–Việt Không dấu và Mở rộng Từ đồng nghĩa

- **Trạng thái:** Accepted
- **Bối cảnh:** Tên sản phẩm đồ chơi sưu tầm thường là tiếng Anh (ví dụ: *Gundam*, *RC Drift Supercar*, *Action Figure*), nhưng người dùng Việt Nam thường gõ tiếng Việt có dấu hoặc không dấu (*"xe dieu khien"*, *"mô hình người máy"*, *"tượng hải tặc"*).
- **Quyết định:** Xây dựng bộ chuẩn hóa Unicode NFD (bỏ dấu, đổi `đ -> d`) kết hợp bảng `SYNONYM_GROUPS` trong `src/lib/search.ts`, kết hợp debounce 180ms tại `ProductSearchForm.tsx` và API `/api/products/suggestions`.
- **Hệ quả:**
  - *Tích cực:* Tăng mạnh tỷ lệ tìm thấy sản phẩm mà không cần triển khai hạ tầng Elasticsearch/Algolia tốn phí.
  - *Tiêu cực:* Khi danh mục vượt >5.000 SKU cần nâng cấp sang PostgreSQL Full-Text Search (`tsvector`) hoặc `pg_trgm`.

---

## ADR-05: Tách biệt Cơ chế Kiểm thử Nội bộ và Cứng hóa Endpoint Bảo mật (Security Hardening)

- **Trạng thái:** Accepted (sau Security Audit Sprint 5 — Defect DEF-001 / Sev 1)
- **Bối cảnh:** Trong quá trình phát triển PayOS trên localhost (không nhận được webhook public), nhóm từng tạo endpoint `GET /api/dev/force-paid` dùng `createAdminClient()` để ép trạng thái đơn `pending -> paid`. Nếu để lộ lên Production sẽ tạo lỗ hổng nghiêm trọng cho phép bất kỳ ai đánh dấu đã thanh toán toàn bộ đơn hàng.
- **Quyết định:** Chặn hoàn toàn endpoint khi `NODE_ENV === "production"` (HTTP 403), vô hiệu hóa method `GET` (HTTP 405), yêu cầu `POST` có phiên đăng nhập Admin hợp lệ ở môi trường local, đồng thời bổ sung Unit Test tự động kiểm chứng.
- **Hệ quả:** Loại bỏ 100% rủi ro gian lận thanh toán qua endpoint dev; đảm bảo tiêu chuẩn Security Audit trước Cổng phát hành G5.
