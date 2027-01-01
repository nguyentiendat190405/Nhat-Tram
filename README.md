# Nhất Trảm V39

## TVC giới thiệu game

**Nhất Trảm V39 · 2:02**

[Chơi thử trên trình duyệt](https://nhat-tram.kh-ng-gian-l-5430.chatgpt.site/) · [Tải video 2K/30 FPS](https://github.com/nguyentiendat190405/Nhat-Tram/releases/download/v39-tvc/Nhat-Tram-V39-TVC-2K-30fps.mp4)



https://github.com/user-attachments/assets/632933b9-b0f5-4214-a90c-1db8f4427fec



Game đối kháng katana với tám thanh kiếm và năm đấu trường. Chọn **Thử kiếm** để luyện chiêu, **Đấu máy** để đấu với đối thủ máy, **Vượt ải** để đi qua năm trận hoặc chơi hai người trên cùng thiết bị.

## Chạy game

Kho đã có bản chạy trong `dist/`. Từ thư mục gốc, dùng Python 3 để mở máy chủ cục bộ.

```sh
python -m http.server 8080 --directory dist
```

- [Trang chủ](http://localhost:8080/)
- [Thử Long Ngâm trên Anh Hoa Hồ](http://localhost:8080/dau-may.html?thu=7&san=2)
- [Thử Diệm La tại Tịch Anh Các](http://localhost:8080/dau-may.html?thu=6&san=4)

## Điều khiển khi đấu máy

| Thao tác | Phím |
| --- | --- |
| Di chuyển, chạy nhanh | WASD, giữ Shift |
| Chém, đỡ, đổi thế đỡ | J, K, H |
| Né, đá, lao chém | Q, E, Space |
| Kiếm thức, pháp khí | F, G |
| Tụ và thả tuyệt kỹ | Giữ R đến khi đầy Kiếm Ý và đã tụ ít nhất 0,45 giây, rồi thả |
| Đổi góc nhìn, bật hoặc tắt khóa mục tiêu | B, C |
| Tạm dừng | Esc |

Vòng ngắm báo đối thủ đang nằm trong đường chiêu. Đối thủ vẫn có thể né trước khi chiêu tới. Xem **Thông tin game** để tra phím của người chơi thứ hai.

## Thay đổi trong V39

- Khôi phục video lá phong, chỉnh chi tiết sàn đấu, mặt nước và ánh sáng trên trang phục.
- Căn hướng di chuyển theo camera ở góc rộng và góc cao. Chỉnh tư thế khuỷu tay, cổ tay và chuyển động trả kiếm sau khi lộn.
- Tách hiệu ứng trúng đòn, đỡ, phản đòn, vỡ thế và đối chiêu. Hiệu ứng dùng tọa độ va chạm do mô phỏng trả về.

## Dựng lại và kiểm thử

Dùng Node.js, npm và Python 3. Bản V39 được kiểm tra với Node.js 24. Giữ các tệp trong `dist/` vì thư mục này cũng chứa mô-đun nguồn, hình ảnh, phông chữ, video và mô hình 3D.

```sh
npm ci
python build.py Nhat-Tram-V39.html
npm test
```

Chạy game bằng máy chủ cục bộ như hướng dẫn trên. Một số bài kiểm tra điểm ảnh cần `@napi-rs/canvas`. Nếu môi trường chưa có, chạy `npm install --no-save --package-lock=false @napi-rs/canvas` trước khi kiểm thử. Xem [bộ kiểm thử](verify.mjs) và [ghi chú các phiên bản cũ](docs/README-legacy.md).

## Mã nguồn và tài nguyên

| Tệp | Nội dung |
| --- | --- |
| [app.js](app.js) | Sảnh chính, kho kiếm và tiến trình |
| [combat.mjs](dist/combat.mjs) | Mô phỏng giao đấu |
| [actors.mjs](dist/actors.mjs) và [kamae.mjs](dist/kamae.mjs) | Chuyển động và tư thế cầm kiếm |
| [view.mjs](dist/view.mjs) | Camera và hướng di chuyển |
| [strike-bloom.mjs](dist/strike-bloom.mjs) | Vòng ngắm và hiệu ứng tại điểm chạm |
| [wardrobe.json](dist/wardrobe.json) | Thông số katana |

Xem [thông tin tác giả và giấy phép](dist/licenses.txt), [Eteru VFX](dist/eteru/NOTICE) và [giấy phép của Eteru](dist/eteru/LICENSE). Các tài nguyên đi kèm có điều kiện sử dụng riêng.
