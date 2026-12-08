# 02. System Design & Architecture

- **Du an:** GPA Calculator Web
- **Phien ban tai lieu:** 1.1
- **Trang thai:** Buoc 2 (Design - Code-first)

## 1. Kien truc he thong (Client-Side Modular Architecture)
Ung dung chay hoan toan tren trinh duyet (HTML5, CSS3, JavaScript thuan), trien khai mien phi tren GitHub Pages, chia 4 lop:
1. **Giao dien (index.html, src/css/*.css, src/js/ui.js):** Phong cach Neo-Brutalism, ho tro Light/Dark mode, responsive desktop/mobile.
2. **Nghiep vu & Tinh toan (src/js/constants.js, src/js/calculator.js):** Quy doi thang diem, tinh GPA theo tin chi, phan biet tin chi dang ky/tich luy/dat, diem F, hoc lai, mo phong va muc tieu tot nghiep.
3. **Tai khoan & Bao mat (src/js/auth.js):** Dan xuat khoa bang PBKDF2 + salt ngau nhien qua Web Crypto API + recovery code; ho tro che do dung thu khach.
4. **Luu tru & Xuat nhap (src/js/storage.js):** Luu localStorage theo tung nguoi dung, kiem tra schema JSON truoc khi ghi de, xuat CSV kem BOM UTF-8.

## 2. Cau truc du lieu cot loi
- `CourseItem`: `{ id, name, semester, credits, gradeLetter, grade4, includeInGpa, isRetake }`
- `PolicyConfig`: `{ scale, roundingStep, fCountsInGpa, retakeMode, ranks, isVerified }`
- `GoalConfig`: `{ targetCredits, earnedCredits, targetGpa, manualCredits, manualGpa }`
