/* Địa chỉ máy chủ Pre B (Google Apps Script, bản triển khai "Ứng dụng web", kết thúc bằng /exec).
   Để TRỐNG thì web nhà chạy như cũ (tiến độ chỉ lưu trên máy của con) và trang quản trị chỉ xem thử được bằng ?demo=1.
   Khi cô đã dán apps-script/Code.gs vào Google Sheet riêng của Pre B và triển khai, dán địa chỉ /exec vào dòng dưới (không dán mật khẩu hay PIN vào đây). */
window.PB_API = 'https://script.google.com/macros/s/AKfycbw5ZnoW9CRsBHmJ0ff0x85ddmJ-qRdXA1kqpmiVGRttOBjc-eCc8nawNgRqLvXCamaQ/exec';
/* Bật true nếu muốn chỉ cho học tiếp từ tuần U1 khi con mở bằng link riêng ?k=… (tuần mở đầu O vẫn học thử tự do). Mặc định tắt: ai mở web nhà cũng học được như hiện nay. */
window.PB_KHOA_LINK = false;
