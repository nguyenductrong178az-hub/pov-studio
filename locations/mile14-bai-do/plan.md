# Mặt bằng: Đồn sheriff hạt Lane · bãi đỗ sau đồn – 2:16 AM, mưa (Mile 14 tập 1, C08b)

> File này được **sinh tự động** từ `plan.json` bởi `scripts/plan_tool.py`. Muốn sửa thì sửa `plan.json` rồi chạy lại công cụ.

![Mặt bằng](plan.png)

## Kết quả kiểm tra

✅ Không có va chạm: không đường đi nào xuyên tường hay đồ đạc, cửa mở không va đồ, máy quay không nằm trong vật thể.

## Kích thước & hệ toạ độ

- Kích thước phòng: **9,30 m (rộng, Tây→Đông) × 13,00 m (sâu, Nam→Bắc) × 5,00 m (cao)**
- Gốc toạ độ: Góc Nam của tường ngoài đồn, mặt nhựa bãi đỗ = 0. x = khoảng cách ra xa tường đồn (hướng Tây), y về phía Bắc (mũi xe). Đổi sang toạ độ cảnh (Lot.tsx, = toạ độ phòng Office.tsx): wx = -1.28 - x, wz = y - 4, wy = cao - 0.3 (sàn đồn cao hơn bãi 0,3 m).
- Hướng máy quay (yaw): Yaw trong Lot.tsx: 90° = nhìn ra bãi (Tây, -wx), 180° = nhìn theo mũi xe (Bắc, +wz).

## Tường

| ID | Tường | Từ → Đến (m) | Dày | Vật liệu | Ghi chú |
|---|---|---|---|---|---|
| west | Tường ngoài đồn (block bê tông sơn xám, vệt nước mưa) | (0,00; 0,00) → (0,00; 13,00) | 0,08 m | block bê tông | Phía sau tường là phòng điều phối (Office.tsx). Cửa sổ phòng điều phối sáng đèn ở y 2,7–3,8. |
| nord | Hàng rào lưới phía Bắc (rừng thông phía sau) | (0,00; 13,00) → (9,30; 13,00) | 0,05 m | lưới thép | Thấy qua kính chắn gió lúc cuối (10,4–11,5 s) |
| ost | Hàng rào lưới phía Tây (rừng thông) | (9,30; 0,00) → (9,30; 13,00) | 0,05 m | lưới thép | Thấy sau xe lúc đi ra (2,4–4,8 s) |
| sued | Phía Nam: bãi đỗ nối ra đường | (0,00; 0,00) → (9,30; 0,00) | 0,05 m | không có tường – mép sơ đồ | Cột đèn natri ở (5,2; 0,8) |

## Cửa ra vào

| ID | Tường | Vị trí (tâm) | Rộng × cao | Bản lề | **Hướng mở** | Ghi chú |
|---|---|---|---|---|---|---|
| cua-sau | west | y = 5,00 m | 0,96 × 2,05 m | phía Nam | **RA NGOÀI bãi đỗ (vào vùng sơ đồ này), cánh quay về phía Nam** | Tay nắm (thanh đẩy) ở mép Bắc → lệch trái màn hình khi đứng trong phòng nhìn ra → tay trái đẩy. Hé 16° ở 1,1–1,42 s (vệt sáng natri cam + tiếng mưa), dừng, mở rộng 78° ở 1,9–2,5 s. Cánh quét trên thềm bê tông (thềm là mặt sàn, không cản). |

## Cửa sổ

| ID | Tường | Vị trí (tâm) | Rộng × cao | Bậu cửa | Cách mở | Nhìn ra |
|---|---|---|---|---|---|---|
| cua-so-dieu-phoi | west | y = 3,25 m | 1,10 × 1,10 m | 1,25 m | kính cố định có mưa | Từ ngoài: phòng điều phối sáng đèn bàn vàng (C01–C08). Từ trong: bãi đỗ, cột đèn natri. |

## Cầu thang

- {'id': 'them', 'name': 'Thềm bê tông trước cửa sau', 'x': 0, 'y': 4.15, 'w': 0.92, 'd': 1.75, 'top': 0.3, 'note': 'Cao bằng sàn đồn; mái che nhỏ + đèn tường có lồng phía trên cửa; lan can ống vàng mép Bắc'}
- {'id': 'bac', 'name': 'Một bậc xuống bãi', 'x': 0.92, 'y': 4.15, 'w': 0.3, 'd': 1.75, 'top': 0.15, 'note': 'Bước 3,4 s (bậc) → 3,74 s (mặt nhựa). Camera hạ 0,3 m.'}

## Đồ nội thất (từng món)

| ID | Loại | x từ–đến (m) | y từ–đến (m) | Cao | Ghi chú |
|---|---|---|---|---|---|
| xe-dau | Xe tuần tra – phần đầu (capô đen, đèn pha) | 2,62–4,42 | 6,10–7,13 | 1,00 m | Đèn pha bật lúc 10,1 s |
| xe-duoi | Xe tuần tra – băng ghế sau + cốp (đen) | 2,62–4,42 | 2,67–4,60 | 1,55 m | Giàn đèn ưu tiên trên trần (tắt) |
| xe-ghe-phu | Xe tuần tra – ghế phụ + bệ giữa | 3,52–4,42 | 4,60–6,10 | 1,55 m | MDT trên giá giữa |
| ghe-lai | Xe tuần tra (car.fbx sơn đen trắng) – ghế lái, cửa lái phía đồn | 2,62–3,52 | 4,60–6,10 | 0,55 m | chỗ ngồi (3,15; 5,12) |
| cot-den | Cột đèn natri cao 5 m | 5,17–5,32 | 0,75–0,90 | 5,00 m | Ánh cam; cùng vị trí thấy qua cửa sổ ở C01–C08 |

## Nhân vật & vị trí

| Nhân vật | Figur | Vị trí (x; y) | Chỗ | Bán kính thân | Ghi chú |
|---|---|---|---|---|---|
| ICH | pov | (3,15; 5,12) | ghe-lai | 0,25 m | TÔI, điều tra viên, đồng phục ô liu, chùm chìa khoá xe trong tay phải từ C08. Tầm mắt đứng 1,6 m trên sàn đồn (1,9 m trên bãi), ngồi lái 1,17 m. |

## Đường di chuyển

Mỗi đường được kiểm tra theo từng cm, tính cả bán kính thân người: không được chạm tường (trừ khi đi qua cửa) và không được chạm đồ đạc.

| ID | Ai | Câu thoại | Thời gian | Các điểm (x; y) | Dài | Kiểm tra | Mô tả |
|---|---|---|---|---|---|---|---|
| ra-xe | ICH | — | 1,9–6,4 s | (-0,39; 5,07) → (-0,28; 5,05) → (0,22; 5,02) → (0,70; 4,98) → (1,44; 4,90) → (1,87; 4,62) → (2,22; 4,45) → (2,42; 4,98) | 3,31 m | ✅ | Qua ngưỡng cửa (gạch → bê tông), xuống bậc, 4 bước trên nhựa ướt tới sau mép cửa xe, đứng NGOÀI vòng quét cánh cửa xe; kéo cửa, bước vào khe cửa. |
| vao-ghe | ICH | — | 6,35–7,55 s | (2,42; 4,98) → (2,58; 5,06) → (3,15; 5,12) | 0,75 m | ✅ | Cúi đầu dưới mép trần (mắt ≤ 1,35 m trên bãi khi qua mép thân xe), xoay người, ngồi xuống ghế lái. |

## Vị trí máy quay theo từng góc quay

Toàn bộ là góc nhìn thứ nhất (POV) với ống kính fisheye 0.5x (góc ngang 120°).

| Góc | Câu | Thời gian | Vị trí (x; y; z) | Yaw | Pitch | FOV | Nhân vật trong khung | Thấy gì | Tay làm gì |
|---|---|---|---|---|---|---|---|---|---|
| A1 | — | 0,0–2,35 s (trong phòng điều phối, toạ độ Office.tsx) | (0,05; 5,05; 1,90) | +118° → +90° | -10° | 115° | – | Nối từ khung cuối C08. Đi 2 bước tới cửa sau (dừng cách cửa 0,4 m), nhìn xuống thanh đẩy, tay trái đẩy → cửa hé: vệt sáng cam + mưa; dừng một nhịp, đẩy mở rộng: thềm, bãi, xe tuần tra đỗ ngang. | Tay trái lên thanh đẩy 0,55–2,25 s. Tay phải giữ chìa khoá thấp ngoài khung. |
| A2 | — | 2,35–4,8 s | (1,44; 4,90; 1,60) | +92° → +128° | -15° | 115° | – | Bước ra thềm, nhìn xuống bậc, xuống bãi; giơ điều khiển bấm mở khoá (3,66 s): xi-nhan nháy 2 lần, bíp bíp. Đi tới cửa lái, nhìn xuống tay nắm. | Tay phải giơ điều khiển 3,2–3,95 s rồi hạ. Tay trái ngoài khung. |
| A3 | — | 4,8–7,55 s | (2,22; 4,45; 1,58) | +128° → +180° | -25° | 115° | – | Tay trái kéo tay nắm, cửa mở: đèn trần vàng, táp-lô tối, ghế. Cúi vào, ngồi xuống. | Tay trái tay nắm ngoài 4,75–5,9 s. |
| A4 | — | 7,55–11,5 s | (3,15; 5,12; 1,17) | +171° → +230° | -10° | 115° | – | Quay trái, với tay nắm trong, kéo cửa đóng sập (8,6 s: rung). Nhìn xuống ổ khoá, vặn chìa: táp-lô sáng, củ đề, máy nổ, đèn pha bật rọi hàng rào + rừng thông, cần gạt quét. Nhìn qua kính chắn gió. | Tay trái tay nắm trong 7,95–8,6 s; tay phải cắm + vặn chìa 8,95–9,9 s; hai tay lên vô lăng 10,0–10,9 s. |

## Bên ngoài

- **rung-thong:** Rừng thông tối sau hàng rào lưới (Tây và Bắc)
- **thoi-tiet:** Mưa đều, không gió
- **nguoi:** Không có ai khác ngoài trời
