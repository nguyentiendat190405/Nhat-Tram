# Nhất Trảm V35 · Kiểm chéo trước phát hành

**Kết luận:** Không còn lỗi chặn phát hành trong các trường hợp đã tái hiện và đo lại. Không quy đổi thành điểm chất lượng tuyệt đối. V34 là bản đối chứng lấy từ phiên bản chính thức 84f8f3e. V35 có bảng định danh mã và GLB kèm theo (freeze.sha).

## Mô phỏng độc lập

Cùng hạt giống và cùng trình điều khiển cho hai phiên bản. Bước 1/120 giây, không cấp thêm tài nguyên cho người chơi; thời hạn 12 giây/hiệp. Dùng hai nguồn số ngẫu nhiên độc lập cho thời điểm bấm và hành vi máy, không đọc phím tương lai.

| Khoảng nhấn Space | Thắng Khó trên V34 | Thắng Khó trên V35 |
|---|---:|---:|
| 150 ± 50 ms | 492/500 | 187/500 |
| 250 ± 67 ms | 482/500 | 164/500 |
| 350 ± 100 ms | 465/500 | 147/500 |
| 500 ± 125 ms | 439/500 | 133/500 |
| 750 ± 117 ms | 377/500 | 68/500 |
| 1.000 ± 167 ms | 286/500 | 138/500 |
| Tổng | 2.541/3.000 | 837/3.000 |

Không nhóm nào hết giờ. Trong 250 lượt chạy áp sát rồi bấm E kèm J, máy Khó bị hạ 250 lần trên V34, còn 45 lần trên V35. 45 cú đá trúng dẫn tới chém bồi; 205 cú đá hụt sau né thật dẫn tới phản công. Nếu chỉ chạy áp sát và chém J, người chơi vẫn thắng 177/250. Đây là kết quả của các lối nhập lệnh xác định, không đại diện tỷ lệ thắng giữa hai người thật.

Trên từng ải, chỉ bấm Space mỗi 150 ms: V35 thắng lần lượt 135, 135, 62, 62, 52 trên 200 lần/ải. Bài đo dùng đúng kiếm, độ khó và chỉ số chương của từng ải. Với Phượng Dực mở F ở 8,8 m, người chơi thắng 7/200 (trước 150/200); Xích Liên ở cùng tầm có 34 trường hợp máy đỡ được cả hai nhịp. Có thử thêm ở 3, 6, 12 m.

## Cơ chế đã kiểm chéo

- 5 võ đài × 8 kiếm: 40/40 bài kiểm bộ nhận lệnh thật cho F/G, Tập đỡ, đổi cự ly và Hồi thật. Nhánh Khuyết Nguyệt để trống giữa đúng thiết kế.
- Người không nhập lệnh trong Tập đỡ thua ngay khi trúng Long Ngâm; K đỡ hai nhịp; Q và bước ngang đúng lúc tránh được. Không còn tự đỡ hộ người tập. Khi đổi Hồi thật, bài tập đặt lại có báo; thử bấm lại dưới thời gian hồi thực của từng chiêu không bỏ qua bộ đếm.
- Hai chỗ ngồi đều mất thế 100 → 81 → 62 → 43 → 24 → 5; nhát thứ sáu phá thế và gây choáng. 192 tình huống thử chiêu trên tám kiếm, hai hướng và bốn cự ly có 168 lần trúng thật; tất cả 168 phiếu kết quả đều đúng người, kiếm, chiêu và tọa độ. 24 lần còn lại là trượt.
- Lộn Q qua người: quét 1,68–1,72 m từng centimet, hai bên, sát tường, mục tiêu bước tới và hai người cùng lộn. Mức nhảy điểm đáp từng tới 2,03 m trên V34, còn ≤0,020 m trong nhóm chính. Quét thêm 5.020 vị trí theo phương ngang, hai chỗ ngồi/hướng; mức chênh giữa mẫu liền kề ≤0,086 m, không còn nhảy ~1,9 m sang vai đối diện.
- Tái hiện lỗi không khởi tạo bộ đệm nền 300×150 ở V34 bằng Canvas thật. V35 vẽ được nguyên khung đấu với mô hình và nền gốc ở kích thước này.
- Dựng lại các pha áp sát, chém–đỡ, tụ lực, hai nhịp Long Ngâm và kết liễu bằng pipeline CPU nạp GLB thật; đối chiếu trước/sau theo cùng đầu vào. Kiểm thêm cảnh ngã qua ba góc và hai tỉ lệ khung hình. Không quan sát thấy lỗi vai vuông, kiếm giữ dựng đứng khi ngã hoặc mất chân khỏi khung trong các cảnh thử.

**Giới hạn:** Các con số là đo trên mô phỏng, không phải người chơi thực; hình là dựng bằng bộ hiển thị phần mềm, không đo GPU điện thoại/FPS trên phần cứng thật. Chưa nghiệm thu mù với người mới hoặc người chơi đấu kiếm; chưa đánh giá âm thanh trên loa/ tai nghe vật lý.
