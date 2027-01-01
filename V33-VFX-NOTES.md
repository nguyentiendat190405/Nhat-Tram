## Nhất Trảm: hình ảnh chiến đấu

- Vệt chém thường lấy từ lịch sử tọa độ chuôi và mũi thật. Trượt hoặc né không vẽ một vụ va chạm.
- F/R dùng các bề mặt có cạnh sắc, mặt tán sắc và đuôi khói địa phương; hướng, bề rộng và khe thoát Tử Nguyệt lấy từ mô phỏng. Tử Nguyệt giữ vùng trống, không lấp bằng khói. F/G không có một hình phép thứ hai bay ở bàn tay sau khi phóng.
- Sơ Thiết: đâm và đường chém thép phẳng. Trúc Ảnh: thân trúc và lá mở ở các đốt. Nguyệt Ảnh: mũi lướt và đuôi én. Xích Liên: đôi đường nghịch chiều, ba cánh cuộn. Phượng Dực: các nhánh/quạt có cánh lông. Tử Nguyệt: hai nửa liềm, khe tránh thật. Diệm La: lưỡi bổ và dòng lực bén xuống nền. Long Ngâm: vảy lật ở F, đầu/thân rồng chuyển động của R.
- Rồng WebGL dùng rig Họa Long của dự án. Bản CPU dùng khối thân dựng theo tiết diện cột sống và vảy, chân, móng có chiều sâu; đầu dùng 9 góc chiếu × 2 thế hàm nướng từ chính rig. Đây là lớp dự phòng tương tác, không phải CGI ngoại tuyến.
- Va chạm chỉ có một tâm theo dữ liệu thế giới. Chân trụ có bụi, bàn chân đang tung đòn không phát vòng sáng. Kết quả cú đá, đỡ, phản, xuyên, va kiếm và đòn kết thúc không dùng chung một tia sáng giữa hai người chơi.
- Tư liệu mới tự sinh: `tools/bake-ink-billows.py` dựng atlas mực/khói 8 sắc × 8 cấu trúc; `tools/bake-pearl-head.mjs` chiếu các mặt của long thủ dự án qua bộ raster có depth buffer. Chạy từ thư mục dự án. Không thêm tài nguyên tải ngoài hoặc nhạc vào bản này.
- Đối chiếu: `node pressure-contacts-check.mjs`, `node skill-detail-check.mjs`, `node sweep-check.mjs`, `node wind-check.mjs`, `node waves-check.mjs`. Chạy `node verify.mjs --stress` để gom các kiểm thử.
- Khi đã có `@napi-rs/canvas`, dùng `NT_RIG=yen-v33.glb NT_FX_OUT=/duong-dan-tuyet-doi NT_FX_CELLS=1 node v33-effects-plates.mjs` để xuất 144 ảnh kiểm định theo thời điểm/camera. Đặt `NT_BASELINE_DIST` trỏ đến thư mục dist V32 rồi chạy riêng để so sánh riêng lớp hiệu ứng cùng mô phỏng.
- Kết quả renderer CPU không đại diện FPS trình duyệt/điện thoại. Không công bố điểm tuyệt đối cho phần nhìn.
