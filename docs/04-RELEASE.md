# 04. Release and GitHub Pages

## Local workflow

1. Tạo nhánh cho thay đổi: `git switch -c feature/ten-tinh-nang`.
2. Chạy `npm test`, mở `index.html` qua máy chủ tĩnh và kiểm tra use cases trong `docs/03-TEST-PLAN.md`.
3. Commit theo một mục tiêu: `git add .`, `git commit -m "feat: ..."`.
4. Push nhánh và tạo Pull Request; khi review xong mới merge vào `main`.
5. Tạo tag phiên bản sau khi kiểm tra release: `git tag -a v0.3.0 -m "MVP GPA calculator"`, sau đó `git push origin v0.3.0`.

## Enable free GitHub Pages

Trong GitHub repository, mở **Settings → Pages**, chọn **Deploy from a branch**, branch `main`, folder `/(root)`, rồi Save. GitHub Pages host HTML/CSS/JS tĩnh miễn phí. Không upload dữ liệu sinh viên, secret hoặc file backup lên repository. Sau lần triển khai đầu, mở URL Pages được GitHub hiển thị và kiểm tra trên cả desktop/mobile.

Mỗi lần phát hành, cập nhật `CHANGELOG.md`, chạy kiểm thử và tạo tag mới (`v0.3.1`, `v0.4.0`...). Không thay đổi tag release đã phát hành; dùng tag mới để giữ lịch sử có thể đối chiếu.
