# Nhất Trảm — V34 (combat-first polish)

Kế thừa bản Site 27 của Đạt (nghi thức mở trận và 5 bản đồ đã cập nhật). V33 là bản kiểm nghiệm nội bộ; V34 sửa thêm các điểm jury phát hiện, không thay menu, banner, kho kiếm, bản Giao đấu riêng hay hai cảnh mở đầu của Đạt.

## Những thay đổi thực tế

- Nhân vật Yến: model tóc ngắn, mặt, cổ áo, tay áo, hai ống hakama và vải nhuộm có nét riêng; texture UV, shader có phân tầng sáng/tối, màu hai người khác dễ đọc. Vẫn giữ 95 xương, 4 marker và keyframe gốc; không thay đổi nguồn model/pose của cảnh Giao đấu cũ.
- 24 chiêu F/G/R: biên đạo có nạp lực, chân trụ, hướng xuất kiếm, thu thế khác nhau theo trường phái. Ví dụ Xuyên Tâm đâm thấp, Yến Kích vớt, Liệt Giáp bổ nặng, Bạch Long niệm và phát từ kiếm. Quỹ đạo lưỡi/điểm giày được kiểm từ rig thật; tì kiếm không chồng chân, cú đá không phát vòng kiếm giả.
- Tụ lực, va chạm, phản đòn: giữ nguyên luật one-hit, 2,2 giây Kiếm Ý, hủy/giữ/thả; chỉ phóng khi đủ. Hitstop theo đúng người nhận lực, không dừng cả trận do kiếm khí xa nhau. Đỡ/thế thủ, điểm chạm, recoil, cản chiêu và combo lấy từ trạng thái thật. Hai ghế, AI cùng luật.
- VFX: vệt thép có khí/khói và lớp chuyển màu phù hợp từng kiếm; Bạch Long dựng từ chính mô hình rig, đầu/thân/đuôi/vảy/chân cùng chất liệu. Bảo toàn kích thước va chạm & đường bay.
- Camera và sân: tăng kích thước đọc hai võ sĩ khi cách nhau, giữ cảnh cận chiến, bảo toàn camera lễ mở trận, bố cục mobile không cắt đầu/kiếm, giảm highlight nền đúng điểm giao kiếm. Sàn có thớ, bóng chân đúng phía, không đặt đồ họa che nhân vật.
- HUD trong trận: Kiếm Ý và thế thủ từ trạng thái thật, gợi ý phím hai người, tín hiệu đối chiêu/gạt kiếm, stereo foley và hạn chế clipping; giảm chuyển động khi hệ thống yêu cầu.

## Kiểm thử

Chạy `node verify.mjs --stress` từ thư mục nguồn (Node). Các kiểm thử rig đọc file được nạp thật trên hai đường render. Human-input replay riêng, 5 map × 8 kiếm, không override tọa độ/điểm lực/HP; kiểm mở màn, điều khiển, one-hit và reset. Native CPU render so cùng camera, động tác và thời điểm thật. Phân biệt software fallback và GPU; chưa có xác nhận phần cứng đồ họa thật hay cảm ứng vật lý. Không coi đơn vị test xanh là điểm thẩm mỹ tuyệt đối.
