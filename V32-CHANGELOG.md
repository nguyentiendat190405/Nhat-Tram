# Nhất Trảm — V26–V32

Bản nâng cấp chiến đấu từ bản Site 25 (43e1725b100184cae53151d6345b2a0047b8e9b9). Giữ nguyên bản đồ, logo, banner, menu, hệ kiếm, tiến trình và hai màn mở đầu; tập trung vào trận đấu.

- V26: nâng rig của nhân vật hiện có; điều chỉnh dáng thủ, phối hợp tay/chân, phân bố skin weight hakama và chuyển động thứ cấp, nhịp chuẩn bị và kết đòn. Dùng đúng model/texture katana đã tích hợp, không tuyên bố dựng lại nhân vật CGI từ đầu.
- V27: va chạm chém gần theo quỹ đạo lưỡi thật lấy mẫu từ rig, cửa active, đo điểm chạm, tì khi hai lưỡi giao, đỡ/phản lực và trạng thái hồi. Kết thúc hiệp khi một nhát thực sự trúng thân.
- V28: Kiếm Ý 0–100. Giữ R (L/O khi hai người), khoảng 2,2 giây từ 0; thả ở 100 sau tối thiểu 0,45 giây mới thi triển. Đỡ/né hoặc mất focus hủy; đòn đánh khác không bỏ qua cam kết tụ lực. HUD hiển thị trạng thái theo điều kiện thực, không báo đầy trước một tick. Luyện tập cấp đầy Kiếm Ý nhưng vẫn qua thời gian chuẩn bị.
- V29: vệt lưỡi nhiều lớp, hiệu ứng khí, khói, điểm chạm theo world-space và rồng có chuyển động dọc thân. Bớt vệt cảnh báo đặc, giữ dấu hiệu đòn và hướng né. Tác động hiển thị không quyết định va chạm.
- V30: 8 katana, 24 kỹ năng F/G/R; quỹ đạo, tốc độ, tầm, độ rộng và phản lực khác nhau. Hồi Trúc quay về khi hụt; Khuyết Nguyệt có khe né; Nghịch Lân phản nhanh sau lần đỡ thật.
- V31: camera 3/4 giữ hai người trong khung, rung va chạm nhẹ và có giảm chuyển động; 22 hiệu ứng foley gốc, chống chồng âm thanh. Giữ phần âm thanh cũ của cảnh mở màn.
- V32: kiểm thử hồi quy cùng các bộ kiểm mới. Chạy `node verify.mjs`; `node verify.mjs --stress` cho kiểm sâu. Chạy thử game qua `dist/dau-may.html` (server tĩnh). Không có server multiplayer mới; chế độ hai người dùng cùng máy.

## Giới hạn nghiệm thu

Ảnh/clip QA từ chính mô hình, simulation và renderer CPU của game, không thay bằng video AI hay sửa tốc độ/pose để giả kết quả. Đây không phải screenshot/WebGL trên máy người dùng. Chưa đo được GPU thật, thiết bị cảm ứng vật lý, FPS trình duyệt hay nghiệm thu thẩm mỹ từ người chơi. Không khẳng định đạt 60 FPS. Không dựng TVC mới hoặc đẩy mã lên repo GitHub ở bước này.
