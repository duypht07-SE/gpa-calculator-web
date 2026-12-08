# GPA của tôi

Ứng dụng web miễn phí giúp sinh viên theo dõi GPA, điểm học phần và mục tiêu tốt nghiệp. Chạy trực tiếp trên trình duyệt bằng HTML, CSS và JavaScript thuần; không cần máy chủ hay cơ sở dữ liệu có phí. Có thể tạo tài khoản cục bộ để tách dữ liệu hồ sơ trên trình duyệt hiện tại.

## Bắt đầu

Mở `index.html` bằng trình duyệt hoặc chạy máy chủ tĩnh trong thư mục dự án (ví dụ `python -m http.server 8000`) rồi vào `http://localhost:8000`. Ứng dụng dùng JavaScript modules nên nên dùng máy chủ tĩnh thay vì mở `file://`.

## Tài liệu dự án

1. [Phân tích yêu cầu](docs/01_Analysis_Requirements.md)
2. [Thiết kế hệ thống](docs/02-DESIGN.md)
3. [Kế hoạch và kết quả kiểm thử](docs/03-TEST-PLAN.md)
4. [Lịch sử thay đổi](CHANGELOG.md)

## Tính năng

- Quản lý môn học theo học kỳ, tín chỉ, điểm chữ và điểm hệ 4; hỗ trợ loại môn khỏi GPA.
- Tính GPA tích lũy, GPA theo kỳ, tín chỉ đã đăng ký và đã đạt.
- Tính điểm học phần từ điểm thành phần và trọng số.
- Ước lượng GPA mục tiêu tốt nghiệp và mô phỏng kết quả cho các môn còn lại.
- Tùy chỉnh thang quy đổi, giao diện sáng/tối, tự lưu, sao lưu/khôi phục JSON và xuất CSV.
- Đăng ký bằng email/số điện thoại duy nhất trong trình duyệt, đăng nhập, hiện/ẩn mật khẩu và khôi phục bằng mật khẩu tạm dùng một lần; sau đó bắt buộc đổi và xác nhận mật khẩu mới.

Tài khoản cục bộ không xác minh email/số điện thoại và không đồng bộ giữa thiết bị. Vì ứng dụng không có backend, mật khẩu tạm chỉ hiển thị trong trình duyệt, không được gửi qua email/SMS. Mật khẩu được băm qua Web Crypto API; dữ liệu GPA không được mã hóa trong localStorage. Kết quả GPA chỉ mang tính tham khảo; hãy đối chiếu sổ tay sinh viên.

## Công nghệ và cấu trúc

Không có bước build hay dependency bên thứ ba. Triển khai miễn phí bằng GitHub Pages.

- `index.html`: cấu trúc giao diện
- `src/js/`: logic GPA, xác thực cục bộ, lưu trữ và giao diện
- `src/css/`: kiểu giao diện responsive
- `tests/`: kiểm thử logic bằng Node.js tích hợp sẵn
- `docs/`: đặc tả, thiết kế và kiểm thử

## Phát triển và phát hành

Yêu cầu Node.js 18+ để chạy kiểm thử. Xem [hướng dẫn phát hành](docs/04-RELEASE.md) để bật GitHub Pages và ghi nhận phiên bản bằng tag. Phiên bản mới nhất: `v0.6.1`.
