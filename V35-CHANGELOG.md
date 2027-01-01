# Nhất Trảm V35 — chiến đấu có thể đọc và phản ứng

Phạm vi: sửa từ mã nguồn Site 29 / V34, theo báo cáo kiểm định V27 (17 trang, 31/12/2026). Không thay giao diện chính, hình ảnh gốc của 5 võ đài, cửa hàng, trạng thái sở hữu, luật một nhát trúng người hay nghi thức đầy đủ ở trận đầu.

## Điều khiển và luyện tập
- Space trong kết quả trận không tự mở trận mới. Nút Đấu lại hoặc Enter sau khi ổn định bảng kết quả là hành động riêng.
- Lần mở đầu vẫn 5,10 giây và đủ trình tự 1–2–3–START; vòng sau vẫn chào nhau nhưng bỏ phần đi vào sân (~2,08 giây ở 60 Hz). Không tính giờ trận/cho phép lệnh khi nghi thức còn khóa.
- Thử kiếm: đổi cự ly thực (3,0 / 6,0 / 8,8 m), Tập đỡ cho đối thủ tập thi triển, Hồi thật bật đúng thời gian hồi của trận. Đổi chế độ đặt lại bài tập có thông báo. Không trao thưởng trong tập.
- Cập nhật hướng dẫn nối trảm theo tiếng chạm, tì kiếm do hai lưỡi gặp nhau, đổi thế đỡ H/T, hất kiếm, phạm vi UR+. Kết quả hiển thị đòn, cự ly và trạng thái người trúng từ dữ liệu trận, không suy đoán.
- HUD thể hiện thời gian hồi, mức thế thủ và cảnh báo sắp vỡ; camera được kiểm khi đổi góc/khóa mục tiêu, không giấu phần cận cảnh.

## Cổng phát hành
Chạy `node verify.mjs --stress` trên mã thực tế. Tách kiểm thử logic/cân bằng, hình ảnh, âm thanh và thao tác browser. Không dùng số lượng bài kiểm tra thay cho thử chơi. Bài kiểm tra CPU/Canvas không chứng minh hiệu năng trên GPU vật lý hay điện thoại thật. Kết quả trước/sau của nhóm độc lập được lưu trong biên bản QA của phiên này.

## Kết quả kiểm định
- Nhóm kiểm chéo độc lập trước/sau cùng 3.000 hạt giống/kịch bản: chỉ bấm Space ở độ Khó, 2.541/3.000 (84,7%) xuống 837/3.000 (27,9%). Không nhóm nhịp nào trên 50% và không hiệp hết giờ. Khắc chế là phản ứng với động tác lao hiện ra, không đọc phím người chơi.
- Chạy áp sát E→J: 250/250 xuống 45/250. Chém bồi yêu cầu xác nhận cú đá thật; 205 lần né/hụt được phạt. Cú lao vào nhịp hồi đối thủ vẫn trúng cả hai chỗ ngồi.
- Cơ chế năm ải thực tế khác nhau. Lộn Q không còn đổi điểm đáp gần 2 m ở mốc 1,70 m; kiểm thêm 5.020 vị trí theo phương ngang, hai chỗ ngồi, biên sân và đối thủ động.
- Hai bên thế thủ xuống 5 sau năm nhát chém; nhát sáu vỡ. Đỡ sóng từ xa cũng mất thế, tập phòng thủ thực, không tự đỡ hộ người chơi.
- Vải áo được nối vòng đỉnh và hiệu chỉnh trọng số, tay/thủ thấp/đòn ngã đã hiệu chỉnh; giữ khớp và dữ liệu va lưỡi. VFX nhóm 3 nhánh và 2 nhịp, vệt kiếm thật, khói theo rig rồng, chế độ giảm chuyển động.
- Toàn bộ 65/65 bộ kiểm `verify.mjs --stress` đạt. Nhóm độc lập chạy 40 tổ hợp nhận phím, 192 lượt chiêu (168 trúng đúng dữ liệu kết liễu, 24 hụt đúng), 34 khung A/B với GLB thật. Browser software: thử tập phòng thủ, cự ly, hồi thật; trận Khó kết thúc thật có kết quả/lý do, Space không tự tái đấu, nút Đấu lại mở khóa hiệp mới; không lỗi ứng dụng trong console. 
- Kết quả mô phỏng không đại diện người chơi thật. Chưa xác nhận thiết bị di động/GPU vật lý hoặc âm thanh trên tai nghe thật. Không tự gắn điểm mỹ thuật tuyệt đối.

Hồ sơ đo: `tools/combat-audit/README.md`; báo cáo đối chứng riêng `tools/combat-audit/independent-v35/REPORT.md`.
