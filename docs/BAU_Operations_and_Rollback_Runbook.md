# BAU Operations, Incident Response & Rollback Runbook — Overlord Toys

Tài liệu vận hành thường nhật (BAU Runbook) phục vụ bàn giao sau Cổng phát hành G5 (Chương 4.3).

---

## 1. Quy trình Cài đặt & Triển khai Chuẩn (Deployment SOP)

### 1.1. Biến môi trường bắt buộc (`.env.local` / Vercel Environment Variables)
| Biến môi trường | Mục đích | Phạm vi |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Endpoint dự án Supabase | Public / Server |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Khóa công khai áp dụng RLS | Public / Server |
| `SUPABASE_SERVICE_ROLE_KEY` | Khóa quản trị dùng cho Admin & Webhook (TUYỆT ĐỐI không gắn prefix `NEXT_PUBLIC_`) | Server-only |
| `PAYOS_CLIENT_ID`, `PAYOS_API_KEY`, `PAYOS_CHECKSUM_KEY` | Xác thực tạo link thanh toán & chữ ký Webhook PayOS | Server-only |
| `RESEND_API_KEY` / `SMTP_*` | Gửi email xác nhận đơn hàng tự động | Server-only |

### 1.2. Các bước kiểm tra trước khi Deploy Production (Pre-flight Checklist)
1. Chạy `npm test` — đảm bảo 100% Unit/Integration Tests đạt `PASS`.
2. Chạy `npm run build` — đảm bảo 0 lỗi TypeScript/Next.js build.
3. Kiểm tra không có file `.env` chứa secret bị commit lên Git.
4. Xác nhận `NODE_ENV=production` đã khóa `/api/dev/force-paid`.

---

## 2. Quy trình Nạp & Cập nhật Dữ liệu Thường nhật (BAU Ingestion Runbook)

1. **Thêm / Cập nhật Sản phẩm:**
   - Đăng nhập tài khoản có `profiles.role = 'admin'` tại `/login` → truy cập `/admin/products`.
   - Upload ảnh trực tiếp lên Supabase Storage bucket qua `ProductForm.tsx` (khuyến nghị ảnh `.webp`/`.png` < 1MB).
   - Cập nhật tồn kho (`stock`) và giá bán (VNĐ nguyên dương).
2. **Xử lý Đơn hàng hàng ngày:**
   - Truy cập `/admin/orders`, lọc các đơn trạng thái `pending` / `processing` / `paid`.
   - Mở `OrderDetailModal` để kiểm tra danh sách sản phẩm (`order_items`) và thông tin giao hàng.
   - Chuyển trạng thái theo vòng đời chuẩn: `pending` → `paid`/`processing` → `shipped` → `completed` (hoặc `cancelled`).
3. **Sao lưu Cơ sở dữ liệu (Database Backup):**
   - Supabase tự động backup hàng ngày; trước mọi đợt thay đổi schema SQL, thực hiện snapshot thủ công qua Supabase Dashboard → Database → Backups.

---

## 3. Kịch bản Ứng phó Sự cố Khẩn cấp (Incident Response Playbook)

| Mức độ | Ví dụ sự cố | SLA Phản hồi | Hành động tức thời |
|---|---|---|---|
| **Sev 1 (Critical)** | Sập trang Checkout, lỗi Webhook PayOS không cập nhật `paid`, rò rỉ dữ liệu | < 15 phút | Kích hoạt Rollback ngay (Mục 4), kiểm tra Vercel Logs & PayOS Dashboard |
| **Sev 2 (High)** | Không gửi được email xác nhận, Admin không upload được ảnh | < 1 giờ | Kiểm tra quota Resend/SMTP hoặc Supabase Storage Policy, chuyển fallback |
| **Sev 3 (Medium)** | Lỗi hiển thị ngôn ngữ/UI trên mobile, sai gợi ý search | < 24 giờ | Tạo ticket trên Backlog, vá ở bản hotfix kế tiếp |
| **Sev 4 (Low)** | Lỗi chính tả, căn lề nhỏ | Sprint sau | Đưa vào Product Backlog |

---

## 4. Cơ chế Rollback Khẩn cấp (Mục tiêu RTO < 8–10 phút; Thực tế < 2 phút)

Khi bản phát hành mới trên Vercel gây sự cố Sev 1:

1. **Bước 1 (00:00 – 00:30):** Truy cập **Vercel Dashboard → Project `overlord-toys` → Deployments**.
2. **Bước 2 (00:30 – 01:00):** Chọn bản Deployment ổn định gần nhất trước đó (có trạng thái `Ready` và đã qua kiểm thử UAT).
3. **Bước 3 (01:00 – 01:30):** Nhấn dấu `...` → chọn **Instant Rollback** và xác nhận. Traffic Production tự động trỏ về bản ổn định trong < 10 giây mà không cần build lại.
4. **Bước 4 (01:30 – 02:30):** Nếu có thay đổi Database Schema gây lỗi, chạy script hoàn tác (`DOWN` migration) hoặc khôi phục Point-in-Time Recovery trên Supabase.
5. **Bước 5 (02:30 – 05:00):** Kiểm tra nhanh (Smoke Test) 3 luồng: Home/Search → Checkout COD → Admin Login, sau đó gửi thông báo sự cố và lập báo cáo Post-mortem 5 Whys.
