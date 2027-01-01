# Nhất Trảm V37 · Đồng bộ Yến

Mốc gốc là ec0d4fd, Sites 31. Giao đấu dùng đúng yen-v33.glb như trận trực tiếp và cùng sáu bảng màu. Mẫu gốc yen.glb giữ lại cho công cụ tạo hình và đối chiếu. Hai đoạn diễn của Giao đấu vẫn là cảnh biên đạo. Logo và nền trang chính là minh họa riêng.

Bộ dự phòng mới gồm 672 khung Giao đấu và 368 khung di chuyển, thủ thế. Giữ nguyên thời điểm chạm và dữ liệu xương của từng khung. Trình dựng trước dùng @napi-rs/canvas và ffmpeg cài trong môi trường mỹ thuật. Để tái tạo từ gốc dự án bằng Bash, chạy

```bash
out=$(mktemp -d)
printf "%s\n" y{0,1}{0..6} steps{0..7} | xargs -P 4 -n1 node character-art/bake-unified.mjs "$out" &&
node character-art/pack-unified.mjs "$out" &&
node_modules/.bin/esbuild rig-entry.js --bundle --format=esm --minify --outfile=dist/rig.mjs &&
node_modules/.bin/esbuild duel.js --bundle --format=esm --external:./dist/rig.mjs --minify --outfile=dist/duel.js &&
node verify.mjs --stress
```

Ba thay đổi thế chiêu không sửa combat.mjs, school.mjs hay skill-flight.mjs. Kiểm Phượng Dực G ở đoạn sau khi phóng quạt, Nguyệt Ảnh F lúc chân trước tiếp đất, Xích Liên R ở lần nhả chiêu thứ hai. Mốc chuẩn để nhóm khác so lại là school-pose-v34-check.mjs, dùng cả hai ghế và đủ tám kiếm. Trên bản xem trước đã thử Tì kiếm, đổi áo cả hai người, tạm dừng, tua từng khung và đổi góc. Chưa đo trên điện thoại thật.

Giao đấu khi thiếu WebGL giải mã từng cặp ảnh 2 giây, giữ cặp hiện tại và cặp kế tiếp theo khoảng lặp. Đổi cảnh trước khi ảnh cũ tải xong sẽ loại kết quả đã lỗi thời. Trình duyệt có thể giữ bản sao riêng. Nhánh dự phòng cuối cùng trong trận trực tiếp vẫn có thể dùng đủ 22 tấm nếu cả WebGL lẫn bộ dựng CPU đều hỏng. Chú ý bộ nhớ khi kiểm thiết bị cũ.
