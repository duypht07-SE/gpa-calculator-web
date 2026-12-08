# 02. System Design

- Dự án: GPA Calculator Web
- Phiên bản thiết kế: 1.3
- Trạng thái: tài khoản cục bộ `v0.6.0`

## 1. Quyết định kiến trúc

Ứng dụng tĩnh, chạy hoàn toàn trên trình duyệt và triển khai được trên GitHub Pages. Dùng ES modules, không framework, không backend, không analytics và không thư viện runtime. Tách logic nghiệp vụ khỏi giao diện để kiểm thử độc lập. Không có database server: account registry và từng hồ sơ GPA ở `localStorage`; session ở `sessionStorage`.

```mermaid
flowchart LR
  U[Người dùng] --> V[UI: index.html + app.js]
  V --> D[Domain: calculator.js]
  V --> A[Auth: auth.js]
  V --> S[Storage: storage.js]
  A --> L[(localStorage: accounts)]
  A --> Q[(sessionStorage: session)]
  S --> D[(localStorage: per-user GPA state)]
  T[Node test runner] --> D
```

## 2. Mô hình dữ liệu

Không tạo ERD vì MVP không có CSDL quan hệ. Mô hình lưu trữ phiên bản hóa:

```text
AppState v1
  courses: Course[]
  settings: { scale: GradeThreshold[], theme: "light" | "dark" }
  goal: { totalCredits: number, targetGpa: number }

Course
  id: string
  name: string
  semester: string
  credits: number (0, 50]
  grade10: number | null (0..10)
  grade4: number | null (0..4)
  includeInGpa: boolean
  passed: boolean

LocalAccount
  id: string
  name: string
  email: string (normalized lowercase)
  phone: string (normalized, unique in local registry)
  salt: hex (16 random bytes)
  passwordHash: hex (PBKDF2-HMAC-SHA-256, 600000 iterations)
  temporaryPasswordSalt: hex (optional, 16 random bytes)
  temporaryPasswordHash: hex (optional, PBKDF2-HMAC-SHA-256)
  passwordChangeRequired: boolean
  iterations: number
```

Một môn chỉ có thể có `grade10` hoặc `grade4`; môn chưa có điểm được giữ trong tín chỉ đăng ký nhưng chưa tham gia GPA. `localStorage` key `gpa-calculator.state.v1.<user-id>` lưu state từng hồ sơ; ghi toàn bộ state bằng một lần `setItem`. Account registry ở `gpa-calculator.accounts.v1`; session chỉ tồn tại trong tab hiện tại.

## 3. Quy tắc nghiệp vụ

- GPA = tổng(điểm hệ 4 × tín chỉ) / tổng tín chỉ có điểm và được chọn tính GPA.
- Tín chỉ đã đăng ký gồm các môn có `includeInGpa`; tín chỉ đạt gồm môn được đánh dấu đạt. Môn điểm F vẫn được tính GPA và tín chỉ đăng ký, không được tính tín chỉ đạt.
- GPA kỳ dùng cùng công thức trên các môn thuộc kỳ đó. Không tự suy đoán quy tắc học lại; sinh viên đánh dấu môn nào được tính.
- Điểm hệ 10 đổi theo ngưỡng từ cao xuống thấp, mặc định A≥8.5, B+≥8.0, B≥7.0, C+≥6.5, C≥5.5, D+≥5.0, D≥4.0, còn lại F.
- GPA mục tiêu cần đạt = (GPA đích × tổng TC − GPA hiện tại × TC đã tính) / TC còn lại. Nếu kết quả >4 thì mục tiêu không khả thi theo thang 4; nếu ≤0 thì đã đạt mục tiêu.
- Mô phỏng chỉ tính dữ liệu tạm, không sửa danh sách môn.

## 4. Use cases và luồng dữ liệu

```mermaid
flowchart TD
  A[Nhập môn / điểm / tín chỉ] --> B{Dữ liệu hợp lệ?}
  B -- Không --> C[Hiện lỗi cạnh biểu mẫu]
  B -- Có --> D[Cập nhật state]
  D --> E[Lưu localStorage]
  E --> F[Tính GPA, tín chỉ, tiến độ]
  F --> G[Render tổng quan, kỳ, mục tiêu]
  H[Nhập JSON] --> I[Đọc và xác thực toàn bộ]
  I -- Hợp lệ --> D
  I -- Sai --> C
```

Use cases chính: đăng ký/đăng nhập; cấp mật khẩu tạm và bắt đổi mật khẩu; quản lý môn; xem GPA tổng/kỳ; tính điểm thành phần; kiểm tra mục tiêu; chạy mô phỏng; cấu hình thang điểm; xuất CSV/JSON và khôi phục JSON.

Luồng tài khoản: đăng ký chuẩn hóa email/số điện thoại, từ chối giá trị trùng trong registry cục bộ, xác nhận chính sách mật khẩu rồi tạo salt/hash. Đăng nhập so khớp hash và tạo session trong tab. Quên mật khẩu so email + số điện thoại cục bộ, tạo mật khẩu tạm ngẫu nhiên, chỉ lưu hash và hiển thị một lần. Dùng mật khẩu tạm sẽ xóa hash tạm, bật cờ bắt đổi mật khẩu; chỉ khi mật khẩu mới và xác nhận hợp lệ thì tài khoản vào ứng dụng.

## 5. Giao diện

- Bố cục bám mẫu HTML tham khảo: khung trung tâm tối đa 860px, nền chấm, badge vàng, thẻ viền xanh đậm có bóng lệch và thanh tab sticky có biểu tượng.
- Sáu tab độc lập: Tổng quan, Bảng điểm, Điểm môn, Mô phỏng, Mục tiêu và Cài đặt. Tab được phản ánh vào URL hash để có thể mở trực tiếp.
- Tổng quan hiển thị GPA, tín chỉ đạt, số môn, tiến độ chương trình và GPA theo kỳ.
- Bảng điểm quản lý môn; các tab còn lại nhóm đúng chức năng tương ứng. Header có trạng thái lưu cục bộ và chuyển sáng/tối.
- Mobile: tab cuộn ngang, biểu mẫu xếp cột, bảng có thể cuộn ngang; desktop giữ khung đọc hẹp, tập trung.
- Accessibility: label rõ ràng, lỗi bằng văn bản, trạng thái lưu dùng `aria-live`, focus bàn phím nhìn thấy được, không chỉ dùng màu để truyền trạng thái.

## 6. Thành phần và API

- `calculator.js`: `grade10To4`, `summarize`, `summarizeBySemester`, `requiredFutureGpa`, `weightedComponentGrade` — hàm thuần, không thao tác DOM/storage.
- `auth.js`: `registerAccount`, `authenticate`, `issueTemporaryPassword`, `changePassword`, `addPhoneToAccount`, `currentSession` — quản lý tài khoản local, salted PBKDF2, mật khẩu tạm một lần và session tab.
- `storage.js`: `loadState`, `saveState`, `validateState`, `migrateLegacyState`, `csvForCourses` — kiểm tra dữ liệu trước khi ghi và tách khóa theo user ID.
- `app.js`: khởi tạo, xử lý biểu mẫu, điều phối domain/storage, render DOM bằng `textContent`.
- `tests/*.test.js`: `node --test`; không cần cài dependency.

## 7. Bảo mật, quyền riêng tư và giới hạn

Dữ liệu và tài khoản chỉ được lưu trong trình duyệt hiện tại. Mật khẩu và mật khẩu tạm không lưu dạng rõ; dùng PBKDF2-HMAC-SHA-256 với 600.000 vòng và salt ngẫu nhiên riêng. Email/số điện thoại chỉ là thông tin đối chiếu cục bộ, không chứng minh quyền sở hữu; mật khẩu tạm hiển thị trên trang và không gửi email/SMS. Web Crypto yêu cầu secure context, nên dùng HTTPS trên Pages hoặc localhost. Vì static hosting không có backend, không có đồng bộ, rate limit/server-side lockout, và local login không mã hóa GPA state. Ai truy cập cùng browser profile có thể xem localStorage/bỏ qua giao diện. Import JSON được validate; nên tải backup trước khi xóa dữ liệu.

## 8. Traceability

| Yêu cầu | Thiết kế/hiện thực |
|---|---|
| FR-02, FR-03 | Course model, `summarize`, `summarizeBySemester`, CRUD môn |
| FR-01, FR-08, FR-09 | `auth.js`, login/register/reset forms, per-user localStorage keys |
| FR-04 | `weightedComponentGrade` và bộ tính điểm thành phần |
| FR-05, FR-06 | mô phỏng không ghi dữ liệu, `requiredFutureGpa` |
| FR-07 | scale settings, JSON backup/restore, CSV UTF-8 BOM |
| NFR-01, NFR-04 | static hosting, localStorage, local auth không gửi dữ liệu lên server |
| NFR-02, NFR-07 | CSS responsive, semantic labels, keyboard focus |
| NFR-05, NFR-06 | validate state, module domain thuần, unit tests |
