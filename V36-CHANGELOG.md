# Nhất Trảm V36 · Phản trảm

Bản này tiếp nối V35 (d456b0c). Giữ mẫu Yên của V35, luật một nhát, thế thủ, 5 ải, bài tập, hành vi máy và điều khiển đổi thế. Logo ở trang chính chuyển sang mặt chữ trắng ngà, cạnh vàng, áo tím sẫm. Dữ liệu trong dist chạy trực tiếp.

## Thao tác

- Khi đối phương chém thường, chọn đúng thế đỡ rồi nhấn K hai lần sát thời điểm va chạm. Sau khi hất được kiếm, nhấn J. Người thứ hai dùng I và U. Cảm ứng có thể vuốt ngay từ nút Đỡ và chạm Chém khi kiếm bị hất lên.
- Khi đã chặn được đòn lao, có thể nhập lệnh chém trong lúc lùi. Nếu chỉ đỡ thường, người lao vẫn có cơ hội thủ. Đổi ý sang né trong lúc chuẩn bị nối chém sẽ ưu tiên lệnh mới hợp lệ.
- Thân người hạ khi áp sát, chuyển lực theo chân trụ. Tay sau giữ chuôi khi vung. Sau đòn quyết định, cơ thể khựng rồi khuỵu gối. Nhịp chậm đến sau va chạm và tắt khi chọn giảm chuyển động.
- Máy quay giảm đảo chiều khi hai người lướt qua nhau. Điểm va chạm là mốc cho tia lửa, hướng rung và âm thanh trái phải. Gạt kiếm, vỡ thủ và kết liễu có âm sắc riêng. Một cú lao phá thủ chỉ tạo một tiếng vỡ.

## Đối chứng

- Ở 120 Hz, cho mỗi ghế nhận chém thường tại 1,25 / 1,68 / 2,20 m. Gạt đúng rồi nhập lệnh chém ngay. Sáu kịch bản cùng cho thời gian từ hất kiếm đến trúng đòn giảm từ 433 ms ở V35 còn 325 ms. Đo trong mô phỏng, không tính trễ của thiết bị.
- kinetic-pose-check.mjs đo 1.324 mẫu theo quỹ đạo động tác với mô hình phát hành. Tay sau lệch tối đa 2,98 cm trong phạm vi bài kiểm. edge-track-v27.mjs đã tạo lại từ chuyển động mới.
- impact-direction-check.mjs kiểm hai hướng lướt và các điểm va chạm. Trong 416 khung đã đo, góc quay ngược lớn nhất là 1,29 độ. duel-beats-check.mjs kiểm âm thanh và thời gian kết liễu ở 24, 30, 60 và 120 Hz.
- Chạy lại paper-grid trong tools/combat-audit/independent-v35. Ba nhóm 9.250 hiệp mô phỏng giữ kết quả V35, gồm 837 lần thắng trong 3.000 hiệp chỉ bấm Space ở độ Khó. Số liệu của bộ space-sim riêng dùng hạt giống khác. Chưa đo độ hài lòng của người chơi, loa và GPU điện thoại.
- Kiểm tra lại bằng lệnh `node verify.mjs --stress`. Thử trên trình duyệt ở Anh Hoa Hồ, Sơ Thiết đấu máy Khó, chặn lao, kết quả thua vì chém tại 1,5 m, đấu lại, trở về trang chính.
