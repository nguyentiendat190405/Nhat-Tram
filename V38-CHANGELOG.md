# Nhất Trảm V38

Bản này ghép lên mốc V37 (5901f35). Giữ 1.040 khung hình dự phòng, sáu màu áo và các chỉnh sửa đặt chân, thế chém của V37.

## Thử trực tiếp

Mở các đường dẫn sau trong cùng bản dựng. Dùng nút tốc độ để chuyển giữa 1×, 0,5× và 0,25×. Chọn F, G hoặc R trên thanh Thử kiếm rồi nhấn Thi triển. Khi tắt Hồi thật, mỗi lần thử bắt đầu lại ở cự ly đã chọn. Dùng phím hoặc nút chiến đấu bên dưới để tự ngắm và nối chiêu từ vị trí hiện tại.

| Đường dẫn | Điểm kiểm tra |
| --- | --- |
| `dau-may.html?thu=7&goc=ngang` | Bạch Long Xuất Hải có hai nhịp. Quan sát gáy và đuôi lúc phóng. |
| `dau-may.html?thu=5&goc=ngang` | Khuyết Nguyệt tách hai mũi giữa đường, chừa khe né ở tâm. |
| `dau-may.html?thu=4&art=f&goc=ngang` | Ba nhánh Tán Vũ tách sau bước tiến của Yến. |
| `dau-may.html?thu=5&art=g&goc=ngang` | Tử Long chỉ đổi hướng trong đoạn giữa. |
| `dau-may.html?thu=1&goc=ngang` | Quay mặt khỏi mục tiêu rồi đánh hụt để xem vệt Hồi Trúc bắt đầu lượt về. |
| `giao-dau.html` | Đổi áo, chọn Tì kiếm, tua nhanh qua đoạn tiếp xúc và quay lại. |

## Phần mã dùng chung

- `combat.mjs` tính bước di chuyển còn lại khi xuất chiêu. `range.mjs` lấy cùng độ dịch chuyển khi vẽ hướng. Không thay tầm đánh, tốc độ bay, sát thương hay điều kiện phản đòn.
- `flight-record.mjs` ghi tối đa 40 mẫu mỗi luồng sau xử lý va chạm. `spirit-flow.mjs` dùng chúng cho dải sáng và hạt. Nét phát chiêu dùng Eteru. Vị trí các hạt lặp lại được khi phát cùng một đòn ở cùng thời điểm. Khi đổi hướng về hoặc gạt, vệt mới khởi tạo lại. Khi có khe né, chỉ lớp vẽ trăng được vẽ trong vùng này.
- Giao đấu dùng chung mẫu Yến, bảng màu và bộ lắp kiếm ở đường dựng trực tiếp. Máy thiếu WebGL có thể dùng bộ khung hình V37, theo từng cặp trang. Bản vẽ sẵn không đổi được hình học kiếm theo trang bị.
- Trang chủ dùng tranh Yến và lớp lá phong động. Logo chữ tách khỏi nhân vật.

## Kiểm tra lại

Chạy `python build.py /tmp/nhat-tram.html` từ thư mục gốc có các gói đã cài. Thư mục phát hành là `dist`. Kiểm tra bằng `node verify.mjs --stress`. Để so điểm ảnh cần có `@napi-rs/canvas`. Hai bài kiểm tra có tên v36 được giữ tên theo nhánh ban đầu. Bài arc kiểm góc 7.380 cặp đoạn trong 180 tư thế. Bài current kiểm 48 ca phóng, tọa độ vệt và thao tác trong Thử kiếm. Số đo dựng rồng riêng trên CPU không đại diện cho tốc độ khung hình cả trận.

Mục cần kiểm trên thiết bị thật gồm hai rồng cùng xuất hiện, giữ và nhả R sau khi đổi góc B, chuyển giữa 3 m và 8,8 m, đổi trang khung hình trên máy ít bộ nhớ.
