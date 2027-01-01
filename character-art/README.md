# Yến · phục trang Aizome

Bản nhân vật cho **trận đấu Nhất Trảm**. Không thay menu, phim mở trận hay asset trưng bày. GLB gốc vẫn được giữ nguyên làm bản đối chiếu.

- `dist/yen-v33.glb`: 10.071.948 byte, SHA-256 `451f9f180f8e0530c75156bbf0ab0793147a2b131de0acbba75435a951e8f9f0` (Aizome V35; giữ tên file tương thích).
- `dist/costume-palette.mjs`: thuốc nhuộm cho sáu phối đồ; gọi **sau khi** vật liệu đã được clone riêng cho từng người chơi. Áo và obi có màu riêng ngay cả ở fallback sprite.
- Tái dùng có chủ đích: bộ xương Yến, chuyển động Vermilion/Jade, mặt/biểu cảm, bàn tay/móng, chân, vị trí lắp kiếm và dấu lưỡi kiếm của dự án. Không lấy mẫu của game bên ngoài.
- Dựng mới: tóc ngắn chia cụm cong, áo giao lĩnh và lớp haori xẻ tà, cổ gập, cổ tay có lót, cẳng tay bọc, dây obi, hai ống hakama có nếp và gấu riêng. Ba texture nhúng là vân dệt/thuốc nhuộm, lá lau và phù hiệu tự vẽ bằng script, không tải họa tiết từ ảnh tham chiếu. Tất cả dùng sRGB/PBR. Hai ống hakama là các mesh độc lập, tránh việc giản lược đỉnh trên CPU kết hợp nhầm đỉnh hai chân. Vải quần dùng nền chàm xám trung tính và mask nhuộm mềm, không đổi khi đổi màu áo; áo cùng đai phân tách hai đội.
- Phần áo được đánh dấu `extras.authoredGarment=true`. Bộ may lại hakama đời trước không được thay mesh này. Tâm đánh đòn vẫn do combat/marker quyết định.

## Dựng và kiểm

Từ thư mục dự án, với Blender 4.3+, Pillow và NumPy trong Python của Blender:

```sh
blender -b -t 2 --python-exit-code 1 -P character-art/build-yen.py -- dist/yen.glb /tmp/yen-geometry-v33.glb
python character-art/material-v34.py /tmp/yen-geometry-v33.glb /tmp/yen-v34.glb
python character-art/verify-material-v34.py /tmp/yen-geometry-v33.glb /tmp/yen-v34.glb
python character-art/tailor-v35.py /tmp/yen-v34.glb dist/yen-v33.glb
python character-art/check-v35.py dist/yen-v33.glb
python character-art/verify_glb.py dist/yen.glb dist/yen-v33.glb
node character-art/check-poses.mjs /tmp/yen-v33-poses
YEN_ASSET=dist/yen.glb node character-art/check-poses.mjs /tmp/yen-before
blender -b -t 4 --python-exit-code 1 -P character-art/blender-portrait.py -- dist/yen-v33.glb /tmp/yen-portrait
```

`check-poses` dùng **chính** makeActor và bộ raster CPU của trận đấu, với cùng tọa độ máy/động tác cho cả hai model; nền xám chỉ để nhìn silhouette. `blender-portrait` dùng Cycles CPU và ánh sáng riêng để nhìn gần, không phải ảnh chụp trực tiếp trong game. `check-look.cjs` là tùy chọn nếu máy có Chromium, Playwright và WebGL2. Máy build lần này chỉ có launcher Chromium, không có executable; không dùng ảnh WebGL giả làm bằng chứng.

## Đối chiếu geometry V33 (lịch sử)

- So trực tiếp JSON và byte: giữ đúng tên/thứ tự 95 joint; transform/hierarchy và inverse-bind không đổi; giữ nguyên Socket_Katana, Katana, Edge_Start, Edge_End. Tất cả input/output sampler của mỗi clip 87-channel Vermilion/Jade vẫn khớp bit.
- Geometry trang phục/tóc mới: 15.040 vertex (tính cả biên chia theo vật liệu), 24.422 tam giác. Kiểm đủ tọa độ/normal/skin hữu hạn, index hợp lệ, max sai số tổng skin weight `1.1921e-7`.
- Đối chiếu 27 khung theo ba góc: dáng thủ, chạy với kiếm, hai hướng đỡ, nạp lực, chuẩn bị đòn, đòn trả, kết đòn và thu người khi né. Không thấy rách nối lớn giữa hai ống quần hay vật liệu bay rời. Ở tư thế thủ cao và chém chéo, tay áo tự nhiên che một phần mặt. Chưa phải chứng minh không bao giờ có giao cắt ở mọi góc/tick.
- Đây là nhân vật **cách điệu cho camera gameplay**, không phải tái tạo 1:1 ảnh mẫu, không mô phỏng tóc từng sợi hay mô phỏng vải offline. Mắt và họa tiết cổ tay không được thiết kế để đọc ở máy quay rất xa.

Vòng đối chiếu cuối: cùng trận/camera 860×484, cả pass trước và pass mới (không thay input hoặc tăng ánh sáng một nhánh), nhóm mỹ thuật độc lập chọn pass mới vì nếp chính đã đọc được ở cự ly chơi. Chỗ giao giữa lớp áo vai đậm và tay áo vẫn hơi sắc khi soi crop; có thể cải thiện thêm ở một đợt retopology lớn.

## Phiên bản vật liệu V34

- Bản geometry V33/pass6 không đổi: node/skin/morph, 92.444 tam giác, 88 primitive, 606 accessor kiểm bitwise; chỉ thêm UV riêng cho lưới da mặt/cổ. Nhuộm vải thân/tà/tay riêng UV, tối tại nếp, chỉ thêu ở đúng cổ tay, vân đai, kim loại lam ở cẳng tay, shading mặt/cổ và tóc lam đen mềm. Tất cả bitmap màu do script tự vẽ; 16 ảnh nhúng tổng cộng.
- Đường dẫn giữ nguyên `yen-v33.glb` trong workspace V34. Không dùng bản preview trong dist; V33 frozen workspace riêng không chỉnh.
- So sánh cùng khung thật 860×484 ở góc chiến đấu giữa V33 và V34; QA độc lập xác nhận nếp vải và mặt/tóc đọc rõ hơn, nhưng chưa phải tái điêu khắc silhouette. Không thay đổi gameplay, hitbox hoặc rig. Cận mặt đã hạ tông đỏ mũi, tránh cảm giác trang điểm.

## V35 · Vai liền, áo giao lĩnh và lưỡi thép

- Nối thân và tay áo qua 46 điểm may ở mỗi vai, có cùng vị trí, pháp tuyến, trọng số và chỉ số xương. Điều chỉnh trọng số ngay tại nách/vai cho tư thế đưa kiếm lên cao. Cổ lót là bề mặt gấp gần cổ, hai ve theo mặt thân thật; tà áo và đai đỏ kế thừa bản cũ. Nhuộm mảng chéo sau lưng với phù hiệu lá lau ngay trong vải, không dán hình nổi lên vai.
- Nhóm tóc dài phía sau gom vào búi buộc thật; thu gấu hakama mà không rút ngắn trang phục hay sửa độ cao bàn chân. Mặt và biểu cảm gốc giữ nguyên.
- Cả tám lưỡi kiếm thực trang bị dùng `Koshirae_steel`, không phải bộ kiếm gốc ngay trong GLB. `steel-v35.mjs` lấy đường bao theo chiều lưỡi để tách mặt tối, vùng tôi và cạnh phản quang; giữ đúng đỉnh/index/normal, đầu và chuôi của mẫu gốc. Hai đường vẽ dùng cùng bảng màu; vệt sáng phủ ngoài giảm độ đục để không tẩy trắng thân thép.
- Kiểm: cả 92 điểm may khớp đúng từng byte; 95 xương, 4 dấu lắp kiếm và hai clip gốc 87 kênh không thay đổi. 704 lượt kiểm hình học tư thế; 8 phối kiếm và khoảng hở vỏ đã qua bộ kiểm của repo. Đối chiếu tĩnh: cùng góc Cycles và cùng bộ góc gameplay. Không quảng cáo đây là thử đủ mọi thiết bị, mọi khung hình.
