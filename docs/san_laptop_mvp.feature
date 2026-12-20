# language: en
Feature: Sàn laptop đa nhà bán lẻ
  Background:
    Given bộ dữ liệu mẫu MVP đã được nạp lại

  @BDD-01 @UC-01
  Scenario: Nhiều cửa hàng cùng bán một mẫu máy
    When khách tìm danh mục theo mã mẫu "M01"
    Then có đúng một mẫu "M01" với giá từ 12500000 VND
    When khách mở chi tiết mẫu "M01"
    Then chào bán được hiển thị theo thứ tự "O102,O101"

  @BDD-02 @UC-02
  Scenario: Gợi ý học tập trong ngân sách
    When khách yêu cầu gợi ý "STUDY" với ngân sách 13000000 VND
    Then các cặp mẫu và chào bán được xếp hạng như sau
      | sku | offerId | priceVnd | score |
      | M01 | O102    | 12500000 | 57.8  |
      | M05 | O106    | 8900000  | 49.0  |
    And không có mẫu nào lặp lại hoặc vượt ngân sách

  @BDD-03 @UC-03
  Scenario: Một giỏ tạo đơn cho hai cửa hàng
    Given giỏ của "B01" có một "O102" và một "O103"
    When "B01" checkout COD với khóa "first-order"
    Then có một đơn tổng với giá trị 31400000 VND
    And đơn tổng có các đơn con sau
      | vendorId | subtotalVnd |
      | V01      | 18900000    |
      | V02      | 12500000    |
    And tồn "O102" là 2 và tồn "O103" là 4

  @BDD-04 @UC-03
  Scenario: Giá thay đổi sau khi thêm vào giỏ
    Given "B01" đã thêm một "O102" ở giá 12500000 VND
    And "V02" đã cập nhật "O102" thành 12900000 VND
    When "B01" checkout COD với khóa "reprice"
    Then máy chủ trả 409 với lỗi dòng "PRICE_CHANGED"
    And giỏ của "B01" còn một "O102" và tồn "O102" vẫn là 3
    And không có đơn mới của "B01"

  @BDD-05 @UC-03
  Scenario: Hai người cùng đặt máy cuối
    Given hai giỏ của "B01" và "B02" đều có một "O105"
    When hai người gửi checkout COD đồng thời với khóa riêng
    Then có đúng một checkout thành công và một checkout bị lỗi dòng "OUT_OF_STOCK"
    And chỉ có một đơn mới và tồn "O105" là 0

  @BDD-06 @UC-03
  Scenario: Gửi lại nguyên yêu cầu checkout sau khi mất phản hồi
    Given giỏ của "B01" có một "O102" và một "O103"
    When "B01" checkout COD với khóa "retry-order"
    And "B01" gửi lại cùng nội dung và khóa "retry-order"
    Then cả hai phản hồi có cùng mã đơn
    And chỉ có một đơn mới và tồn "O102" là 2 và tồn "O103" là 4

  @BDD-07 @UC-04
  Scenario: Sandbox thất bại và kết quả được gửi lại
    Given "B01" đã checkout sandbox một "O102" và một "O103"
    When môi trường sandbox gửi "FAILURE" hai lần cho cùng đơn
    Then thanh toán là "FAILED" và cả hai đơn con là "CANCELLED"
    And tồn "O102" là 3 và tồn "O103" là 5

  @BDD-08 @UC-05
  Scenario: Cửa hàng thử truy cập đơn con của cửa hàng khác
    Given "B01" có đơn con COD thuộc "V02" chứa một "O102"
    When "V01" mở chi tiết rồi yêu cầu xác nhận đơn con đó
    Then cả hai thao tác trả 404
    And đơn con vẫn là "PENDING_CONFIRMATION"

  @BDD-09 @UC-06
  Scenario: Đình chỉ cửa hàng có đơn tồn tại
    Given "B01" có đơn con COD thuộc "V02" chứa một "O102"
    When "A01" đình chỉ "V02"
    Then trang mẫu "M01" chỉ còn chào bán "O101"
    And "B01" vẫn thấy dòng "O102" ở giá đã đặt 12500000 VND
    And "V02" nhận 403 khi thử cập nhật chào bán

  @BDD-10 @UC-04
  Scenario: Hủy riêng một đơn con COD
    Given "B01" đã checkout COD một "O102" và một "O103"
    When "B01" gửi yêu cầu hủy đơn con "V02" hai lần
    Then đơn con "V02" là "CANCELLED"
    And đơn con "V01" vẫn là "PENDING_CONFIRMATION"
    And tồn "O102" là 3 và tồn "O103" là 4

  @BDD-11 @UC-04
  Scenario: Kết quả thanh toán đến sau hạn
    Given "B01" đã checkout sandbox một "O102"
    And đã qua thời hạn thanh toán 15 phút
    When tác vụ hết hạn chốt thanh toán
    And môi trường sandbox gửi "SUCCESS" cho cùng đơn
    Then thanh toán vẫn là "FAILED" và đơn con là "CANCELLED"
    And tồn "O102" là 3

  @BDD-12 @UC-04 @UC-05
  Scenario: Đơn sandbox được xử lý riêng theo từng cửa hàng
    Given "B01" đã checkout sandbox một "O102" và một "O103"
    When môi trường sandbox gửi "SUCCESS" cho đơn đó
    And "V01" lần lượt xác nhận, gửi và đánh dấu đã giao đơn con của mình
    Then thanh toán là "PAID"
    And đơn con "V01" là "DELIVERED" và đơn con "V02" là "PENDING_CONFIRMATION"

  @BDD-13 @UC-05
  Scenario: Nhà bán lẻ tạo chào bán từ mẫu chuẩn
    Given "V03" đang hoạt động và chưa chào bán mẫu "M01"
    When "V03" đăng bán "M01" với giá 12400000 VND và tồn 2
    Then trang mẫu "M01" có chào bán của "V03" ở giá 12400000 VND
    When "V03" gửi thêm một chào bán mới cho mẫu "M01"
    Then máy chủ trả 409 và cửa hàng chỉ có một chào bán cho "M01"
