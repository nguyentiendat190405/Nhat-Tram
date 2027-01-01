# Nhất Trảm: kiểm lại combat V35
Từ gốc source, chạy các lệnh dưới đây bằng Node, không cần trình duyệt hoặc GPU. Trò chơi chạy ở bước vật lý 1/120 giây; QA gọi Match.input và thả đòn qua cùng API như bàn phím. Không thay đổi luật game dựa trên kịch bản QA.

    node tools/combat-audit/space-sim.mjs . 500
    node tools/combat-audit/chapter-sim.mjs . chapter
    node tools/combat-audit/chapter-sim.mjs . tactics
    node tools/combat-audit/arts-sim.mjs . 30
    node tools/combat-audit/response-sim.mjs .
    node v35-combat-check.mjs
    node landing-check.mjs
    node verify.mjs --stress

## So sánh cùng đầu vào với bản V34 đang chạy trước đó
- Sơ Thiết đấu Khó, 5 map xoay vòng, bắt đầu sau 0–0,5s, mỗi nhịp 500 hiệp, nhiễu độc lập với phản ứng máy. 150/250/350/500/750/1000 ms: **V34 496/482/468/433/380/269; V35 192/167/153/137/65/136** chiến thắng. Không timeout. Cả sáu nhịp dưới 50%; đây không phải tỷ lệ thắng dự đoán của người thật.
- Trong 500 hiệp mỗi nhịp V35 có 65 chiến thắng không qua lần đỡ/né nào; phần còn lại theo thứ tự 127/102/88/72/0/71 đến sau né, không có chiến thắng nào sau khi đã bị máy chặn rồi ép đánh lại bằng riêng phím Space. Lưỡi vào đối thủ đang thu kiếm vẫn có thể kết liễu (kiểm cả hai ghế).
- Chạy áp sát rồi E và J mỗi ~150 ms, 250 hiệp/mức: V34 **250 thắng ở cả 3 mức**. V35 **160/70/45** ở Dễ/Vừa/Khó. Khó: 45 E trúng có J nối, 205 E hụt (máy thực sự lộn, có thể phản theo Q→J); bài J không đá cùng đầu vào: 177/250. Ở cự ly 1,6m với đối phương giữ thủ, nhập J cùng lúc E hay trước lúc chạm đều không tạo đòn nối; nhập sau khi trúng ở mốc 250–550 ms thắng; quá 650 ms đã kịp thủ. Kiểm tra tuyến tính có bước rời rạc chứ không phải đo cửa sổ chính xác đến từng ms.
- Bốn kịch bản thực chiến (200 hiệp mỗi ô), thứ tự ải Mộc An/Phi Yến/Tử Vân/Hồng Liên/Bạch Long:
  - Lặp Space: 135/135/62/62/52.
  - Chạy vào lặp chém J: 200/199/188/188/69.
  - Chạy vào E→J liên tục: 127/127/70/70/37.
  - Thử F/G xen kẽ: 174/133/138/124/31.
  - Không có kịch bản nào trong bốn kịch bản thắng ≥95% qua cả năm ải; không có hiệp timeout. Hai ải dễ vẫn rất dễ nếu dùng J áp sát. Các bộ số là những kịch bản cố định; không khẳng định đã bao quát mọi chiến thuật hoặc người chơi đối kháng.
- 96 cấu hình đạn (8 kiếm × F/G/R × 3/6/8,8/12m), mỗi cấu hình 30 hạt giống. Sử dụng thời điểm R vừa nhả (đặt meter đầy **trong fixture**), không đo chiến thuật đứng yên tụ R. Với Tán Vũ F 8,8m, số lần trúng máy Khó giảm 23/30 xuống 1/30; máy nhận ra ba nhánh thay vì luôn né vào nhánh bên. Quy luật đối chiêu, hai nhịp và UR+ vẫn qua 1.000 kịch bản riêng trong playtest-check.
- Q trước/sau ngưỡng 1,70m: 2,03m → dưới 0,02m chênh nơi tiếp đất khi vị trí ban đầu đổi 1cm. Quét 5.020 điểm ngang, hai ghế và hai hướng, sai khác tệ nhất dưới 8,6cm mỗi 1cm; không còn tạt qua vai bên kia hơn 1,9m. 800 trường hợp mép sân giữ đúng khoảng cách cơ thể (1,02m); người đứng yên không bị đẩy. Sát chướng ngại, góc lộn thay đổi nhanh hơn chuyển động trên bãi trống; không hứa bất biến từng cm.
- Phòng thủ: 5 chém thường 100→5; cú sáu phá thế 0,40s và hồi về 32. Đỡ sóng: F nhẹ 15; G 23; R 21; kiếm hạng nặng 32. Lao 23; cận chiến 19/27/42. Gạt đúng hồi 12; UR+ không phản ngược. Phòng tập chỉ giữ miễn chết cho hình nhân hoặc người trong minh họa giao chiêu; ở bài Tập đỡ, đứng im trúng, giữ K đỡ và tốn thế. Phản đòn thật có thời gian hồi, không được hủy bất kỳ động tác nào theo ý.
- Hiệu ứng và thế đứng được kiểm chéo riêng: ảnh so sánh cùng giai đoạn cho thấy tay/kiếm chùng khi gần vỡ thế, động tác gối hạ và kiếm không dựng thẳng sau KO. Tầm hit vẫn do các quỹ đạo va chạm, không theo hiệu ứng hay camera. Số liệu trên không phải chứng nhận đồ họa “10/10”.
