# 02. System Design

- Dự án: GPA Calculator Web
- Phiên bản thiết kế: 1.3
- Trạng thái: ứng dụng cá nhân không tài khoản `v0.7.0`

## 1. Quyết định kiến trúc

Ứng dụng tĩnh, chạy hoàn toàn trên trình duyệt và triển khai được trên GitHub Pages. Dùng ES modules, không framework, không backend, không analytics và không thư viện runtime. Tách logic nghiệp vụ khỏi giao diện để kiểm thử độc lập. Không có database server hoặc luồng xác thực; một state cá nhân được lưu tại `localStorage`.

```mermaid
flowchart LR
  U[Người dùng] --> V[UI: index.html + app.js]
  V --> D[Domain: calculator.js]
  V --> S[Storage: storage.js]
  S --> D[(localStorage: personal GPA state)]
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

```

Một môn chỉ có thể có `grade10` hoặc `grade4`; môn chưa có điểm được giữ trong tín chỉ đăng ký nhưng chưa tham gia GPA. `localStorage` key `gpa-calculator.state.v1` lưu toàn bộ hồ sơ cá nhân bằng một lần `setItem`. Các bản trước có state theo user ID; lần nâng cấp đầu tiên chép state đang hoạt động về key cá nhân, đồng thời giữ nguyên bản cũ.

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

Use cases chính: mở và sử dụng trực tiếp; quản lý môn; xem GPA tổng/kỳ; tính điểm thành phần; kiểm tra mục tiêu; chạy mô phỏng; cấu hình thang điểm; xuất CSV/JSON và khôi phục JSON.

Luồng sử dụng: mở web thì state cá nhân được nạp từ localStorage; mọi thay đổi hợp lệ được ghi lại ngay. Khôi phục JSON xác thực toàn bộ state trước khi thay thế. Khi nâng cấp từ bản có tài khoản, state của phiên đang hoạt động được chép sang key cá nhân nếu key mới chưa tồn tại; state nguồn không bị xóa.

## 5. Giao diện

- Bố cục ưu tiên khả năng tự bắt đầu: trang Tổng quan hiển thị hướng dẫn 3 bước và nút thêm môn khi hồ sơ chưa có môn; người dùng chỉ cần nhập tên và tín chỉ, có thể bổ sung điểm sau.
- Sáu mục điều hướng có tên và mô tả ngắn: Tổng quan, Môn học, Tính điểm môn, Mô phỏng, Mục tiêu, Dữ liệu. Mỗi chức năng hiện có vẫn là một tab riêng và được phản ánh vào URL hash.
- Tổng quan hiển thị GPA, tín chỉ đạt, số môn có điểm, tiến độ tín chỉ và GPA theo kỳ; các nút liên kết đưa người dùng tới đúng chức năng.
- Trạng thái lưu cục bộ, công tắc sáng/tối và chỉ dẫn bằng ngôn ngữ phổ thông giúp người dùng hiểu dữ liệu được lưu ở đâu và thao tác tiếp theo.
- Mobile: điều hướng xếp lưới, bảng môn chuyển thành thẻ, biểu mẫu xếp cột; desktop giữ bố cục rộng vừa và các khu vực được phân nhóm.
- Accessibility: label rõ ràng, lỗi bằng văn bản, trạng thái lưu dùng `aria-live`, focus bàn phím nhìn thấy được, không chỉ dùng màu để truyền trạng thái.

## 6. Thành phần và API

- `calculator.js`: `grade10To4`, `summarize`, `summarizeBySemester`, `requiredFutureGpa`, `weightedComponentGrade` — hàm thuần, không thao tác DOM/storage.
- `storage.js`: `loadState`, `saveState`, `validateState`, `storageKeyForUser`, `csvForCourses` — kiểm tra dữ liệu trước khi ghi và duy trì state cá nhân.
- `app.js`: khởi tạo, xử lý biểu mẫu, điều phối domain/storage, render DOM bằng `textContent`.
- `tests/*.test.js`: `node --test`; không cần cài dependency.

## 7. Bảo mật, quyền riêng tư và giới hạn

Dữ liệu chỉ được lưu trong trình duyệt hiện tại và không được mã hóa trong localStorage. Không có xác thực hay khóa truy cập; người dùng chung quyền truy cập browser profile có thể xem hoặc sửa dữ liệu. Không có đồng bộ tự động giữa thiết bị. Import JSON được validate; nên giữ bản backup trước khi xóa dữ liệu hoặc chuyển thiết bị.

## 8. Traceability

| Yêu cầu | Thiết kế/hiện thực |
|---|---|
| FR-02, FR-03 | Course model, `summarize`, `summarizeBySemester`, CRUD môn |
| FR-01, FR-08, FR-09 | Mở thẳng app, `storage.js`, localStorage state key, backup/restore JSON |
| FR-04 | `weightedComponentGrade` và bộ tính điểm thành phần |
| FR-05, FR-06 | mô phỏng không ghi dữ liệu, `requiredFutureGpa` |
| FR-07 | scale settings, JSON backup/restore, CSV UTF-8 BOM |
| NFR-01, NFR-04 | static hosting, không tài khoản/backend, dữ liệu chỉ trong localStorage |
| NFR-02, NFR-07 | CSS responsive, semantic labels, keyboard focus |
| NFR-05, NFR-06 | validate state, module domain thuần, unit tests |
