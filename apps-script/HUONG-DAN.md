# Cài máy chủ cho web nhà Pre B (làm một lần, khoảng 10 phút)

Máy chủ là một Google Sheet RIÊNG của Pre B cộng một đoạn mã Apps Script (`Code.gs`). Sheet này lưu: danh sách bé, link riêng của từng bé, tiến độ học ở nhà, sao cô thưởng, phiếu đổi quà, điểm danh 30 buổi, ghi chú. Trang quản trị (`quan-tri/`) và web nhà (`nha/`) cùng nói chuyện với Sheet này. **Không dùng chung với Sheet của lớp offline Little Seed.**

> Sheet chứa mã link của các bé và PIN khoá, nên **chỉ chia sẻ cho người cụ thể** (Chia sẻ → thêm email), không bao giờ bật "Bất kỳ ai có đường liên kết".

## Việc chị làm

1. **Tạo Sheet mới.** Vào Google Sheets, tạo bảng tính trống, đặt tên ví dụ `Pre B · máy chủ web nhà`.
2. **Mở Apps Script.** Trong Sheet: menu **Tiện ích mở rộng → Apps Script**.
3. **Dán mã.** Xoá hết mã mẫu trong tệp `Mã.gs`, dán toàn bộ nội dung tệp `apps-script/Code.gs` của kho này vào, bấm **Lưu** (biểu tượng đĩa).
4. **Chạy hàm cài đặt.** Ở thanh trên chọn hàm `caiDat` rồi bấm **Chạy**. Lần đầu Google hỏi cấp quyền (đọc và ghi Sheet này): chọn tài khoản của chị → Nâng cao → tiếp tục → Cho phép. Xong, Sheet có đủ các tab (CaiDat, HocSinh, TienDo, Thuong, DoiQua, BuoiHS, BuoiLop, GhiChu, TaiNguyen, LopHoc, TaiKhoan).
5. **Đặt PIN khoá.** Mở tab `CaiDat`, hàng `pin_khoa`, gõ một dãy số bất kỳ vào ô bên phải (ví dụ 6 chữ số chị tự nghĩ). PIN này chỉ dùng **một lần** để tạo tài khoản quản trị đầu tiên.
6. **Triển khai.** Apps Script → **Triển khai → Tùy chọn triển khai mới** → chọn loại **Ứng dụng web**:
   - Thực thi với tư cách: **Tôi**
   - Ai có quyền truy cập: **Bất kỳ ai**
   
   Bấm Triển khai, sao chép **URL ứng dụng web** (kết thúc bằng `/exec`).
7. **Gửi URL `/exec` cho em** (qua khung chat này). Em điền vào `js/pb-api.js`, đẩy lên web, kiểm lại bằng trình duyệt. Chưa điền thì web nhà vẫn chạy như cũ (chỉ lưu trên máy bé) và trang quản trị báo "Chưa nối máy chủ".
8. **Tạo tài khoản quản trị đầu tiên.** Mở `quan-tri/` → bấm dòng "Lần đầu dùng" → nhập PIN khoá, họ tên, tên đăng nhập, mật khẩu (chị tự gõ, em không thấy). Từ đó vào bằng tên đăng nhập và mật khẩu. PIN khoá hết tác dụng khi đã có quản trị.
9. **Tạo lớp và bé.** Mục **Lớp học** → "Tạo lớp mới"; chọn lớp ở ô **Lớp** trên đầu trang; mục **Tài khoản con** → dán danh sách tên (mỗi dòng một bé, chỉ tên gọi ở lớp) → Tạo tài khoản. Mỗi bé có **một link riêng**; chép gửi ba mẹ qua Zalo (nhắn riêng) hoặc chọn các bé rồi **In thẻ** (thẻ có mã QR).
10. **Nhân sự.** Mục **Nhân sự** (chỉ tài khoản Quản trị thấy): tạo tài khoản cho giáo viên (chỉ thấy lớp được giao) hoặc quản lý.

## Ba mẹ và bé dùng thế nào

- Mở link riêng (hoặc quét QR) là vào học ngay, không đăng nhập. Tiến độ, sao và đồ trong Phòng đổi quà **lưu theo bé**: đổi điện thoại, mở trên máy tính vẫn thấy đủ. Hai máy học cùng lúc thì web gộp cả hai, không mất ngày nào.
- Thanh bên có tên bé và dòng "Đã lưu". Mất mạng thì bé vẫn học, web tự lưu lại khi có mạng.
- Mục **Bảng của con** (thanh bên): số ngày học ở nhà, sao tự học, sao cô thưởng, 15 tuần, 30 buổi ở lớp (có mặt, vắng…) và các lời nhắn cô đã bật "Chia sẻ với con và ba mẹ". Mức đánh giá riêng của cô (tham gia, nói Anh, nói Trung) **không** hiện cho ba mẹ.
- Phiếu đổi quà và học bổng: bé tạo phiếu trên web, phiếu hiện ở **Sao & quà** của trang quản trị; cô bấm Đã trao hoặc Không duyệt (không duyệt thì sao tự hoàn lại cho bé).
- Lộ link của một bé: mục Tài khoản con → **Đổi link**; link cũ hết dùng ngay.

## Điều cần biết

- **Mỗi lần sửa `Code.gs`** phải Triển khai → **Quản lý bản triển khai** → sửa (biểu tượng bút) → Phiên bản: **Phiên bản mới** → Triển khai. URL `/exec` giữ nguyên.
- **Làm lại từ đầu sau khi chạy thử:** chạy hàm `lamLaiTuDau` (xoá tiến độ của mọi bé, giữ tên, link, lớp, điểm danh; các máy đang giữ dữ liệu cũ tự bỏ). Đừng chạy khi lớp đang học thật.
- **Khoá link bắt buộc** (tuỳ chọn): trong `js/pb-api.js`, đặt `window.PB_KHOA_LINK = true` thì mở web nhà mà không có link hợp lệ sẽ không vào học được. Mặc định `false`: ai mở `nha/` không có link vẫn học thử như bản công khai, nhưng không lưu lên máy chủ.
- **Không dán mật khẩu, PIN hay khoá nào vào kho.** Mật khẩu tài khoản chỉ lưu dạng băm có muối trong tab TaiKhoan; phiên đăng nhập quản trị hết hạn sau 30 ngày; nhập sai 6 lần thì khoá 10 phút.
- Xin ba mẹ đồng ý trước khi nhập tên con, và chỉ nhập tên gọi ở lớp.
- Thử trang quản trị mà chưa có máy chủ: mở `quan-tri/?demo=1` (dữ liệu giả lưu trên máy mình, tên đăng nhập `demo`, mật khẩu `2468`).

## Kiểm tra máy chủ trên máy tính (không cần Google)

`node cong-cu/may-chu-gia/thu-nhanh.js` chạy toàn bộ `Code.gs` trên một Sheet giả và kiểm nhiều tình huống (PIN, đăng nhập, link, lưu và xung đột, điểm danh, sao, phiếu, quyền giáo viên). `node cong-cu/may-chu-gia/serve.js` mở máy chủ giả ở `http://127.0.0.1:8799/exec` để thử cả trang quản trị lẫn web nhà (PIN của máy giả chỉ dùng cho máy giả này).
