# Pre B · Web nhà và web lớp (Anh – Trung – Kids, khoá Pre B, trẻ 4–6 tuổi)

Web tĩnh, mở thẳng từ `index.html`, không cần máy chủ. Hai web con tách riêng, dựng theo khung của web Little Seed và Seedling.

- `index.html`: trang chủ có hai nút lớn (Web nhà, Web lớp) và danh sách 15 tuần (tuần mở đầu O, U1–U12, hai tuần ôn R1, R2)
- `nha/?u=U2`: **web nhà** (60 ngày, mỗi tuần 4 ngày). Khung Little Seed: thanh bên vàng, trang chủ ô lớn, bản đồ hành trình (tranh vẽ tay khổ ngang + đường đất + 4 biển ngày của tuần, bé đứng ở ngày đang học; KHÔNG có buổi trên lớp, buổi lớp chỉ ở web lớp), trang ngày, bài học từng bước, Hộp ôn, Thư viện, Ba mẹ, thanh Xem thêm có video. Phòng đổi quà, Huy hiệu, Báo cáo hiện mờ "sắp có". Thêm `&ngay=5` để mở thẳng một ngày
- `lop/?u=U2&b=5`: **web lớp** (30 buổi, mỗi tuần 2 buổi). Khung "Buổi trên lớp": chọn tuần, thanh vàng thông tin buổi, thẻ khối có khoảng phút, ô chiếu, cột Lời cô, nút Khối trước / Khối sau
- `real/`: bộ Unit 11 hoàn chỉnh (hai trang đứng riêng: web nhà và web lớp); có liên kết sang Unit 10, Unit 12 và trang chủ
- `nha.html`, `lop.html`: chỉ chuyển hướng sang `nha/` và `lop/` (giữ đường dẫn cũ đã in trên QR, kèm `?u=...`)
- `media/pre-b/<unit>/`: tranh và giọng; **cả 12 Unit cùng tuần mở đầu đã có tranh AI thật và giọng Gemini** (U3–U6 thay ngày 15/12/2026: 95 tranh + 173 giọng; U7–U10 và U12 thay cùng ngày: 123 tranh + 247 giọng; ô đếm của U12 (ghim, bóng, thẻ) do chương trình xếp đúng số lượng lên nền AI vẽ). Muốn thay một tranh hay giọng, chép đè **đúng tên tệp** (`media/pre-b/<unit>/act|bb|rd/…webp`, `snd|clips/…mp3`) là xong, không phải sửa mã
- `assets/ui/`: tranh trang trí cho ô lớn, nút và cảnh của web nhà. **Đây là tranh mượn của Little Seed / Seedling, đặt tạm cho đẹp**, sẽ thay bằng tranh Pre B khi có
- `data/yt-all.js`: thư viện video bài hát và truyện (`PB_YT`) đã lọc khi dựng chương trình, hiện ở mục Thư viện của web nhà, kể cả video chưa dùng trong bài
- Phòng đổi quà (web nhà, nút "Đổi quà"): `js/pbs-qua.js` và `css/pbs-qua.css` **sinh tự động**, không sửa tay; tranh ở `assets/qua/`, tiếng thú cưng ở `assets/thu-cung/`

## Tệp chính
- `js/pb-weeks.js`: danh sách 15 tuần dùng chung
- Web nhà: `js/pbs-shell.js` (khung), `css/pbs.css`; lõi bài học `js/pb-core.js`, `pb-day.js`, `pbg-games.js`, `pbg-day.js`, `pbg-load.js`; dữ liệu `data/<unit>.js`
- Web lớp: `js/pbgl-buoi.js` (giáo án và màn chiếu), `js/pbl-shell.js` (khung Buổi trên lớp), `css/pre-b-lop.css`, `css/pbgl.css`, `css/pbl-ls.css`

## Phòng đổi quà (web nhà)
Chép từ kho `ces-training/anh-trung-kids-cuoc-thi-7-chang` (chỉ đọc) theo skill game-đổi-thưởng-học-sao: ví sao, thú cưng, quái vật, Rồng trùm, vườn, avatar. Con học để kiếm sao (mỗi ngày học xong +1, xem thêm video +1), rồi tiêu sao vào trò chơi; **sao đã kiếm không bao giờ bị trừ**.
- Sinh lại bằng `python3 cong-cu/qua/build_qua.py` (bản chép nguyên của nguồn mẫu nằm ở `cong-cu/qua/nguon/`, lớp nối giao diện ở `cong-cu/qua/pbs-qua-shim.css`); không sửa thẳng `pbs-qua.js` và `pbs-qua.css`.
- Một chặng duy nhất (`CHANG_SO = 1`): Rồng trùm mở sau 12 ngày học, một huy hiệu. Kho từ cho trò đố lấy từ O, U1, U2 (tuần có tranh thật).
- **Quà thật, Học bổng, Phiếu đã mở** theo bảng giá chị Duyên duyệt ngày 14/12/2026 (web nhà kiếm tối đa khoảng 240 sao: 60 ngày học và 3 sao xem thêm mỗi ngày):
  - Quà thật: 60 sao (món 5.000đ), 100 (10.000đ), 140 (15.000đ), 180 (20.000đ); học xong ít nhất 12 ngày, tối đa 2 món.
  - Học bổng (mỗi bé 1 phiếu): Đồng 300.000đ = 120 sao và 24 ngày học; Bạc 600.000đ = 170 sao và 40 ngày; Vàng 1.000.000đ = 220 sao và 54 ngày. Không có điều kiện Zoom.
  - Ba mẹ xác nhận bằng phép nhân; sao trừ ngay khi tạo phiếu. Web tạo mã phiếu (QUA-xxxx, HB-xxxx). **Khi bé mở bằng link riêng và máy chủ đã nối** (xem mục dưới), phiếu tự gửi lên Sheet, cô duyệt hoặc không duyệt ở trang quản trị (không duyệt thì sao tự hoàn); chưa nối máy chủ thì mã phiếu chỉ lưu trên máy bé và ba mẹ đưa mã cho cô ở lớp.
  - Muốn đổi bảng giá: sửa các bước "bảng giá" trong `cong-cu/qua/build_qua.py` rồi sinh lại.
- Huy hiệu và Báo cáo (trang chủ) vẫn "Sắp có".
- Nhân vật avatar và tranh quà là tranh dùng chung của CES, đặt tạm.
- Đã kiểm bằng Chromium (Playwright) ở 4 cỡ màn hình: nhận nuôi, chạm, cho ăn, 3 trò chơi, album, vườn, trứng, luyện chiêu, Rồng trùm thắng và thua, avatar. Bài test không nằm trong kho.

Đây là web của riêng khoá Pre B, tách khỏi Little Seed và Seedling (không sửa, không chép ngược).

## Trang quản trị và máy chủ (23/12/2026)
Giống trang quản trị lớp offline Little Seed, rút gọn cho một khoá Pre B (30 buổi ở lớp, 60 ngày học ở nhà).
- `quan-tri/`: trang quản trị (đăng nhập bằng tài khoản): Tổng quan, Lớp học, Học sinh (tiến độ 15 tuần, nhật ký, ghi chú), Điểm danh và buổi học (buổi 1–30), Tài khoản con (link riêng, mã QR, in thẻ), Sao và quà (thưởng sao, duyệt phiếu), Tài nguyên, Nhân sự (chỉ quản trị). `quan-tri/?demo=1`: bản xem thử dữ liệu giả (đăng nhập `demo` / `2468`), không cần máy chủ.
- `apps-script/Code.gs`: máy chủ trên Google Sheet RIÊNG của Pre B; cài theo `apps-script/HUONG-DAN.md`. Địa chỉ `/exec` điền ở `js/pb-api.js` (`window.PB_API`); để trống thì web nhà chạy như cũ và trang quản trị báo chưa nối máy chủ.
- `js/pbs-may-chu.js` (web nhà): mở bằng link riêng `nha/?k=MÃ_LINK` thì lưu tiến độ, sao, đồ Phòng đổi quà lên Sheet theo bé (đổi máy vẫn giữ, hai máy học cùng lúc thì gộp), nhận sao cô thưởng, gửi phiếu quà, và có mục "Bảng của con" cho ba mẹ. Không có link thì không làm gì. `quan-tri/khung.js` sinh bằng `node quan-tri/cong-cu/build_khung.js`.
- Thử trên máy tính không cần Google: `node cong-cu/may-chu-gia/thu-nhanh.js` (kiểm `Code.gs` bằng Sheet giả) và `node cong-cu/may-chu-gia/serve.js` (máy chủ giả ở cổng 8799).
- Không có mật khẩu, PIN hay khoá nào trong kho; mật khẩu quản trị do chị tự gõ trên trang quản trị. Tài khoản quản trị đầu tiên tạo thẳng, không cần PIN (lệnh tự đóng khi đã có quản trị).

## Bản đồ hành trình của web nhà (15/12/2026)
- Chép khung bản đồ Little Seed / Seedling: một tranh khổ ngang 16:9 làm nền, đường đất vẽ bằng SVG theo toạ độ % dò từ dải đất trống trong tranh gốc, biển số cắm trên cột (hình tròn, thoi, vuông), bé (avatar chọn ở Phòng đổi quà) đứng ở ngày đang học, sân khấu cuối đường dẫn sang tuần sau. Mã ở `SCREENS.map` trong `js/pbs-shell.js`, kiểu ở đầu mục "bản đồ hành trình" trong `css/pbs.css`.
- Tranh nền là tranh thế giới của Little Seed và Seedling dùng tạm: `assets/ui/map_seed.webp`, `assets/ui/map_canopy.webp` (hai tranh cùng hình đường). Tuần chẵn dùng tranh Seed, tuần lẻ dùng tranh Canopy. Khi có tranh bản đồ riêng của Pre B, thay hai tệp này và sửa `WORLD` (toạ độ đường, sân khấu) trong `js/pbs-shell.js`.
- Điện thoại dọc: tranh cao vừa màn, kéo ngang được, tự cuộn tới ngày đang học; thanh tên tuần và nút chuyển tuần nằm trên và dưới tranh, bốn ô ngày xếp bên dưới.
