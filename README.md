# Pre B · Web nhà và web lớp (Anh – Trung – Kids, khoá Pre B, trẻ 4–6 tuổi)

Web tĩnh, mở thẳng từ `index.html`, không cần máy chủ. Hai web con tách riêng, dựng theo khung của web Little Seed và Seedling.

- `index.html`: trang chủ có hai nút lớn (Web nhà, Web lớp) và danh sách 15 tuần (tuần mở đầu O, U1–U12, hai tuần ôn R1, R2)
- `nha/?u=U2`: **web nhà** (60 ngày, mỗi tuần 4 ngày). Khung Little Seed: thanh bên vàng, trang chủ ô lớn, bản đồ đường đi, trang ngày, bài học từng bước, Hộp ôn, Thư viện, Ba mẹ, thanh Xem thêm có video. Phòng đổi quà, Huy hiệu, Báo cáo hiện mờ "sắp có". Thêm `&ngay=5` để mở thẳng một ngày
- `lop/?u=U2&b=5`: **web lớp** (30 buổi, mỗi tuần 2 buổi). Khung "Buổi trên lớp": chọn tuần, thanh vàng thông tin buổi, thẻ khối có khoảng phút, ô chiếu, cột Lời cô, nút Khối trước / Khối sau
- `real/`: bộ Unit 11 hoàn chỉnh (hai trang đứng riêng: web nhà và web lớp); có liên kết sang Unit 10, Unit 12 và trang chủ
- `nha.html`, `lop.html`: chỉ chuyển hướng sang `nha/` và `lop/` (giữ đường dẫn cũ đã in trên QR, kèm `?u=...`)
- `media/pre-b/<unit>/`: tranh và giọng; O, U1, U2 đã có tranh và giọng thật (đợt 1), các tuần còn lại là bản máy tạm

## Tệp chính
- `js/pb-weeks.js`: danh sách 15 tuần dùng chung
- Web nhà: `js/pbs-shell.js` (khung), `css/pbs.css`; lõi bài học `js/pb-core.js`, `pb-day.js`, `pbg-games.js`, `pbg-day.js`, `pbg-load.js`; dữ liệu `data/<unit>.js`
- Web lớp: `js/pbgl-buoi.js` (giáo án và màn chiếu), `js/pbl-shell.js` (khung Buổi trên lớp), `css/pre-b-lop.css`, `css/pbgl.css`, `css/pbl-ls.css`

Đây là web của riêng khoá Pre B, tách khỏi Little Seed và Seedling (không sửa, không chép ngược).
