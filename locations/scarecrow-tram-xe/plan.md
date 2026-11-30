# Mặt bằng: Ghost Scarecrow · trạm xe buýt Route 47 bên đường hạt, Oregon – 11:41 PM, khô, sương mỏng

> File này được **sinh tự động** từ `plan.json` bởi `scripts/plan_tool.py`. Muốn sửa thì sửa `plan.json` rồi chạy lại công cụ.

![Mặt bằng](plan.png)

## Kết quả kiểm tra

✅ Không có va chạm: không đường đi nào xuyên tường hay đồ đạc, cửa mở không va đồ, máy quay không nằm trong vật thể.

## Kích thước & hệ toạ độ

- Kích thước phòng: **60,00 m (rộng, Tây→Đông) × 40,00 m (sâu, Nam→Bắc) × 8,00 m (cao)**
- Gốc toạ độ: Góc Tây-Nam vùng sơ đồ, mặt đất = 0. x hướng Đông (chiều xe buýt chạy đi), y hướng Bắc (về phía cánh đồng). Toạ độ cảnh (Stop.tsx): wx = x, wz = -y, wy = cao.
- Hướng máy quay (yaw): Yaw: 0° = nhìn Bắc (sang cánh đồng, bù nhìn), 90° = nhìn Đông (theo xe buýt), 180° = nhìn Nam (vào nhà chờ / rừng).

## Tường

| ID | Tường | Từ → Đến (m) | Dày | Vật liệu | Ghi chú |
|---|---|---|---|---|---|
| kinh-sau | Vách kính sau nhà chờ (khung nhôm, kính cường lực đục mờ bụi) | (28,50; 15,50) → (32,50; 15,50) | 0,06 m | kính + khung nhôm | Nhìn qua vách này từ sau nhà chờ (G20) thấy bù nhìn băng qua đường. |
| kinh-tay | Vách kính hông Tây | (28,50; 15,50) → (28,50; 16,90) | 0,06 m | kính + khung nhôm |  |
| kinh-dong | Vách kính hông Đông | (32,50; 15,50) → (32,50; 16,90) | 0,06 m | kính + khung nhôm | Bảng giờ dán phía ngoài cột trạm, không phải trên vách. |

## Cửa ra vào

| ID | Tường | Vị trí (tâm) | Rộng × cao | Bản lề | **Hướng mở** | Ghi chú |
|---|---|---|---|---|---|---|

## Cửa sổ

| ID | Tường | Vị trí (tâm) | Rộng × cao | Bậu cửa | Cách mở | Nhìn ra |
|---|---|---|---|---|---|---|

## Cầu thang

- Không có. Đất bằng, lề sỏi cao hơn mặt đường 5 cm.

## Đồ nội thất (từng món)

| ID | Loại | x từ–đến (m) | y từ–đến (m) | Cao | Ghi chú |
|---|---|---|---|---|---|
| ghe | Ghế gỗ dài trong nhà chờ | 29,00–32,00 | 15,60–16,02 | 0,46 m | chỗ ngồi (30,30; 15,85) |
| cot-den | Cột đèn đường natri (ánh cam), cao 6,5 m, cần vươn ra đường | 33,10–33,30 | 17,80–18,00 | 6,50 m | Bóng đèn ở (33.1, 19.3, 6.3) – trên lề đường. Thiêu thân bay quanh. Bị bù nhìn ăn ở G22. |
| cot-tram | Cột biển trạm BENTON COUNTY TRANSIT · Route 47 + bảng giờ | 27,50–27,60 | 18,10–18,20 | 2,60 m | Bảng giờ ở mặt Bắc cột, cao 1,35–1,7 m. |

## Nhân vật & vị trí

| Nhân vật | Figur | Vị trí (x; y) | Chỗ | Bán kính thân | Ghi chú |
|---|---|---|---|---|---|
| ICH | pov | (12,00; 19,20) | đứng | 0,25 m | TÔI, 16 tuổi, áo khoác gió, ba lô. Mắt đứng 1,65 m. Điện thoại ở túi phải. |
| BU-NHIN | scarecrow | (33,00; 78,00) | đứng | 0,40 m | Bù nhìn cao 3 m (scarecrow.glb). P1–P2 bìa rừng (33,78), P3 giữa đồng (31,55), P4 sát mương (34,6;27,3), P5 qua đường tới cột đèn. |

## Đường di chuyển

Mỗi đường được kiểm tra theo từng cm, tính cả bán kính thân người: không được chạm tường (trừ khi đi qua cửa) và không được chạm đồ đạc.

| ID | Ai | Câu thoại | Thời gian | Các điểm (x; y) | Dài | Kiểm tra | Mô tả |
|---|---|---|---|---|---|---|---|
| chay | ICH | G01 | 0,0–3,0 s | (12,00; 19,20) → (20,00; 19,15) → (25,50; 19,05) → (27,00; 18,95) | 15,00 m | ✅ | Chạy trên lề sỏi theo xe buýt, chậm dần, dừng cách cột trạm 0,9 m. |
| toi-bang-gio | ICH | G03 | 6,5–7,3 s | (27,00; 18,95) → (27,45; 18,50) | 0,64 m | ✅ | Một bước tới cột trạm, đứng cách bảng giờ 0,35 m (tầm với của tay). |
| vao-nha-cho | ICH | G06 (Phần 2) | P2 21,4–24,0 s | (27,45; 18,50) → (28,20; 18,35) → (29,50; 17,30) → (30,30; 16,60) | 3,50 m | ✅ | Cất điện thoại, vòng ngoài vách kính Tây (x 28,43), vào trước ghế, quay lại ngồi nhìn Bắc. Ngồi xuống: từ (30.3,16.6) hạ người lên ghế (30.3,16.05), không tính là đường đi. |
| lui-ra-sau | ICH | G19 (Phần 5) | P5 13,2–19,0 s | (30,30; 16,36) → (29,40; 17,10) → (28,40; 17,20) → (27,85; 16,50) → (27,80; 15,75) → (27,45; 15,20) | 4,46 m | ✅ | Lùi 5 bước, mắt vẫn nhìn con bù nhìn; vòng ngoài vách kính Tây (x 28,43), rồi nằm sấp tại (27,35; 15,05), nhìn qua vách kính hông. |
| bu-nhin-qua-duong | BU-NHIN | G19–G20 (Phần 5) | P5 16,2–26,6 s | (34,60; 27,30) → (34,50; 26,40) → (33,70; 19,90) | 7,45 m | ✅ | Bước xuống mặt đường ở bước 3, rồi băng qua đường về phía cột đèn, tay kéo lê. |

## Vị trí máy quay theo từng góc quay

Toàn bộ là góc nhìn thứ nhất (POV) với ống kính fisheye 0.5x (góc ngang 120°).

| Góc | Câu | Thời gian | Vị trí (x; y; z) | Yaw | Pitch | FOV | Nhân vật trong khung | Thấy gì | Tay làm gì |
|---|---|---|---|---|---|---|---|---|---|
| A1 | G01 | 0,0–3,0 s | (12,00; 19,20; 1,65) | +90° → +90° | -2° | 115° | – | Lề sỏi, đuôi xe buýt + đèn hậu đỏ phía trước 40 m, khuất sau khúc cua phải vào rừng (x≈58). Bên trái: đường, cánh đồng tối. | Tay phải vươn ra vẫy 0,6–1,8 s, rồi buông. |
| A2 | G02 | 3,0–6,5 s | (27,00; 18,95; 1,65) | +90° → -30° | +0° | 115° | BU-NHIN (+6°) | Quay trái 120°: đường trống, cánh đồng, bìa rừng xa có bù nhìn nhỏ, 3 cối xay gió đèn đỏ trên đồi Đông Bắc, nhà chờ + cột đèn sau lưng phải. | Không tay (chỉ nhìn quanh). |
| A3 | G03 | 6,5–10,5 s | (27,45; 18,50; 1,65) | -150° → +30° | -8° | 115° | BU-NHIN (+5°) | Bảng giờ trên cột trạm (5:12 AM), rồi lia sang biển ELLERBY 7 bên kia đường. | Tay phải dò bảng giờ 7,2–9,0 s. |
| A4 | G04 | 10,5–14,0 s | (27,45; 18,50; 1,65) | +30° → +5° | +0° | 115° | BU-NHIN (+5°) | Cánh đồng + bù nhìn ở bìa rừng giữa khung (đáp án thẻ kết). | Tay trái rút điện thoại, bấm Dad, áp tai trái. |
| B1 | G05 | P2 0–21 s | (27,45; 18,50; 1,65) | +5° → +25° | -24° | 115° | BU-NHIN (+5°) | Lề sỏi khi nghe bố; liếc cánh đồng (bù nhìn bìa rừng). | Tay phải cầm điện thoại ở tai, hạ xuống xem 'Call ended', cất túi. |
| B2 | G06–G07 | P2 24–32,6 s | (30,30; 16,05; 1,20) | +37° → +3° | +37° | 115° | BU-NHIN (+2°) | Ngồi ghế: ngẩng lên đèn natri + thiêu thân, rồi nhìn thẳng sang bù nhìn bìa rừng (đầu nghiêng về phía đèn). | Không tay trong khung. |

## Vật thể bên ngoài

| ID | Loại | x từ–đến (m) | y từ–đến (m) | Cao | Ghi chú |
|---|---|---|---|---|---|
| duong | Đường hạt 2 làn nhựa, không vạch giữa, lề sỏi | 0,00–60,00 | 20,00–26,50 | 0,00 m |  |
| le-nam | Lề sỏi phía Nam (TÔI chạy trên đây) | 0,00–60,00 | 18,50–20,00 | 0,05 m |  |
| muong | Mương cạn + bờ cỏ phía Bắc (bù nhìn đứng ở đây G12) | 0,00–60,00 | 26,50–28,00 | 0,00 m |  |
| canh-dong | Cánh đồng cỏ khô đã gặt, rộng ~90 m tới bìa rừng | 0,00–60,00 | 28,00–40,00 | 0,40 m |  |
| doc-co | Dốc cỏ + tầm ma sau nhà chờ (chỗ nấp G20) | 24,00–38,00 | 10,50–15,50 | 0,90 m |  |
| rung-nam | Rừng thông Douglas phía Nam | 0,00–60,00 | 0,00–10,00 | 30,00 m |  |
| bien-ellerby | Biển vàng ELLERBY 7 (mũi tên chỉ Đông) | 35,80–36,40 | 26,80–26,90 | 2,20 m |  |

## Bên ngoài

- **canh-dong:** Bù nhìn đứng ở bìa rừng Bắc (35, 98), cách nhà chờ ~80 m (rừng bắt đầu y 108); cối xay gió gỗ trên gò (64, 104); tua-bin đèn đỏ trên đồi xa (110–190, 190–215)
- **thoi-tiet:** Khô, lạnh 41 °F, sương mỏng sát đất, trăng mờ
- **nguoi:** Không ai khác. Xe buýt rời đi Đông.
