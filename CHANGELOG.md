# Changelog

## v1.0.0 — 2026-12-14

- Thiết kế lại giao diện để người mới biết bắt đầu từ trang Tổng quan; thêm hướng dẫn 3 bước và nút thêm môn ở vị trí dễ thấy.
- Làm rõ nhãn và mô tả từng chức năng; cải thiện thông báo lỗi khi nhập môn.
- Tối ưu bảng môn thành thẻ dễ đọc trên điện thoại; làm mới bố cục, màu sắc, tương phản và trạng thái điều hướng.

## v0.9.0 — 2026-12-09

- Thêm bộ lọc môn theo học kỳ, tình trạng tính GPA và tình trạng có điểm; các bộ lọc kết hợp với ô tìm kiếm, có số lượng kết quả và nút đặt lại.

## v0.8.1 — 2026-12-09

- Đồng bộ ô tìm kiếm với kiểu ô nhập của các biểu mẫu; chuyển nút xóa ra cạnh trường để giữ khoảng đệm thống nhất.

## v0.8.0 — 2026-12-09

- Thêm tìm kiếm tức thời trong bảng điểm theo tên môn, học kỳ, tín chỉ, điểm hệ 10, điểm hệ 4 và điểm chữ; không phân biệt dấu tiếng Việt.
- Hiển thị số môn phù hợp, nút xóa nhanh và thông báo khi không có kết quả khớp.

## v0.7.4 — 2026-12-09

- Sửa ô tên đầu điểm dùng đầy đủ style input chung; thêm `type="text"` cho cả các dòng mặc định và dòng thêm mới.

## v0.7.3 — 2026-12-09

- Đồng bộ nền các ô nhập trong tab Điểm môn với các biểu mẫu còn lại; đặt thẻ đầu điểm trên nền thẻ chung để tăng độ tương phản.

## v0.7.2 — 2026-12-09

- Thiết kế lại tab Điểm môn với thẻ đầu điểm, nhãn trường nhập, đơn vị %, điểm /10 và bố cục riêng cho điện thoại.
- Thêm thanh theo dõi tổng trọng số và trạng thái kết quả; tự cập nhật khi sửa, thêm hoặc xóa đầu điểm.

## v0.7.0 — 2026-12-09

- Chuyển sang chế độ GPA cá nhân: mở web là sử dụng, bỏ toàn bộ giao diện và xử lý đăng ký, đăng nhập, quên mật khẩu, đăng xuất.
- Lưu dữ liệu vào một hồ sơ cục bộ trên thiết bị; tự chuyển dữ liệu từ hồ sơ đang dùng trước đây khi có thể và giữ nguyên bản cũ cho an toàn.
- Cập nhật tài liệu theo mô hình không tài khoản, lưu cục bộ và sao lưu thủ công giữa các thiết bị.

## v0.6.1 — 2026-12-08

- Áp dụng cùng kiểu chữ, chiều cao, viền, bo góc và nền cho ô nhập số điện thoại như các trường biểu mẫu khác.

## v0.6.0 — 2026-12-08

- Thêm số điện thoại duy nhất vào hồ sơ đăng ký; báo lỗi riêng khi email hoặc số điện thoại đã được dùng.
- Thay mã dự phòng bằng luồng đối chiếu email/số điện thoại và mật khẩu tạm dùng một lần; đăng nhập bằng mật khẩu tạm bắt buộc đổi và xác nhận mật khẩu mới.
- Hỗ trợ bổ sung số điện thoại cho tài khoản cũ chưa có trường này; cập nhật tài liệu yêu cầu, thiết kế và kiểm thử.

## v0.5.3 — 2026-12-08

- Thay nút hiện/ẩn mật khẩu bằng biểu tượng mắt có nhãn hỗ trợ trình đọc màn hình.
- Hiển thị lỗi ngay dưới trường tương ứng, đánh dấu trường sai và đưa focus tới lỗi đầu tiên.

## v0.5.2 — 2026-12-08

- Cập nhật chính sách mật khẩu: 8–128 ký tự, có chữ cái, chữ số và một ký tự đặc biệt được hỗ trợ.

## v0.5.1 — 2026-12-08

- Nhấn Enter trong form đăng nhập, đăng ký và khôi phục sẽ chuyển tới trường tiếp theo; Enter ở trường cuối gửi form.
- Không can thiệp Enter khi đang nhập bằng bộ gõ tiếng Việt.

## v0.5.0 — 2026-12-08

- Thêm đăng ký, đăng nhập, xác nhận mật khẩu, hiện/ẩn mật khẩu, đăng xuất và khôi phục bằng mã dự phòng.
- Lưu hash mật khẩu bằng Web Crypto PBKDF2 và tách state GPA theo tài khoản cục bộ.
- Di chuyển dữ liệu GPA cũ vào hồ sơ local đầu tiên; nêu rõ giới hạn xác minh email, đồng bộ và mã hóa dữ liệu.

## v0.4.0 — 2026-12-08

- Thiết kế lại giao diện theo mẫu HTML tham khảo: nền chấm, thẻ viền đậm, badge vàng và điều hướng tab cố định.
- Chia màn hình thành Tổng quan, Bảng điểm, Điểm môn, Mô phỏng, Mục tiêu và Cài đặt; hỗ trợ mở tab qua URL hash.
- Giữ nguyên các module tính toán, lưu trữ và kiểm thử.

## Unreleased

- Bổ sung MVP client-side GPA calculator và tài liệu các giai đoạn phân tích, thiết kế, lập trình, kiểm thử, phát hành.
- Bổ sung unit test cho công thức GPA, mục tiêu và điểm thành phần.
- Tài khoản và dữ liệu không đồng bộ giữa thiết bị; hồ sơ lưu cục bộ trong trình duyệt.
- Thêm GitHub Actions workflow để triển khai GitHub Pages khi cập nhật nhánh `main`.

## v0.2.0

- Chốt tài liệu yêu cầu ban đầu và cấu trúc thiết kế dự kiến.
