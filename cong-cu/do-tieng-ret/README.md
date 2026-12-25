# Dò và bỏ tiếng rẹt, tiếng tạch sau câu nói

Gemini 3.8 Flash TTS luôn tự gắn một đoạn ồn trắng khoảng 0,16-0,2 giây ở cuối mỗi lần đọc. Ghép câu mà không cắt thì sau câu nào cũng có tiếng rẹt.

Thứ tự chạy (sửa đường dẫn `kho/` trong tệp cho đúng máy): `quet.py` (lập danh sách tệp) -> `kho_am.py` (giải mã sẵn) -> `sua.py` (tìm chỗ lỗi) -> `ap.py` (tạo bản sạch) -> `loc.py` (chỉ giữ tệp lỗi thật) -> `kiem.py` (dò lại, phải ra 0).

`mau_ret.npz`: mẫu tiếng rẹt thật để so khớp. Tiếng Anh: không cắt âm bật t, k, p ở cuối từ.
