/* Pre B · danh sách 15 tuần (tuần 1–15), dùng chung cho web nhà và web lớp. real = tuần có bản thật riêng (trang đứng riêng); art = tuần đã có hình và giọng thật. */
(function () {
  'use strict';
  var PB = window.PB = window.PB || {};
  var WEEKS = [
    { id: 'O', no: 1, en: 'Welcome', vn: 'Tuần mở đầu', emo: '👋', art: true },
    { id: 'U1', no: 2, en: 'Greeting', vn: 'Chào cô, chào bạn', emo: '🤝', art: true },
    { id: 'U2', no: 3, en: 'Name and age', vn: 'Tên và tuổi', emo: '🏷️', art: true },
    { id: 'U3', no: 4, en: 'Family', vn: 'Gia đình', emo: '👨‍👩‍👧', art: false },
    { id: 'U4', no: 5, en: 'Body', vn: 'Cơ thể', emo: '🖐️', art: false },
    { id: 'U5', no: 6, en: 'Feelings', vn: 'Cảm xúc', emo: '😊', art: false },
    { id: 'U6', no: 7, en: 'School', vn: 'Trường lớp', emo: '🏫', art: false },
    { id: 'R1', no: 8, en: 'Review 1', vn: 'Ôn U1–U6', emo: '🔁', art: false },
    { id: 'U7', no: 9, en: 'House', vn: 'Ngôi nhà', emo: '🏠', art: false },
    { id: 'U8', no: 10, en: 'Animals', vn: 'Con vật', emo: '🐶', art: false },
    { id: 'U9', no: 11, en: 'Food', vn: 'Ăn uống', emo: '🍎', art: false },
    { id: 'U10', no: 12, en: 'Weather', vn: 'Thời tiết', emo: '⛅', art: false },
    { id: 'U11', no: 13, en: 'Colours', vn: 'Màu sắc', emo: '🎨', art: true, real: true },
    { id: 'U12', no: 14, en: 'Numbers and toys', vn: 'Số 11–15 và đồ chơi', emo: '🧸', art: false },
    { id: 'R2', no: 15, en: 'Review 2', vn: 'Kết khoá', emo: '🏁', art: false }
  ];
  PB.WEEKS = WEEKS;
})();
