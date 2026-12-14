# 01. Analysis & Requirements Specification (SRS)

- **Du an:** GPA Calculator Web
- **Phien ban tai lieu:** 1.3
- **Trang thai:** Ứng dụng cá nhân không cần tài khoản `v0.7.0`
- **Cong nghe:** HTML5, CSS3, JavaScript (Vanilla JS), localStorage, GitHub Pages

## 1. Gioi thieu du an (Purpose & Scope)
Ứng dụng web cá nhân hỗ trợ tính GPA hệ 4, tính điểm thành phần, mô phỏng và đặt mục tiêu tốt nghiệp. Mở ứng dụng là sử dụng ngay; dữ liệu lưu cục bộ trong trình duyệt hiện tại, không có tài khoản hoặc backend.

## 2. Muc tieu san pham (Product Objectives)
- Cung cap cong cu tinh GPA va lap ke hoach hoc tap mien phi, de dung tren ca may tinh va dien thoai.
- Dam bao tinh dung dan cua cong thuc va quy che dao tao truoc khi mo rong them tinh nang.
- Xay dung kho ma nguon va tai lieu ky thuat ro rang de phuc vu danh gia nang luc khi ung tuyen.

## 3. Stakeholders & User Characteristics
- **Sinh vien:** Nhap diem, theo doi GPA tung ky/tich luy, tinh diem mon, mo phong va lap muc tieu tot nghiep.
- **Người dùng cá nhân:** Quản lý bảng điểm trên thiết bị của mình, sao lưu và khôi phục dữ liệu khi cần.
- **Nha tuyen dung / Tech Lead:** Danh gia tu duy phan tich yeu cau, quy tac nghiep vu, kien truc tach file va lich su commit/tag tren GitHub.

## 4. Functional Requirements (FR-01 den FR-09)
- **FR-01 (Sử dụng trực tiếp):** Mở trang là vào thẳng công cụ GPA; không yêu cầu đăng ký, đăng nhập, email, số điện thoại hoặc mật khẩu.
- **FR-08 (Lưu cục bộ):** Tự lưu bảng điểm, thang điểm, giao diện và mục tiêu trong localStorage của trình duyệt hiện tại.
- **FR-09 (Sao lưu và chuyển thiết bị):** Cho phép tải JSON và khôi phục JSON đã xác thực. Người dùng có thể chuyển file giữa thiết bị; ứng dụng không đồng bộ tự động.
- **FR-02 (Quản lý môn học):** Thêm, sửa (tên, học kỳ, tín chỉ, điểm), xóa, chọn/bỏ chọn tính GPA từng môn và xem theo học kỳ. Cùng một môn được nhập nhiều lần để ghi nhận học lại.
- **FR-03 (Tổng quan & GPA tích lũy):** Phân biệt tín chỉ tính GPA và tín chỉ đạt; tính GPA theo kỳ và tích lũy; điểm F vẫn tính GPA, không tính tín chỉ đạt. MVP không tự áp dụng quy tắc thay thế điểm học lại vì mỗi trường khác nhau.
- **FR-04 (Tinh diem mon hoc):** Them, sua, xoa dau diem va trong so (%%); kiem tra tong trong so khong vuot qua 100%%; cau hinh quy tac lam tron; hien thi diem tong ket truoc va sau quy doi theo thang diem da cau hinh; ho tro khi chua du diem thanh phan va uoc luong diem can dat cho phan con lai.
- **FR-05 (Mo phong GPA):** Mo phong nhieu mon cung luc va muc GPA cho tin chi con lai; so sanh GPA truoc va sau mo phong; nut dat lai kich ban; khong ghi de du lieu that.
- **FR-06 (Muc tieu ra truong):** Tinh GPA trung binh can dat cho tin chi con lai theo GPA muc tieu hoac moc xep loai; kiem tra tin chi tich luy khong vuot qua tong tin chi chuong trinh; canh bao khi muc tieu khong kha thi (vi du vuot qua GPA toi da cua thang diem) hoac da het tin chi nhung chua dat muc tieu; cho phep cau hinh nguong xep loai theo truong.
- **FR-07 (Cài đặt & Xuất/Nhập dữ liệu):** Tùy chỉnh ngưỡng quy đổi điểm; xác thực cấu trúc và phiên bản file JSON trước khi khôi phục; dữ liệu lỗi không được ghi đè state hiện tại; xuất CSV có BOM UTF-8.

## 5. Non-functional Requirements (NFR-01 den NFR-07)
- **NFR-01 (Chi phi & Trien khai):** Trien khai mien phi tren GitHub Pages, khong can backend hoac database tra phi.
- **NFR-02 (Giao dien & Responsive):** Ho tro Light/Dark mode, hien thi tot tren desktop va mobile.
- **NFR-03 (Hieu nang):** Tinh toan va cap nhat giao dien tuc thi, thao tac muot tren trinh duyet.
- **NFR-04 (Quyền riêng tư):** Dữ liệu chỉ lưu trong localStorage, không gửi lên máy chủ và không được mã hóa khi lưu. Không thu thập email, số điện thoại hoặc mật khẩu.
- **NFR-05 (Do tin cay & Toan ven du lieu):** Validate du lieu nhap va file backup; du lieu loi khong duoc ghi de du lieu hien tai; ket qua GPA nhat quan giua cac man hinh.
- **NFR-06 (Kha nang bao tri & Mo rong):** Tach biet UI, logic tinh GPA, luu tru va cau hinh thang diem/quy che; de them quy che truong moi; co huong dan cai dat/chay/trien khai va quy uoc Git.
- **NFR-07 (Tuong thich & Kha nang su dung):** Chay on dinh tren cac trinh duyet pho bien, thao tac ro rang, thong bao loi de hieu.
- **NFR-08 (Learnability):** Người dùng mới phải nhận biết được bước đầu tiên, hiểu được dữ liệu nào bắt buộc và tùy chọn, và nhận được phản hồi dễ hiểu khi thao tác sai.

## 6. Business Rules (BR-01 den BR-08)
- **BR-01:** Moi truong co the su dung thang diem va quy tac quy doi rieng.
- **BR-02:** Cach tinh GPA dua tren trong so tin chi.
- **BR-03:** Quy tac tinh diem F phai cau hinh duoc.
- **BR-04:** Quy tac hoc lai va thay the diem phai cau hinh duoc.
- **BR-05:** Quy tac lam tron diem phai cau hinh duoc.
- **BR-06:** Tin chi dat va tin chi dang ky phai duoc quan ly rieng.
- **BR-07:** Nguong xep loai tot nghiep phai cau hinh theo quy che truong.
- **BR-08:** Khi chua co quy che duoc xac minh, ket qua phai duoc danh dau la tham khao.

## 7. Assumptions & Constraints
- Ứng dụng chay client-side; dữ liệu nằm trên trình duyệt hiện tại và cần sao lưu khi đổi thiết bị hoặc xóa dữ liệu trình duyệt.
- Dữ liệu gắn với trình duyệt và thiết bị; muốn chuyển thiết bị cần xuất/nhập file JSON.
- Người có quyền truy cập hồ sơ trình duyệt có thể đọc hoặc sửa localStorage.
- Quy che tung truong/khoa co the khac nhau; nguoi dung can doi chieu so tay sinh vien.

## 8. Acceptance Criteria (Tieu chi nghiem thu)
- **Vi du FR-03 / BR-06:** Mon Lap trinh C++ (3 tin chi, diem 4.0) + Mon Co so du lieu (3 tin chi, diem 0.0 / F), deu tinh GPA: tin chi dang ky = 6, tin chi tich luy dat = 3, GPA = 2.00.
- **Vi du FR-06 / BR-07:** Neu GPA can cho phan con lai vuot qua muc toi da cua thang diem (vi du > 4.00 tren thang 4), he thong canh bao khong kha thi thay vi dua ra muc diem ao.
- **Vi du FR-07:** File JSON sai cau truc bi tu choi va khong lam mat du lieu hien tai; file CSV xuat ra co BOM UTF-8 hien thi dung tieng Viet tren Excel.
