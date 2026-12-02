# Mặt bằng: The Column · ô tầng 48 (6,8 × 6,8 × 3,0 m, cột tù thẳng đứng)

> File này được **sinh tự động** từ `plan.json` bởi `scripts/plan_tool.py`. Muốn sửa thì sửa `plan.json` rồi chạy lại công cụ.

![Mặt bằng](plan.png)

## Kết quả kiểm tra

✅ Không có va chạm: không đường đi nào xuyên tường hay đồ đạc, cửa mở không va đồ, máy quay không nằm trong vật thể.

## Kích thước & hệ toạ độ

- Kích thước phòng: **6,80 m (rộng, Tây→Đông) × 6,80 m (sâu, Nam→Bắc) × 3,00 m (cao)**
- Gốc toạ độ: Góc Tây-Nam trong ô (sàn = 0). Toạ độ cảnh (x Đông, z Nam) → plan: X = x + 3,4 ; Y = 3,4 − z. Máy quay yaw 0 nhìn Bắc (−z).
- Hướng máy quay (yaw): 0° = Bắc (tường có đồng hồ đếm ngược), +90° = Tây (trong cảnh: yaw dương quay trái), ±180° = Nam (giường xi măng của ABEL)

## Tường

| ID | Tường | Từ → Đến (m) | Dày | Vật liệu | Ghi chú |
|---|---|---|---|---|---|
| nord | Tường Bắc | (0,00; 6,80) → (6,80; 6,80) | 0,35 m | khối bê tông xám-xanh, hai tầng màu (trên #686E73, dưới #46524D cao 1,1 m) | Bảng đồng hồ đếm ngược treo ở x −1,6 / cao 2,2 m (từ 20,5 s). |
| sued | Tường Nam | (0,00; 0,00) → (6,80; 0,00) | 0,35 m | khối bê tông xám-xanh, hai tầng màu (trên #686E73, dưới #46524D cao 1,1 m) | Giường xi măng của ABEL áp tường này (x −1,9…−0,1). |
| ost | Tường Đông | (6,80; 0,00) → (6,80; 6,80) | 0,35 m | khối bê tông xám-xanh, hai tầng màu (trên #686E73, dưới #46524D cao 1,1 m) | Đèn báo đỏ nhấp nháy trên tường (từ 20,3 s). |
| west | Tường Tây | (0,00; 0,00) → (0,00; 6,80) | 0,35 m | khối bê tông xám-xanh, hai tầng màu (trên #686E73, dưới #46524D cao 1,1 m) | Trơn, đèn lồng nhỏ ở góc. |

## Cửa ra vào

| ID | Tường | Vị trí (tâm) | Rộng × cao | Bản lề | **Hướng mở** | Ghi chú |
|---|---|---|---|---|---|---|

## Cửa sổ

| ID | Tường | Vị trí (tâm) | Rộng × cao | Bậu cửa | Cách mở | Nhìn ra |
|---|---|---|---|---|---|---|

## Cầu thang

- Không có. Không cửa, không cầu thang: lối duy nhất là lỗ vuông ±1,15 m giữa sàn/trần, thông các ô trên (tầng 49…56, nhìn thấy các khung sáng chồng lên) và các ô dưới (47…40, thấy bàn tay tù nhân bám mép lỗ 2 tầng dưới). Thức ăn thả xuống qua lỗ trên bệ — đồng hồ 90 s.

## Đồ nội thất (từng món)

| ID | Loại | x từ–đến (m) | y từ–đến (m) | Cao | Ghi chú |
|---|---|---|---|---|---|
| giuong | Giường xi măng của ABEL | 1,50–3,30 | 0,00–0,40 | 0,44 m | chỗ ngồi (2,40; 0,25) |
| loch-sàn | Lỗ sàn (không bước vào) | 2,25–4,55 | 2,25–4,55 | 0,01 m | Nửa cạnh 1,15 m; không ai được bước lên. |

## Nhân vật & vị trí

| Nhân vật | Figur | Vị trí (x; y) | Chỗ | Bán kính thân | Ghi chú |
|---|---|---|---|---|---|
| ICH | pov | (3,90; 1,35) | đứng | 0,25 m | TÔI ngồi bệt gần mép lỗ ở (x 0,5 / z 2,05) → plan (3,9 ; 1,35); tầm mắt 0,95 m. Có lúc bò sát mép lỗ nằm sấp để nhìn xuống. |
| ABEL | toon | (2,40; 0,25) | giuong | 0,25 m | ABEL đứng dậy, đi tới chỗ TÔI, nắm cổ tay, đẩy ra, ra hiệu 3 ngón. |

## Đường di chuyển

Mỗi đường được kiểm tra theo từng cm, tính cả bán kính thân người: không được chạm tường (trừ khi đi qua cửa) và không được chạm đồ đạc.

| ID | Ai | Câu thoại | Thời gian | Các điểm (x; y) | Dài | Kiểm tra | Mô tả |
|---|---|---|---|---|---|---|---|
| abel-den-toi | ABEL | 04 | 5,8–8,6 s | (2,40; 0,25) → (2,50; 1,00) → (3,70; 1,40) → (4,40; 1,65) | 2,76 m | ✅ | đứng dậy khỏi giường, vòng qua cạnh lỗ (không bước lên lỗ), tới sát bên phải TÔI. |
| abel-ra-mep | ABEL | 07 | 21,4–22,4 s | (4,40; 1,65) → (4,30; 1,95) | 0,32 m | ✅ | bước tới mép lỗ nhìn xuống, bệ thức ăn sắp tới (đứng ngoài lỗ ≥ 0,25 m). |

## Vị trí máy quay theo từng góc quay

Toàn bộ là góc nhìn thứ nhất (POV) với ống kính fisheye 0.5x (góc ngang 120°).

| Góc | Câu | Thời gian | Vị trí (x; y; z) | Yaw | Pitch | FOV | Nhân vật trong khung | Thấy gì | Tay làm gì |
|---|---|---|---|---|---|---|---|---|---|
| P2-A | 01–02 | 0,0–3,0 s | (3,90; 1,35; 0,95) | +18° → +10° | +48° | 115° | – | Ngửa nhìn lỗ trần: chiếc đĩa rơi từ tầng trên xuống qua lỗ, tiếng quát 'That's my plate!'. | Hai tay hạ ngoài khung; tay phải có đèn pin buông xuống. |
| P2-B | 03 | 5,4–9,0 s | (3,90; 1,35; 0,95) | +10° → +5° | -52° | 115° | – | Bò sát mép lỗ, nhìn xuống 2 tầng: bàn tay tù nhân bám mép lỗ dưới, đèn pin rọi. | Tay phải giơ đèn pin rọi xuống; tay trái chống mép lỗ. |
| P2-C | 04–05 | 9,0–14,5 s | (3,90; 1,35; 0,95) | -20° → -60° | +0° | 115° | – | ABEL tới gần, nắm cổ tay, TÔI đẩy ông ra. | Cổ tay phải bị nắm; hai tay đẩy ngực ABEL. |
| P2-D | 06–07 | 14,5–24,8 s | (3,90; 1,35; 0,95) | -10° → +150° | +40° | 115° | – | ABEL giơ 3 ngón; tường rung, xích tuột xuống, đèn đỏ nháy, đồng hồ 90 giây. | Tay ra ngoài khung. |

## Bên ngoài

- **thời gian:** không có ngày/đêm
- **ánh sáng:** đèn tuýp trên trần + 4 đèn lồng nhỏ ở góc; đèn đỏ nháy trên tường Đông từ 20,3 s
