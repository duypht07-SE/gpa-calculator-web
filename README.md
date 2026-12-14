# GPA của tôi

Ứng dụng GPA giúp theo dõi điểm học phần, GPA và mục tiêu tốt nghiệp. Không cần đăng ký, đăng nhập hay cài đặt. Trang Tổng quan hướng dẫn bắt đầu; thêm tên môn và tín chỉ trước, điểm có thể nhập sau. Dữ liệu tự lưu trong trình duyệt trên thiết bị này.

## Bắt đầu

Mở trang GitHub Pages hoặc chạy máy chủ tĩnh trong thư mục dự án (ví dụ `python -m http.server 8000`) rồi vào `http://localhost:8000`. Khi mở ứng dụng, chọn **Thêm môn học**, nhập tên và tín chỉ rồi lưu. GPA sẽ hiện khi bạn nhập điểm. Ứng dụng dùng JavaScript modules nên không mở bằng `file://`.

## Tài liệu dự án

1. [Phân tích yêu cầu](docs/01_Analysis_Requirements.md)
2. [Thiết kế hệ thống](docs/02-DESIGN.md)
3. [Kế hoạch và kết quả kiểm thử](docs/03-TEST-PLAN.md)
4. [Lịch sử thay đổi](CHANGELOG.md)

## Tính năng

- Quản lý môn học theo học kỳ, tín chỉ, điểm chữ và điểm hệ 4; tìm kiếm và lọc môn; hỗ trợ loại môn khỏi GPA.
- Tính GPA tích lũy, GPA theo kỳ, tín chỉ đã đăng ký và đã đạt.
- Tính điểm học phần từ điểm thành phần và trọng số.
- Ước lượng GPA mục tiêu tốt nghiệp và mô phỏng kết quả cho các môn còn lại.
- Tùy chỉnh thang quy đổi, giao diện sáng/tối, tự lưu, sao lưu/khôi phục JSON và xuất CSV.
- Mở ứng dụng là vào thẳng GPA calculator; không có tài khoản hay bước đăng nhập.

Dữ liệu GPA chỉ lưu trong trình duyệt hiện tại, không tự đồng bộ sang thiết bị khác. Dùng sao lưu JSON trong phần Cài đặt để chuyển dữ liệu thủ công. Dữ liệu trong localStorage không được mã hóa; hãy bảo vệ thiết bị và giữ file sao lưu an toàn. Kết quả GPA chỉ mang tính tham khảo; hãy đối chiếu sổ tay sinh viên.

## Công nghệ và cấu trúc

Không có bước build hay dependency bên thứ ba. Triển khai miễn phí bằng GitHub Pages.

- `index.html`: cấu trúc giao diện
- `src/js/`: logic GPA, lưu trữ và giao diện
- `src/css/`: kiểu giao diện responsive
- `tests/`: kiểm thử logic bằng Node.js tích hợp sẵn
- `docs/`: đặc tả, thiết kế và kiểm thử

## Phát triển và phát hành

Yêu cầu Node.js 18+ để chạy kiểm thử. Xem [hướng dẫn phát hành](docs/04-RELEASE.md) để bật GitHub Pages và ghi nhận phiên bản bằng tag. Phiên bản mới nhất: `v1.0.0`.
