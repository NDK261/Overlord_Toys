# Overlord Laptop

Phiên bản phát triển trực tiếp từ Overlord Toys tại commit 4a4d77b. Giữ Next.js 15 App Router, TypeScript, Tailwind, bố cục Overlord, trang Shop, chi tiết, giỏ, checkout, tài khoản, quản trị, PaymentFactory, PayOS và thư xác nhận. Dữ liệu sàn bổ sung cho các bảng sản phẩm và đơn hàng gốc. Không dùng SQLite.

## Chạy trên máy cá nhân

Cài Node 24 và mở terminal tại thư mục chứa package.json. Trên Windows chạy lần lượt

```powershell
npm.cmd ci
npm.cmd test
npm.cmd run build
npm.cmd start -- -H 127.0.0.1
```

Mở [Overlord Laptop](http://127.0.0.1:3000). Dùng npm thay npm.cmd trên macOS hoặc Linux. Khi phát triển dùng npm run dev -- -H 127.0.0.1. Không chạy nhiều máy chủ ghi chung một thư mục PGlite.

## Chế độ trình diễn

Khi không cấu hình hai biến Supabase công khai, server chạy PostgreSQL nhúng qua PGlite. Lần đầu tự nạp dữ liệu trong .overlord-pg. Đặt biến OL_MEMORY=1 trước npm start nếu muốn trình diễn trên bộ nhớ tạm. Chỉ dùng trên localhost, không nhập dữ liệu thật. Menu Vai mẫu cho phép chọn trực tiếp tài khoản, không phải cơ chế xác thực sản xuất. Trang /market là nơi xem đơn mua, quản lý chào bán và quản trị sàn theo quyền.

1. Mở Gợi ý trên trang chủ. Đổi nhu cầu, ngân sách và số kết quả. Dữ liệu mở rộng có 50 mẫu, 49 mẫu còn hàng lúc đầu. Điểm 57,8 và 49,0 trong lab dùng bộ cơ sở, không tính thêm 44 máy mở rộng.
2. Mở /product/m01-atlas-study-14 và chọn GearHub. Mở /product/m02-atlas-pro-15 để thêm ByteHouse. Chưa dùng voucher thì tổng là 31.400.000 đồng. Chọn COD, dùng thông tin giao hàng giả lập. Với sandbox có thể bấm thành công hoặc thất bại trong Đơn mua.
3. Chọn vai ByteHouse và xử lý phần đơn của cửa hàng. Trở về An, hủy phần GearHub khi chưa xác nhận. Chuyển sang TechPort để đăng một mẫu mới từ danh mục. Vai quản trị có thể tắt cửa hàng hoặc ẩn mẫu.
4. Sau 15 phút, giao dịch chờ được kiểm tra hết hạn khi có yêu cầu tiếp theo. Sandbox hoàn tiền bằng bản ghi mô phỏng. Đơn PayOS đã thanh toán không cho tự hủy từng phần khi chưa có quy trình hoàn tiền thực.

## Kết nối Supabase hiện có

Chưa áp dụng thay đổi lên bất kỳ dự án từ xa nào. Sao lưu, thử trên bản sao trước. Không chạy local_fixture.sql trên Supabase. Tệp này chỉ mô phỏng bảng nền trên máy cá nhân.

- Đối chiếu schema sản phẩm, danh mục, hồ sơ, orders và order_items của Overlord gốc. Chạy supabase/overlord_market.sql rồi supabase/laptop_seed.sql nếu muốn nạp ví dụ. Migration bổ sung bảng ol_vendors, ol_offers, ol_parts, ol_log và hàm ol_market. Việc ghi orders và order_items chuyển về máy chủ dùng service_role. Rà soát mọi client cũ trước bước này.
- Gán owner_id của từng ol_vendors cho UUID tài khoản nhà bán đã đăng ký. Dùng profiles.role = admin cho quản trị được ủy quyền. Người mua đăng nhập trước khi checkout trực tuyến. Sản phẩm cũ không bị xóa. Danh mục sàn chỉ hiện mẫu laptop có chào bán hợp lệ. Giá và tồn mua hàng lấy từ ol_offers.
- Đặt NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY và NEXT_PUBLIC_APP_URL qua cấu hình môi trường rồi dựng lại. Không đưa service_role vào frontend. Kiểm tra tên biến trong src/lib/payos.ts và src/lib/smtp.ts trước khi bật dịch vụ. Định tuyến webhook đến /api/webhook/payos. Chưa kiểm chứng webhook, email hoặc đăng nhập với dịch vụ thật. Chưa chuyển dữ liệu sản xuất.
- Trước khi thay thế hệ thống đang bán hàng cần xử lý giao dịch cũ đang chờ, kiểm tra quyền truy cập, ảnh Storage và điều kiện khôi phục. Black-box test với hai phiên người dùng và kết nối độc lập trước khi mở bán. Thông báo trả tiền muộn phải được đối soát riêng.

## Bằng chứng

- docs/tests.txt ghi kết quả 38 kiểm thử. Bộ bổ sung ở src/lib/__tests__/market.test.ts đối chiếu docs/san_laptop_mvp.feature.
- node docs/restore.mjs kiểm tra khôi phục một bản PostgreSQL thử trong bộ nhớ. Không thử thay thế máy chủ thật.
- QLDA_Deliverables chứa Word, PDF, Excel và video demo. Bảng UAT tách kết quả nội bộ khỏi chữ ký người dùng. Thời gian và chi phí là giả định quản trị.
- Các tài liệu cũ trong docs có tên ADR, BAU hoặc QA phản ánh phiên bản đồ chơi ban đầu. Dùng README này và bộ hồ sơ Overlord Laptop cho bản hiện hành.
