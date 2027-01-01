# Nhất Trảm V3

Bản thử trải nghiệm 2.5D cho một máy. Đấu máy hoặc hai người trên cùng thiết bị. Một nhát trúng kết thúc hiệp. Không cần đăng nhập, không có thanh toán, chưa hỗ trợ PvP qua mạng.

## Chơi thử

Mở tệp HTML độc lập bằng Chrome hoặc Edge. Với gói mã nguồn, chạy `python -m http.server 8080 --directory dist` rồi mở http://localhost:8080. Không cần npm để chơi từ dist.

- Cầu kiếm → Xem trước để xem màn xuất hiện. Chọn Thử chiêu để vào sân ngay. Xem trước không trừ Linh Quả và không mở khóa kiếm.
- Kiếm các → chọn bất kỳ thanh kiếm rồi bấm thử chiêu. Chọn chấm màu để xem trực tiếp áo và đai trên cùng mẫu võ sĩ. Để dùng kiếm trong Vào trận, cần sở hữu và trang bị kiếm.
- Vào trận → Đấu máy. Dùng D tiến một bước, A hoặc Space lùi, J chém, K đỡ, L dùng chiêu. Điện thoại có nút chạm. Bấm Esc để tạm dừng hay đóng bảng đang mở.
- Vào trận → 2 người · Cùng máy. Người 2 dùng ← tiến, → lùi, ↑ chém, ↓ đỡ và / để dùng tuyệt kỹ. Hai người dùng cùng loại kiếm. Trên điện thoại dọc, người 2 dùng hàng nút phía trên.
- Hướng dẫn trò chơi nằm trên trang chính và trong menu tạm dừng.

## Vượt ải

Mở Vào trận rồi chọn Vượt ải. Năm ải dùng năm thanh kiếm khác nhau. Thưởng lần đầu theo thứ tự là 15, 20, 25, 30 và 50 Linh Quả. Trận thường cho chọn một trong ba sân. Cả hai người dùng chung một thanh kiếm trong đấu cùng máy.

## Nhịp đấu

Một nhát chạm hợp lệ kết thúc hiệp. Đỡ trong 265 ms cuối trước khi kiếm chạm. Khi vòng trên đầu đối thủ sắp khép, nhấn K. Nếu đối phương ra Liên trảm, nhấn lại sau 460 ms. Sau khi đỡ đòn cuối, hai kiếm tì nhau trong 570 ms. Bấm K để hất và tranh quyền chém hoặc A để rút. Muốn nối đòn thường, bấm J từ khoảng 60% nhịp vung, tối đa ba nhịp. Né lùi chỉ thành công nếu ra ngoài tầm.

| Nhóm | Kiếm | Chiêu | Tỉ lệ | Hồi | Cách dùng |
|---|---|---|---:|---:|---|
| Đồng D | Sơ Thiết | Trực Trảm | 39,9% | 3,2 s | Chém nhanh ở rất gần |
| Đồng C | Trúc Ảnh | Hồi Trúc | 26% | 4 s | Thu thế bằng một bước lùi |
| Bạc B | Nguyệt Ảnh | Phi Yến | 16% | 4,8 s | Lướt để thu hẹp cự ly |
| Vàng S | Xích Liên | Liên Hoàn | 10% | 5,5 s | Buộc đỡ hai nhịp |
| Vàng S+ | Phượng Dực | Phượng Vũ | 5% | 5,8 s | Vung rộng, báo đòn sớm |
| Vàng SS | Tử Nguyệt | Khuyết Nguyệt | 2% | 6 s | Rút người rồi phản kích |
| Vàng SSS | Diệm La | Phá Trận | 1% | 6 s | Đẩy lùi và làm choáng người đỡ |
| UR+ | Long Ngâm | Bạch Long Xuất Hải | 0,1% | 7 s | Lướt tới và chém hai nhịp |

Bậc hiếm không cộng máu hoặc sát thương. Bản thử cho phép thử cả kiếm chưa có. Thế mạnh của Long Ngâm là lướt và ép hai nhịp đỡ. Thế yếu là hồi chiêu lâu. Nếu nhịp đầu đã trúng, hiệp kết thúc ngay. Thời gian báo đòn và cự ly trong bảng dữ liệu còn cần cân bằng bằng trận đấu thực tế.

## Vòng sưu tầm

Khởi đầu bằng Sơ Thiết và 50 Linh Quả. Thắng hai hiệp trước để thắng cả trận. Thắng máy nhận 10, 15 hoặc 20 Linh Quả ở ba mức độ khó. Thử kiếm và đấu cùng máy không cấp Linh Quả. Túi Linh Quả cho nhận 10 Linh Quả mỗi ngày theo múi giờ Việt Nam. Một bản trùng cho một mảnh, mười mảnh đổi năm Linh Quả. Mỗi lượt quay được xử lý theo thứ tự, kể cả khi quay mười. Sau 499 lần liên tục chưa trúng UR+, lần tiếp theo bảo đảm nhận Long Ngâm. Bất kỳ lần trúng UR+ nào cũng đặt bộ đếm về 0. Giữ 100 kết quả gần nhất.

Toàn bộ kết quả và trang bị lưu bằng localStorage với khóa nt.swords.02. Đổi trình duyệt, di chuyển tệp hoặc xóa dữ liệu có thể mất tiến độ. Chỉ dùng Linh Quả thử. Mọi kết quả do máy khách tính nên chưa dùng được cho tài khoản thật.

## Hiển thị và mô phỏng

Bước thời gian cố định 1/120 giây. Tính di chuyển của cả hai trước khi xét chạm. Tì kiếm dành quyền hất cho bên phòng thủ. Bấm chém ngay trong lúc hất để đệm đòn phản. Nếu đã nhập đòn kế trước khi bị đỡ, chuỗi tiếp tục cho đến nhịp cuối.

WebGL 2 dùng mô hình gắn xương. Máy không có WebGL dùng 93 khung hình kết xuất sẵn từ cùng mô hình trong ronin.webp, đổi màu khi chạy và giữ nguyên luật giao đấu. Trúc Lâm và Nguyệt Hồ sử dụng bamboo.png và lake.png. Tranh hai sân mới được tạo riêng cho game bằng công cụ tạo ảnh.

## Mã nguồn và tài nguyên

- app.js chứa danh mục, tỉ lệ, bộ đếm, giao diện, mô phỏng và hiệu ứng. index là mẫu HTML, style.css chứa bố cục.
- dist/samurai.webp là logo Nhất Trảm do chủ dự án cung cấp.
- dist/n.glb là Ninja của Neko Legends, bản gốc ninja-7.glb từ https://github.com/neko-legends/neko-animator, MIT. Hai bên dùng bản sao cùng bộ xương. Ẩn kiếm mặc định và gắn tranh kiếm theo tay. Dáng, cự ly và thời gian dùng để mô phỏng va chạm. Chưa kiểm tra giao cắt chính xác giữa hai lưỡi kiếm 3D.
- dist/ryu.webp, dusk.webp, dragon.png và dojo.png là tranh tạo cho bản thử bằng công cụ sinh ảnh. Âm thanh va chạm tổng hợp bằng Web Audio. Three.js dùng MIT, Lora và Inter dùng OFL. Xem notices và dist/licenses.txt.
- Khi chỉnh sửa, giữ các tài nguyên trong dist. Cài Node.js, Python 3 rồi chạy `npm install` và `python build.py` từ thư mục có package.json. Script tạo lại dist/app.js, dist/index.html, dist/style.css, dist/licenses.txt và bản HTML độc lập. Tên file đầu ra tùy chọn là đối số đầu tiên.
- Nếu mở rộng online, tách xử lý trận, bộ đếm bảo hiểm và kho đồ sang máy chủ. Bản này chưa có phòng chơi, 1v1v1, 2v2 hay đồng bộ mạng.

Chạy `node check.cjs` để kiểm tra phân bố 1.000 giá trị, lượt bảo hiểm giữa chuỗi, nhiều UR+ cùng lần quay thông số tám kỹ năng, đối xứng va chạm, né, đỡ, hất, tiến trình và Linh Quả.

## Trưng bày katana

Tám ảnh k0.webp đến k7.webp được kết xuất bằng Blender từ mẫu katana và bộ vật liệu 2K do chủ dự án cung cấp. Mỗi tấm có kiếm và vỏ. Khi vào trận game chỉ lấy phần kiếm. Dữ liệu cũ giữ nguyên theo vị trí trong kho.

Trong Cầu kiếm hoặc Kiếm các, chọn Diệm La hay Long Ngâm rồi mở bệ xoay. Kéo ngang, vuốt hoặc bấm ← → để đổi góc. Bấm Mặt trước để đặt lại góc. Soi kiếm mở các vùng ảnh phóng to. turntable.js nạp dai6.glb hay dai7.glb khi cần, dùng spin6.webp hoặc spin7.webp gồm 48 góc khi thiếu WebGL 2. Đóng bệ sẽ dừng kết xuất và giải phóng mô hình.

## Giao đấu · Yến

Mở giao-dau.html từ mục Giao đấu trên trang chính. Hai nhân vật dùng chung một mẫu, có hai clip đồng bộ 14 giây. Có thể chọn từng đoạn để xem lặp lại, bấm tên đấu sĩ để thay áo, bấm phím cách để tạm dừng và phím 0–8 để chọn pha. Các phím mũi tên trái phải di chuyển từng 1/48 giây khi thanh tua không được chọn.

- Từ V37, Giao đấu và trận trực tiếp cùng dùng dist/yen-v33.glb. dist/yen.glb là mẫu lưu để đối chiếu. Vermilion ở z = −1,02 m và Jade ở z = +1,02 m với góc quay Y bằng π. paths.json lưu các điểm dọc kiếm và đầu theo không gian cục bộ, 48 mẫu mỗi giây.
- duel.js điều khiển cảnh, âm thanh va chạm tổng hợp từ foley.js, màu vải từ wardrobe.json. Khi WebGL 2 không có sẵn, trình duyệt dùng 336 khung mỗi bên, xuất từ cùng mẫu và clip ở 24 fps. frames.json đi cùng 14 atlas y00.webp đến y06.webp và y10.webp đến y16.webp. Bản này dùng góc ngang cố định và thu phóng.
- Các mốc va chạm phục vụ trình diễn. Trận đấu máy, hai người cùng máy, tiến độ và các luật giao tranh cũ vẫn độc lập. Khi đổi động tác cần xuất lại cả atlas, các mốc đường kiếm và GLB.
- Khi dựng lại, giữ nguyên các tệp tài nguyên đã lưu trong dist. Lệnh npm run build cũng đóng gói dist/duel.js. Bản HTML ngoại tuyến của game gốc cần thư mục dist để mở thêm Giao đấu.

Bản 4 bổ sung đỡ ngang trên đầu, áp sát khi tì kiếm, xoay đá văng lưỡi, tụ lực chém ngang và lộn ngược né đòn. Các liên kết #xoay-da, #tu-luc, #lon-ne chọn riêng một đoạn. Chọn Toàn trận để xem hết. Hai vai dùng chung hình học. Chuyển động lộn ngược và xoay trên chân trụ được ghi trong clip Vermilion.

## Đấu máy với Yến

Vào trận → Đấu máy dùng trang dau-may.html. Chế độ hai người và vượt ải vẫn dùng hệ thống cũ.

- dist/combat.mjs xử lý luật giao tranh, bot và giới hạn di chuyển, đơn vị mét và giây. Một đòn kiếm không bị đỡ kết thúc trận. Xoay đá và hất kiếm chỉ tạo cơ hội phản công.
- dist/actors.mjs dùng yen-v33.glb trên WebGL 2 và bộ dựng CPU. Nếu cả hai không chạy được, game có bộ khung hình Yến dựng sẵn. rig-entry.js là nguồn tạo dist/rig.mjs.
- dist/pvc.mjs xử lý thiết bị nhập và hình ảnh trận đấu. Lớp nền riêng #vista trong dist/dau-may.html dùng ba cảnh có sẵn. Có thể thay lớp này mà không đổi mô hình và luật giao tranh. Hàm paint tính camera, ground vẽ bóng, rig hiển thị hai võ sĩ, fx vẽ dấu kiếm.
- Chạy node pvc-check.mjs và node rig-check.mjs để kiểm tra luật và chuyển động. node balance.mjs mô phỏng bốn cách chơi ở ba độ khó.


### Năm đấu trường (bản map)

- Ấn Đường — võ đường sơn mài tím vàng, sàn gỗ bóng, huy hiệu sóng và hạc.
- Hồng Phong — võ đường tatami, shoji, hoàng hôn và rừng phong đỏ.
- Anh Hoa Hồ — cổng torii, cổ thụ anh đào và sân đá dưới nước nông.
- Xích Môn — cổng chuông, cây cổ thụ, thủy đăng và nền đá ướt.
- Tịch Anh Các — hiên gỗ, đèn lồng và thung lũng hoàng hôn.

Các tranh nền 2.5D nguyên bản được dựng theo mood ảnh tham chiếu do chủ dự án cung cấp, không phải bản sao ảnh tham chiếu hoặc map 3D tự do. Ảnh WebP riêng từng đấu trường; lớp hiệu ứng ánh sáng, bụi, lá/hoa và vệt nước chạy thời gian thực. Chiến đấu nằm trong giới hạn hiện hữu của engine; không thay đổi tỷ lệ cầu kiếm, thưởng, logic đối thủ hoặc sát thương. `node arena-check.cjs` kiểm tra lựa chọn, lưu map, ánh xạ 5 ải và hiệu ứng ở các tỷ lệ màn hình.

### Bộ pháp Yến

dist/steps.mjs đo quãng đường sau va chạm để xác định nhịp chân. dist/stance.mjs nội suy chuyển động từ dist/footwork.mjs. dist/actors.mjs giữ chân trụ trong hệ tọa độ thế giới và dùng dist/step-atlas.mjs trên máy thiếu WebGL 2. Chạy node movement-check.mjs để kiểm tra cao độ cổ chân và độ trượt.

Các tệp cần thiết cho web đã có trong dist. Nếu muốn biên tập lại tư thế, dùng bộ dựng nhân vật gốc trong Yen-Giao-Dau-V4.zip. Chạy prepare.py tại thư mục chứa motion.py của bộ dựng và đặt PYTHONPATH tới đó. Từ thư mục mã nguồn site chạy python make-steps.py dist/footwork.mjs. Để tạo lại các khung hình dự phòng, đặt biến TEX tới tex.rgb của bộ dựng, chạy node bake-steps.mjs với từng chỉ số từ 0 tới 7 rồi chạy node pack-steps.mjs. Các bước kết xuất cần ImageMagick và FFmpeg.

## Đấu máy và thử kiếm

Mở `dau-may.html?thu=7` để thử Long Ngâm. Đổi kiếm bằng ← và →. Trận tập không cấp Linh Quả và không ghi đè kiếm đang trang bị. Trong Đấu máy, nhấp nhanh ba lần để nối ba nhát. Nhấp trong lúc ngả né, lộn né, hất kiếm hoặc xoay đá để phản trảm. Mỗi đòn kiểm tra trúng đích độc lập.

`dist/sword-fx.mjs` vẽ chiêu theo sự kiện va chạm. `dist/soul.webp` chứa bốn vùng hình có kênh alpha, mỗi vùng 768 × 512. Chạy `node vfx-check.mjs`, `node atlas-check.mjs` và `node pvc-check.mjs` để kiểm tra các chuỗi chiêu, khung đầu khi tải và luật đấu.

### Kiếm quý – nâng cấp mỹ thuật
- S+ Phượng Dực, SS Tử Nguyệt, SSS Diệm La và UR+ Long Ngâm có bốn nền minh họa gốc riêng (tham khảo ý tưởng từ bộ hình chủ dự án gửi, không ghép chữ/logo game khác), khung cấp bậc, hào quang, vệt lưỡi kiếm và hiệu ứng tuyệt kỹ khác nhau.
- Cầu kiếm → Xem trước mở nghi thức 3,3 / 4,2 / 5,2 / 6,8 giây. Bỏ qua hoặc tùy chọn giảm chuyển động vẫn hoạt động; không tiêu Linh Quả trong chế độ xem trước, không đổi tỷ lệ, bảo đảm hay phần thưởng.
- Hiệu ứng tuyệt kỹ PvC và đấu cùng máy/vượt ải dùng lại atlas gốc `soul.webp` và Canvas, không tham gia hit test; không đổi thời điểm/sát thương. Dung lượng bốn nền WebP ~827 KiB.

## Giao tranh trên lôi đài

Trong Đấu máy, WASD chạy theo hướng màn hình, Q kèm hướng lộn né, Space lao chém. Giữ chuột phải đỡ, gạt chuột để hất. Sau khi hai bên bật ra có thể áp sát lần nữa. Giữ Shift để chạy, C để khóa hoặc thả mục tiêu, kéo chuột giữa để xoay và lăn chuột để đổi khoảng cách. Giữ R và rê chuột hoặc nhấn A/D để nhắm, thả R để phóng chiêu. Khi đã phóng, kiếm khí đi theo hướng cố định và có tầm bay riêng cho từng kiếm.

Cả năm sân dùng Match.open trong dist/combat.mjs, bán kính lần lượt là 15, 17, 20, 18 và 16 m. Đấu máy, Vượt ải, Hai người và Thử kiếm dùng chung mô phỏng. Hệ tọa độ mặt sân XZ ánh xạ sang Three.js theo thứ tự Z, độ cao, X. Xem dist/view.mjs cho camera, dist/rush.mjs cho đòn lao và đẩy bật, dist/range.mjs cho vùng ngắm, field.js cho cảnh WebGL, dist/horizon.mjs và dist/skin-cpu.mjs cho chế độ dự phòng khi thiếu WebGL. Dựng lại dist/rig.mjs bằng esbuild rig-entry.js --bundle --format=esm --minify --outfile=dist/rig.mjs.

Chạy node open-check.mjs để kiểm tra biên, hai camera và tám kiếm. Chạy node field-check.mjs để kiểm tra mô hình 5 sân. Chạy node rush-check.mjs để kiểm tra lao chém và va kiếm.

## Góc nhìn và thời tiết

B hoặc nút máy quay đổi giữa ba góc. Chế độ hai người dùng chung camera và lưu tùy chọn riêng. Phím C điều khiển khóa mục tiêu. dist/season.mjs chiếu lá phong, tuyết, bụi sáng và cánh hoa theo tọa độ sân cho cả WebGL và chế độ dự phòng. Tùy chọn giảm chuyển động của hệ điều hành tắt hiệu ứng rơi. Các tệp dist/print-*.png là ảnh gốc do chủ dự án gửi, chỉ dùng cho màn chọn sân và Vượt ải.

### Giao diện asset và Linh Quả
- Tiền tệ hiển thị Linh Quả, giữ nguyên số dư/tỷ lệ/mốc bảo đảm và dữ liệu cũ.
- Bộ Linh Quả, khung select tím-vàng và 5 icon được tách nền theo ảnh do chủ dự án cung cấp; nền Cầu Kiếm/Kiếm Các sử dụng crop từ ảnh tham chiếu cùng workspace. Không cấp thêm quyền truy cập tài nguyên.
- UR+ có pháp ấn raster xanh ngọc-vàng độc lập quay sau kiếm, thay vòng SVG cũ; không đổi mô hình sword, skill/hit box hay bản đồ 3D.

### Rà soát giao diện (31/12)
- Logo do chủ dự án gửi (ảnh 3) giữ nguyên 1536×1024 RGBA; WebP lossless so khớp từng pixel.
- Khung select dùng border-image ba phần từ asset hiện có, giữ tỷ lệ phần đầu/cuối; giới hạn chiều cao nằm trong đúng một hàng. Đo Chrome iframe 1360×647 và 390×844, sai lệch tâm cụm icon/chữ dưới 0,01 px. Không dùng khung phóng theo chiều rộng hàng.
- Sáu wallpaper xuất 1920×1080; S+/SS/SSS là bản phục hồi AI hỗ trợ từ ảnh gốc thấp, bảo toàn bố cục/chủ thể nhưng không phải ảnh 1080p gốc. UR+/Kiếm Các từ ảnh gốc 1199×675 và 1200×675 nội suy, giữ nét. Nền thường không còn phóng crop 420px. Có thể thay bằng ảnh gốc Full HD khi chủ dự án gửi.
