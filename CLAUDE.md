# Mein POV-Kanal

> Toàn bộ quy trình từng bước: **`QUY-TRINH.md`** (đọc trước khi bắt đầu dự án/video mới).

## Kommunikation
- Antworten an mich immer auf **Vietnamesisch** (tiếng Việt).

## Format
- Horizontal 16:9, 1920 × 1080, **30 fps**
- Ngôn ngữ nhân vật trong video: **tiếng Anh, giọng Mỹ** (từ 25.11.2026, thay cho tiếng Đức). Bối cảnh truyện đặt ở nước nói tiếng Anh (Mỹ): tên người, địa danh, đơn vị (°F, dặm), chữ trên màn hình đều theo kiểu Mỹ.
- Ghi chú, chú thích trong kịch bản, tài liệu dự án: viết **tiếng Việt**. Chỉ lời thoại, phụ đề và chữ trong hình là tiếng Anh.
- Ich-Perspektive mit 0.5x-Fisheye
- Länge: 1:45 bis 2:15
- Nie mit schwarzem Bild starten. Die Gefahr ist schon in Frame 0 sichtbar.
- Erster Knall vor Sekunde 5.
- Alle 2 bis 4 s eine Dialogzeile.
- Ende mit Dilemma: „Was würdest du tun?“ mit 2 Optionen.

## Độ phân giải render (quy tắc của chủ kênh, 25.11.2026)
- **Video đầy đủ luôn render ở 1920×1080 (Full HD), không dùng 4K.** Raw render `--scale=1`, `--concurrency=1`; script build dùng `SCALE=1` làm mặc định. Chỉ render 4K khi chủ kênh yêu cầu rõ cho video đó.

## Quy tắc sản xuất & Tuân thủ YouTube
- **Định dạng:** Khung ngang 16:9 (`1920x1080`).
- **Chống trùng lặp:** Mỗi video phải có cốt truyện riêng, góc quay và nhịp dựng khác biệt, lời thoại có cảm xúc; không sản xuất rập khuôn hàng loạt.
- **An toàn nội dung (Phim giật gân/Hoạt hình):** Không máu me cận cảnh, bạo lực cực đoan, tự hại, thù ghét, gợi dục hay nội dung độc hại cho trẻ em. 30 giây đầu tuyệt đối sạch (không từ thô tục, không yếu tố nhạy cảm) để đảm bảo bật kiếm tiền xanh.
- **Bản quyền:** Chỉ dùng hình ảnh, giọng nói, nhạc và SFX tự tạo hoặc miễn phí bản quyền; không giả giọng người thật hay dùng nhân vật có bản quyền.
- **Metadata & Nhãn AI:** Tiêu đề/mô tả/tags phải đúng nội dung video; nhắc tôi bật nhãn "Nội dung đã chỉnh sửa hoặc tổng hợp" (AI) khi đăng lên YouTube Studio nếu có yếu tố chân thực.

### Cách áp dụng trong dự án
- Mỗi video có file `scenes/<id>/metadata.md`: tiêu đề, mô tả, tags (khớp nội dung) + dòng nhắc bật nhãn AI.
- Trước khi xuất bản: kiểm tra 30 giây đầu (lời thoại, phụ đề, hình ảnh) không có từ thô tục hay yếu tố nhạy cảm.
- SFX trong dự án được tự tạo bằng code (`scripts/*_assets.py`). Giọng ElevenLabs chỉ dùng giọng trong thư viện, **không** dùng giọng mô phỏng người thật hoặc người nổi tiếng.
- Video mới phải khác video trước về cốt truyện, địa điểm/góc quay và nhịp dựng (so với các `scenes/*/timeline.json` đã có).

## Quy tắc hoạt hình 3D POV – camera & thân (chủ kênh 01.12.2026, bắt buộc)
Code mẫu: `src/scenes/column/PovWalk.tsx` (`POV-Walk-Test`).
1. **Camera ngôi thứ nhất:** đặt ở hốc mắt, cao ~1,68 m; FOV 75°–90° (đoạn thử dùng FOV dọc 75°), không méo quá mức trừ khi cố ý dùng fisheye. **Đầu lắc tự nhiên:** nhún lên xuống theo từng bước, roll ±1–2° theo chân trụ, lắc ngang nhẹ; cổ xoay (yaw/pitch) TRƯỚC thân (~0,3 s). **Cúi nhìn** 15°–35° (nhiều hơn khi cần thấy mũi giày) khi bước qua vật, kiểm tra đồ, soi lỗ → lộ chân và tay.
2. **Chân & bước đi:** thấy chân/mũi giày luân phiên trái–phải; gót chạm sàn trước, bàn áp phẳng, nhấc gót đẩy người (không trượt chân; vị trí tiến = sải bước × nhịp bước). Tốc độ theo tâm lý: rón rén (sải ngắn, nhịp chậm, dừng nghe ngóng) vs hoảng loạn (nhịp dồn, sải dài, camera rung mạnh hơn).
3. **Tay:** mặc định buông thõng hai bên hông, đung đưa đối bên chân, phần lớn ngoài mép dưới khung hình. **Tay phải** chỉ giơ điện thoại/đèn pin khi kịch bản yêu cầu, xong phải **hạ xuống ngoài khung** (không giữ sang cảnh sau). **Tay trái** chạm vật thật (cửa, thẻ, rèm, tường) theo đường cong tới điểm chạm rồi rút về. **Cảnh trống tay** (quan sát, ngước trần, nấp im): hạ cả hai tay khỏi khung.
4. **Ánh sáng & chất liệu:** giữ 3D stylized có viền, bóng mềm theo nguồn sáng môi trường, ánh sáng đèn pin/màn hình hắt lên tay; không xuyên vật thể (no clipping). Ống tay áo buông phải ngắn khi cúi nhìn (tay áo dài sát camera thành mảng lớn che khung).

## Stil „A · Hoạt hình 3D có viền“ (chủ kênh chốt 01.12.2026 – ERSETZT Gouache-Noir/Paint3D für „The Column“ und alle neuen Videos)
> Không cần giống video mẫu; chỉ giữ hướng: nhân vật 3D hoạt hình, đẹp, **cử chỉ và động tác phải mượt**. Code: `src/scenes/column/Toon.tsx` (`ToonMan`, `ToonHand`, `ColumnP1Toon`), phòng `Cell` với prop `toon`.
- **Nhân vật:** dựng từ khối (không dùng Mixamo cho phong cách này), khớp xương tự làm (hông, cột sống, cổ/đầu, vai, khuỷu, đùi, gối). Đầu to (bán kính ≈0,2 m, thân ≈1,6 m), **mắt rất to** (tròng trắng, mống, đồng tử, điểm sáng, chớp mắt), lông mày, mũi, tai, miệng mở theo giọng. Mỗi nhân vật: tóc/râu/màu da/áo khác nhau.
- **Nét viền dày** mọi hình (inverted hull, `makeOutline`): người 0,014 m, phòng 0,035 m, tay TÔI 0,006–0,007 m; màu `#2d2622`, không đen thuần.
- **2 tông phẳng** (`makeToon`, steps 2), không bóng loáng; phòng xám-xanh `#8e9ca2` → `#2f3a40`, một màu nhấn mỗi khung. Chùm đèn pin = lớp phủ 2D screen-blend, đèn tối chớp theo `lampI`, vignette 45 %.
- **Chuyển động mượt:** mọi góc khớp là hàm liên tục theo thời gian (sin/smoothstep, không nhảy khung); luôn có thở, nghiêng đầu, chớp mắt, cử chỉ tay; không bao giờ đứng cứng. Tay TÔI cũng 3D có viền, nội suy bằng smoothstep.
- **Kích thước theo khoảng cách** nhờ phối cảnh thật (đối tượng 3D, không phải puppet 2D).
- **Trang phục "The Column" (chủ kênh 01.12.2026):** MỌI người (ABEL, hai người ở tầng trên, cả TÔI: chân và tay áo) mặc **áo sọc tù nhân** trắng ngà `#e6e3d6` + sọc đen `#1c1f22` (sọc ngang quanh thân/chi, `Look.stripe`, `smat` trong `Toon.tsx`).
- **Render:** ưu tiên trên iMac của chủ kênh (`scripts/mac/RENDER-COLUMN-P1-TOON.command`); cloud chỉ dùng cho ảnh thử.

## Stil „D · Gouache-Noir“ (gewählt 01.12.2026 – ERSETZT Comic-Linie und alle 3D-Mixamo-Figuren für neue Videos)
> Stand 01.12.2026 21:10: Chef hat D als Look gewählt, dann entschieden: **Figuren bleiben 3D (Mixamo/FBX)**, der Look D wird als Mal-Nachbearbeitung über die ganze Szene gelegt (`ColumnP1Paint3D` in `src/scenes/column/Gouache.tsx`). Die 2D-Puppen (`src/stile2/Neu.tsx`, `Column-P1-Gouache`) bleiben als Alternative erhalten, werden aber nur auf Wunsch verwendet.
- **Figuren (Standard): 3D-Mixamo-Figuren** wie bisher (Regeln „Bài học Mile 14“ gelten). Alternative auf Wunsch: 2D-Gelenkpuppen (SVG), frei posierbar (Kopf, Hals, Torso, Arme, Unterarme, Hände, Beine einzeln gedreht): Code `src/stile2/Neu.tsx` (`Man`, `Head`, `NS.gouache`). Ansichten: `npx remotion still Neu-gouache-<figur|gesicht|palette|pov>`; Tafeln in `/mnt/project-files/stile-neu/`.
- **Look-D-Nachbearbeitung auf dem ganzen Bild** (3D-Szene): CSS-Filter `url(#paintAll) saturate(0.74) contrast(1.06) sepia(0.12)`, danach Vignette und Korn. (Nur bei der 2D-Puppen-Variante:) Puppen werden mit derselben Kamera projiziert. **Größe folgt der Entfernung:** Puppenhöhe in Pixeln = Brennweite × reale Höhe (≈1,7 m) / Abstand zur Kamera (weiter weg = kleiner). Nebenfiguren hinter Öffnungen werden auf die sichtbare Öffnung geclippt.
- **Keine Outline** (`line: null`). Kanten mit Pinselrauschen: `feTurbulence` baseFrequency 0.035, 3 Oktaven, `feDisplacementMap` scale **5**.
- **Schatten weich:** 2. Ton = Grundfarbe × **0,72**, Weichzeichnung **5** (`feGaussianBlur stdDeviation 5`), Schatten auf der rechten Hälfte jeder Form.
- **Vignette 60 %** (radialer Verlauf, Mitte 55 % klar → Rand schwarz), **Korn 28 %** (`feTurbulence` 0.9, multiply), nie reines Schwarz auf Figuren.
- **Licht:** warmes Licht `#d8b45a` / Lichtkegel `#fff2c8` gegen kaltes grünes Beton; Taschenlampe ist Lichtkegel (screen-Blend), keine harte Kante.
- **Palette (verbindlich):** Nachtgrün `#171c1d`, Grund-Dunkel `#0f1314`, Beton `#4a524d` (Wände `#3a423f` links, `#4a524d` hinten, `#2f3735` rechts, Boden `#2b312f`, Decke `#5a625c`), Haut `#b88b6e`, Rost/Hemd `#6b3a32`, Hose `#2e3532`, Haar `#1f1a17`, Schuh `#12100f`, Licht `#d8b45a`, Staub `#8d948c`. Genau **eine** Akzentfarbe pro Bild.
- **Figurenproportion (ABEL-Puppe):** Kopf ≈ 1 : 7 (Torso 215, Oberschenkel 190, Unterschenkel 185, Oberarm 140, Unterarm 130, Kopfradius 50 Einheiten), hager: eingefallene Wangen, tiefe Augenhöhlen, Bart, zerrissener Saum. Jede neue Figur: eigene Frisur/Bart/Hautton, nicht gleich wie ABEL.
- **Bewegung:** jede Figur bekommt pro Szene Gesten (Kopf dreht/nickt, Arme heben, Gewichtsverlagerung, Atmen); Mund öffnet sich im Takt der Sprachdatei. Kamera darf atmen, Figuren nie erstarren.
- Alle übrigen Regeln (Format, Ton, Dramaturgie, POV-Hände, Orte) gelten unverändert.

## Stil (ALT, nur für Videos vor dem 01.12.2026): Comic-Linie
Fester Kanal-Stil: **D · Comic-Linie** (abgeleitet aus `references/` Bild 11–16, nur Stil). Gewählt am 24.11.2026, ersetzt B · Soft-3D.
Code: `src/stile/richtungen.ts` → `KANAL_STIL` (Eintrag `comic-linie`). Figuren, Turnarounds und Szenen verwenden automatisch diesen Stil. Werte unten sind verbindlich.
Stilprobe neu rendern: `npm run render:stile -- comic-linie` → `out/stile/tafel-comic-linie.png`.

### Outline
- **Jede Form hat eine Outline** (Inverted Hull, an der Normalen aufgeblasene Rückseiten).
- Dicke Figuren: **0.012 Figuren-Einheiten** (Gesichtsteile ×0.45). Dicke Raum/Möbel: **0.015 m**.
- Farbe: **`#2d2622`** (warmes Dunkelbraun) – **nie reines Schwarz**, nie aus der Teilfarbe abgeleitet.
- **Dünne, dunkle Teile ohne Outline** (`outline={0}`): Brillengestelle, Kabel, Bügel – sonst werden sie zu dicken Balken.

### Licht & Schatten
- **Flach, genau 2 Töne:** `steps: 2`, Übergangsbreite **0.012** → harte, aber nicht gezackte Kante. Kein Verlauf.
- Hauptlicht-Richtung: `[-0.5, 0.75, 0.8]` (oben links vorne).
- Schatten-Multiplikator (linear): **`[0.82, 0.72, 0.74]`** → Schatten warm-rosa, nie grau oder blau.
- **Keine Randlichter** (`rim: 0`, keine `rimLights`).

### Glanzlichter
- Körper, Kleidung, Haare: **kein Glanz** (Stärke 0.001).
- Nur Augen: kleiner scharfer Lichtpunkt (Stärke 0.9, Exponent 90, Härte 0.8) + weißer Punkt oben links, 11 % der Augenbreite.

### Texturen
- **Papierkorn 0.05** auf allen Flächen (außer Augen). Keine Hautunebenheit (Bump 0), kein Strickmuster (Stoff 0), kein Halbton.

### Farbkorrektur (auf das fertige Bild)
- CSS-Filter `saturate(0.95) contrast(1.04)` – gilt für Turnarounds und POV-Szenen gleich.

### Farbpalette (Licht → Schatten)
| Element | Licht | Schatten |
|---|---|---|
| Hintergrund Turnaround | Verlauf `#f1e9dc` → `#e9dfcf` (Papier) | – |
| Himmel in POV-Szenen | Verlauf `#a9c6d6` → `#d3e1e2` → `#efe9dc` | – |
| Beschriftung / Linie | `#2d2622` | `#281f1c` |
| Papier | `#efe7da` | `#dbc8bf` |
| Senf | `#b97e2c` | `#a96c25` |
| Dunkelgrün | `#2d3128` | `#282922` |
| Lachs | `#e48c74` | `#d17865` |
| Rot (Signal) | `#b52330` | `#a61d29` |
| Jeans | `#5a7aa0` | `#52698b` |
| Wangenröte | `#e8907a`, Deckkraft **36 %** (blush 0.6 × 0.6) | `#d47c6a` |
| Mund | `#a4524b` | – |
| Augenweiß | `#f8f5ef` | – |
| Pupille | `#140f0c` | – |

Figurenfarben (Kleidung, Haare, Iris) legt jede Figur selbst fest → siehe Figuren-Register.
Regel: gedämpfte, erdige Töne + **genau eine** kräftige Akzentfarbe pro Figur. **Helle Haare nicht beige/hautnah wählen**: der warme Schatten macht sie sonst hautfarben (Fehler bei der Stilprobe).

### Hauttöne (Licht → Schatten in diesem Licht)
| Stufe | Licht | Schatten |
|---|---|---|
| 1 hell | `#f6dcc8` | `#e1beaf` |
| 2 hell-warm | `#efc4a6` | `#dba991` |
| 3 mittel | `#dba783` | `#c99072` |
| 4 gebräunt | `#c68a62` | `#b57755` |
| 5 braun | `#a0663f` | `#925736` |
| 6 dunkel | `#6e4429` | `#643a23` |
- Nase: Hautton etwas röter (z. B. Stufe 2 → `#eab093`).

### Augenform
- Bauchige Ellipsoide, aus dem Kopf gewölbt: Augenbreite **48 % des Kopfradius** (Halbachse 24 %), Höhe = Breite × 1.13, Tiefe = Breite × 0.73.
- Abstand: je **±0.34 rad** (≈ 19,5°) von der Gesichtsmitte, auf Augenhöhe (Kopfmitte).
- Iris **58 %** der Augenbreite, Pupille **28 %**, beide leicht zur Nase versetzt.
- Oberlid hautfarben; Lid-Rotation je Figur (−1.2 offen … −0.4 schwer), Standard −0.85.

### Proportionen
- **Kopf : Körper = 1 : 4.5** (Kopfhöhe 0.53 bei 2.35 Gesamthöhe ohne Kopfbedeckung).
- Großer Kopf, **dünner Hals** (Radius 17 % des Kopfradius), lange dünne Beine, klobige Schuhe.
- Erlaubte Abweichung pro Figur: Kopf : Körper zwischen **1 : 4 und 1 : 5.5**.

### Ansichten & Render
- Turnaround: orthografische Kamera, Figur von y≈130 px bis y≈1010 px (bei 1080p), Papier-Hintergrund.
- Nahaufnahme: Perspektive, FOV 20°, Kamera 3.1–3.4 Einheiten vor dem Kopf, Kopf samt Haar ganz im Bild.
- Einzelbilder mit `--scale=2` (3840 × 2160), 3D in 4K immer `--concurrency=1`.
- POV-Szenen: Raum und Möbel bekommen dieselbe Outline (0.015 m); Himmel und Farbkorrektur wie oben.

## Figuren-Regeln
1. **Jede neue Figur bekommt in diesem Stil zuerst einen Turnaround (frontal, 3/4, seitlich) und eine Nahaufnahme des Gesichts, bevor sie in einem Video eingesetzt wird.** Erst nach Freigabe ins Register eintragen.
2. **Keine zwei Figuren dürfen sich ähneln.** Jede neue Figur muss sich von **jeder** Figur im Register in mindestens **4 der 6** Merkmale unterscheiden:
   1. Silhouette (Kopfbedeckung bzw. Frisurform)
   2. Haarfarbe
   3. Hauptfarbe der Kleidung (Oberteil)
   4. Akzentfarbe
   5. Markenzeichen-Accessoire
   6. Körperbau und Proportion (Kopf:Körper, Größe, Statur)
   Zusätzlich: andere Hautton-Stufe **oder** andere Augenfarbe.
3. Vor dem Rendern einer neuen Figur den Vergleich mit dem Register hinschreiben.
4. Keine Figur aus `references/` kopieren – nur Stil.

## Figuren-Register
| Figur | Status | Silhouette | Haare | Oberteil | Akzent | Accessoire | Körper | Haut | Augen |
|---|---|---|---|---|---|---|---|---|---|
| **Juno** (`src/juno/Juno.tsx`) | in Stil B freigegeben – neuer Turnaround in Stil D nötig | Strickmütze `#c99a2e` mit orangem Anstecker `#d9632f`, Bob | dunkelbraun `#2e211b` | Strickpullover rost `#b5532a`, Cargohose oliv `#5f6446` | Senfgelb `#c99a2e` / `#d2a23a` | runde Brille `#2a2421`, Sofortbildkamera, Kopfhörer, Umhängetasche `#3f4a33` | 1 : 4.5, schlank | Stufe 2 `#efc4a6` + Sommersprossen `#b4704f` | haselbraun `#6b5a2e` |
| **Frau Weber** (Lehrerin) | Turnaround in Stil D fertig, wartet auf Freigabe | hoher Dutt | aschgrau `#9a948c` | Strickjacke pflaume `#6e4058` über Bluse `#efe6d6`, langer Rock `#3a393f` | Petrol `#3f8a83` | eckige Brille, Schal, Tasse, Marker, Uhr | 1 : 5.5, groß | Stufe 1 `#f6dcc8` | graublau `#627585` |
| **Carol** | Turnaround in Stil D fertig, wartet auf Freigabe | lange glatte Haare + Haarreif | rotblond `#b8572f` | Hoodie lavendel `#a99bd0`, Jeans hell `#8daccc` | Koralle `#ef7b6b` | Haarreif, Scrunchie | 1 : 4, klein, zierlich | Stufe 1 `#f6dcc8` | grün `#4f8a5b` |
| **Rafa** | Turnaround in Stil D fertig, wartet auf Freigabe | Afro | schwarzbraun `#1d1713` | College-Jacke blau `#2f4f9a`, Ärmel creme `#ece3d2` | Rot `#c8433a` | Silberkette, Uhr, rote High-Tops | 1 : 5, groß, schlaksig | Stufe 5 `#a0663f` | dunkelbraun `#3d2618` |
| **Leo** | Turnaround in Stil D fertig, wartet auf Freigabe | Cap verkehrt herum | blond `#d9b46a` | offenes Hemd khaki `#b9925e` über weißem Shirt, schwarze Jeans | Schwarz `#24242a` | Cap, ein Ohrstöpsel | 1 : 4.5, breit | Stufe 3 `#dba783` | blau `#4b7fb0` |
| **Bia** | Turnaround in Stil D fertig, wartet auf Freigabe | zwei Haar-Puffs | dunkelbraun `#2b1d16` | Sweatshirt mint `#8fd1b4`, Jogger grau `#b9b6b0` | Lila `#7a5cc8` | goldene Creolen, lila Haargummis | 1 : 4, klein, rund | Stufe 4 `#c68a62` | dunkelbraun `#4a2e1c` |
| **Mika** (Testfigur Stilprobe, `src/stile/richtungen.ts`) | Turnaround in Stil D fertig, wartet auf Freigabe | zerzaustes Kurzhaar, keine Kopfbedeckung | silber-flieder `#c9c3d6` | Pullover ochsenblut `#7a2e35`, Cargohose sand `#b8a27c` | Kobalt `#3b5bd6` | Uhr, kobaltblaues Handy, kobalt Socken | 1 : 5, mittel | Stufe 3 `#dba783` | graugrün `#7d8f6a` |
| **Thiago** | Turnaround in Stil D fertig, wartet auf Freigabe | langer schräger Pony über dem rechten Auge, Kapuze hinten | blauschwarz `#1c1f2a` | Hoodie dunkelgrün `#2f4a3a`, Cargohose `#34343a` | Cyan `#4fb3c8` | Kabel-Kopfhörer, cyan Socken | 1 : 5, groß, dünn | Stufe 6 `#6e4429` | bernstein `#9a6a2a` |
| **Rosa Alvarez** (4A, Midnight) | freigegeben 25.11.2026 | Kopftuch petrol + 3 rosa Lockenwickler | schwarz-grau `#3a3633` | Morgenmantel rosa `#c48a92` | Smaragd `#2f8f5b` | runde Brille, Kette | 1 : 4, klein, rund | Stufe 3 | bernstein `#9a6a2a` |
| **Mrs. Lee** (4D) | freigegeben 25.11.2026 | kurzer Bob | silber `#d9dbe2` | Strickjacke graugrün `#8aa58a` | Rosa `#d9708f` | eckige Brille, Uhr | 1 : 4, klein, dünn | Stufe 2 | dunkelbraun `#3a2a20` |
| **Tyler** | freigegeben 25.11.2026 | zerzaustes Kurzhaar | schwarz `#1e1a18` | Hoodie grau `#8f9396`, Pyjamahose rot | Orange `#e07b2a` | Stoppelbart, orange Handy | 1 : 5, groß | Stufe 4 | braun `#4a3020` |
| **Ray** | freigegeben 25.11.2026 | Kurzhaar | grau meliert `#6a6660` | Flanell offen petrol `#2f5f66` | Gelb `#e3b53a` | Stoppelbart, Uhr, gelbes Handy | 1 : 5, breit | Stufe 5 | oliv `#6a7a45` |
| **Deb** | freigegeben 25.11.2026 | Bob | rotbraun `#7a3a22` | Daunenjacke steinblau `#4d6480`, rosa Pyjamahose | Magenta `#c2457a` | Uhr | 1 : 5, mittel | Stufe 1 | kastanie `#7a6a3a` |
| **Brianna** | freigegeben 25.11.2026 | hoher Dutt | schwarz `#151212` | Hoodie himmelblau `#8fb8de` | Lindgrün `#9bc53d` | grünes Handy, grüne Socken | 1 : 4.5, schlank | Stufe 5 | bernstein `#7a4a20` |
| **Mr. Okafor** | freigegeben 25.11.2026 | kurzes graues Haar | grau `#9a9a9e` | Morgenmantel navy `#2c3a5a` | Weinrot `#8c2f39` | eckige Brille, grauer Bart | 1 : 5, kräftig | Stufe 6 | dunkelbraun `#2a1a12` |

Code: `src/cast/cast.ts` (Daten), `src/cast/Figure.tsx` (Baukasten). Render: `npm run render:cast` → `out/cast/`.

## Orte – vor jeder Szene
- **Bevor eine Szene geschrieben wird**, bekommt jeder Ort einen Plan: `locations/<ort>/plan.json` → daraus `plan.md` + `plan.png`.
- Inhalt: Maße, jede Wand, jede Tür (**inkl. Aufschlagrichtung nach innen/außen**), jedes Fenster, jede Treppe, jedes Möbelstück, die Wege jeder Figur und die Kameraposition für jede Einstellung.
- Prüfen: `python3 scripts/plan_tool.py locations/<ort>`. Wege werden zentimeterweise mit Körperradius geprüft: **nie durch Wände oder Möbel** (Wände nur durch Türöffnungen). Bei Fehlern wird `plan.md` nicht geschrieben – erst den Plan korrigieren, dann die Szene.
- Szene und Animation verwenden genau die Koordinaten aus `plan.json` (Sitzplätze, Wege, Kameras).

## Stimmen (ElevenLabs) – für jedes Video
- **Mọi giọng trong video nói tiếng Anh giọng Mỹ** (`"language": "en"`, `CHANNEL_ACCENT = "american"` trong `voice_pipeline.py`). Pipeline dừng nếu ngôn ngữ khác; tìm giọng thư viện có lọc accent american.
- **Schlüssel:** nur aus der Umgebungsvariable `ELEVENLABS_API_KEY`. **Niemals ausgeben, niemals in eine Datei schreiben** (auch nicht in Logs, `.env`, `voices.json` oder Commits).
  - In der Cloud-Umgebung liegt der Schlüssel als **Netzwerk-Secret für `api.elevenlabs.io` im Header `xi-api-key`** (nicht `Authorization: Bearer` – das lehnt ElevenLabs ab). Der Code schickt dann nur den Platzhalter `proxy-injected`, der Proxy setzt den echten Wert ein.
- Szene anlegen: `scenes/<id>/script.md` (Zeilen `@SPRECHER [tags]: Text`) + `scenes/<id>/scene.json` (Sprache, Sprecher → Figur, Geschlecht, Alter, Persönlichkeit).
  - Alternativ `scenes/<id>/lines.json`: `{"language": "vi", "voices": {"SPRECHER": "<voice_id>"}, "lines": [["id", "SPRECHER", "[tag] Text"]]}`. Echte voice_ids werden übernommen, Platzhalter wie `voice-id-1` per Suche besetzt.
  - Stimmprofile (Geschlecht, Alter, Persönlichkeit) je Sprecher: `scenes/speakers.json`.
- **Thẻ cảm xúc bằng tiếng Anh** ở mỗi câu (`@LEXI [panicked]: …`), gửi thẳng cho mô hình. (Kịch bản tiếng Đức cũ dùng `TAG_DE_EN`.)
- **Gemurmel/Hintergrundstimmen** in eigener Datei (`crowd.md`, IDs `M01…`, `## Beat N` = Abschnitt), eigene Sprecher mit eigenen Stimmen; in `scene.json` → `"script": ["script.md", "crowd.md"]`.
- **Zeitleiste aus echten Audiolängen:** `python3 scripts/build_timeline.py scenes/<id>` → `timeline.json` + `out/audio/<id>/dialog_mix.wav` (misst Sprachbeginn/-ende, prüft 2–4 s pro Zeile und 1:45–2:15).
- Ablauf: `python3 scripts/voice_pipeline.py all scenes/<id>`
  1. In der ElevenLabs-Stimmbibliothek nach Stimmen **in der Sprache des Videos** suchen.
  2. **Jede Figur bekommt eine eigene Stimme** (passend zu Alter, Geschlecht, Persönlichkeit), keine Stimme doppelt.
  3. Auswahl in `scenes/<id>/voices.json` speichern.
  4. Jede Zeile mit dem **neuesten Modell, das Audio (TTS) kann** und die Sprache unterstützt (Rangfolge in `TTS_PREFERENCE`, z. B. `eleven_v3` mit Audio-Tags).
  5. Jede Datei **transkribieren** und mit dem Skript vergleichen. Zeilen mit fehlenden oder falschen Wörtern **neu erzeugen** (bis 4 Versuche). Bericht: `out/audio/<id>/report.json`.
- Dieselbe Figur behält in allen Videos ihre Stimme (aus früherer `voices.json` übernehmen).
- **Neuestes Modell zuerst** (`TTS_PREFERENCE`): aktuell `eleven_v4` (Deutsch, versteht Audio-Tags, liest sie nicht vor), dann `eleven_v3`. Vor jedem Video `/v1/models` prüfen und neue Modelle oben eintragen.
- **Stimmnamen prüfen:** keine Bibliotheksstimme, deren Name/Beschreibung eine reale Person, einen Star oder eine geschützte Filmfigur nachahmt (z. B. „Niander Wallace“ verworfen) – dann manuell eine passende andere wählen und in `voices.json` als „manuell nachgewählt“ markieren.
- Schlüssel ohne Berechtigung `voices_write`: Bibliotheksstimmen werden direkt per `voice_id` genutzt (funktioniert für TTS).
- **Transkript-Vergleich:** gleich klingende Schreibweisen sind kein Fehler (`so was`=`sowas`, `30`=`dreißig`, Namens-Homophone über `scene.json` → `"stt_aliases": {"brand": "brandt"}`). Echte Wortfehler (z. B. `macht → mach`) → Zeile neu erzeugen; bleibt der Fehler nach 4 Versuchen, die Zeile umformulieren und nur sie neu machen: `voice_pipeline.py audio scenes/<id> --only M18`.
- Zeitleiste: Zeilen > 4 s werden um höchstens ×1.08 beschleunigt (Tonhöhe bleibt); nach kurzen Ausrufen bekommt die nächste Zeile mindestens 2 s Abstand.

## Âm thanh (hiệu ứng)
- **Không có âm thanh nào không có nguồn nhìn thấy được**: không gió nền, không tiếng ù, không nhạc, không tiếng boom; tiếng xì xào chỉ khi người nói xuất hiện trong hình.
- **Hiệu ứng chỉ nằm giữa các câu thoại.** Trong kịch bản dùng `#! pause <giây> <nhãn>` trước câu thoại để chừa khoảng lặng; `build_timeline.py` ghi vào `timeline.json → pauses`.
- **Một giây im lặng tuyệt đối trước cú va chạm lớn** (nhãn `impact`; phần mix bị tắt hẳn về 0 trong khoảng đó).
- **Bước chân cho mỗi bước máy quay đi**, khớp mặt sàn (ví dụ toa tàu: thảm cao su trên sàn thép); máy quay nhún đúng lúc chân chạm sàn.
- Hình và tiếng dùng **cùng một file thời gian** (`scenes/<id>/sfx.json`, tạo bởi `scripts/<ort>_timing.py`): tay đập kính, rung lắc, bước chân khớp từng khung hình. Script asset kiểm tra lại trên dạng sóng thật và dừng nếu có hiệu ứng đè lên thoại.
- **Phụ đề nhỏ** (34 px, tên người nói 28 px), hiện đúng lúc bắt đầu nói, tắt 0,12 giây sau khi nói xong.

## Kịch tính & nhịp truyện (bắt buộc từ tập 2, ghi ngày 25.11.2026)
> Lý do: chủ kênh đánh giá Tàu đêm tập 1 "không kịch tính, không hồi hộp". Tập 1 giữ nguyên; mọi tập sau phải theo mục này.
> Lỗi của tập 1 cần tránh: góc máy đứng yên quá lâu (0–42 s gần như một khung), mối nguy nhỏ và bình thản, thoại kín không có khoảng lặng, cú lật được NÓI ra thay vì cho THẤY, không có đồng hồ đếm ngược nhìn thấy được.

### Truyện
- **3 giây đầu quyết định tất cả.** Mối nguy đã hiện sẵn trên màn hình ở khung 0: tin nhắn lạ, tiếng báo động, tiếng hét, chiếc máy bay ngoài cửa sổ. Không mở đầu chậm, không màn hình đen.
- **Trong 15 giây đầu** người xem phải biết: ai đó muốn một điều và có thể mất một điều (cái gì đang bị đe dọa).
- **Cứ 20–30 giây một cú lật**: điều gì đó thay đổi những gì người xem tin. To hơn không phải là cú lật.
- **Gieo trước, gặt sau:** thứ sẽ quan trọng xuất hiện sớm một cách tình cờ (một tấm thẻ, chiếc đồng hồ, một tin nhắn).
- **Hồi hộp hơn bất ngờ:** cho người xem thấy mối nguy mà nhân vật chưa thấy → từng giây đều nhói.
- **Cụ thể, không mơ hồ:** "Flight 417", "in ten seconds" thay vì "something weird".
- **Một nguyên nhân lớn và bất ngờ**, hé lộ từng chút (người ngoài hành tinh, bí mật của chính phủ, điều không ai ngờ).
- **Cảm xúc từ cử chỉ nhỏ:** một bức ảnh, tin nhắn không được trả lời, ai đó gọi một cái tên.
- Trong kịch bản ghi rõ cho mỗi beat: cú lật là gì, thứ gì được gieo/gặt, người xem biết gì mà nhân vật chưa biết.

### Giọng nói & thẻ cảm xúc
- `[whispers]`: lúc trốn, bí mật, khoảnh khắc ngay trước cú hù.
- `[shouting]`: báo động, vụ nổ, gọi ai đó ở xa.
- `[crying]`: mất mát, lời chia tay, đỉnh điểm cảm xúc.
- `[out of breath]`: chạy, sau cuộc rượt đuổi, leo cầu thang.
- **Giọng bình thường trước sự kiện. Sau cú va chạm cảm xúc đổi ngay**: sốc, sợ hãi, tuyệt vọng. Không ai bình tĩnh sau thảm họa → **mọi câu sau cú va chạm đều có thẻ cảm xúc**.
- **Tiếng xì xào đám đông: 15–25 câu ngắn** làm nền để căn phòng có cảm giác đông người (vẫn theo luật âm thanh: những người nói phải có mặt trong cảnh).
- **Không bao giờ cắt mất âm tiết cuối:** câu tiếp theo bắt đầu ít nhất **0,3 s sau khi file âm thanh thật sự kết thúc** (không chỉ sau điểm hết tiếng đo được).
- **Môi khớp theo âm thanh:** đọc từng file giọng, tạo chuyển động miệng theo âm lượng/âm tiết của chính file đó.

### Camera & tay
- Ống kính mắt cá 0.5x như chế độ siêu rộng của điện thoại: người xem thấy đôi tay của mình và căn phòng xung quanh.
- **Camera biết thở:** nhún nhẹ theo mỗi bước, nhìn xuống sàn, lên trần, nhìn mọi người. Không bao giờ dán chặt vào ai như camera trò chơi; không giữ một khung đứng yên quá ~8 s.
- **Tay luôn làm gì đó:** vung theo mỗi bước, cầm điện thoại, đẩy cửa, nắm tay vịn.
- **Điện thoại sống trong túi:** rung → tay lấy ra → mắt đọc → cất lại.
- **Sự kiện lớn nhanh và cảm nhận được:** máy bay vụt qua cửa sổ trong nửa giây, cả căn phòng rung lên.
- **Không có cảnh ngôi thứ ba.** Muốn góc nhìn khác → chuyển sang mắt của nhân vật khác, tên họ hiện nhỏ ở trên cùng khung hình.

### Địa điểm
- Vẽ sơ đồ mặt bằng trước khi viết code cảnh (xem "Orte – vor jeder Szene").
- **Mỗi cửa và cửa sổ cho thấy một nơi có thật phía sau; mỗi hành lang, cầu thang dẫn đến nơi nhìn thấy được.**
- Nghĩ đến mọi thứ thật sự có ở đó vào thời điểm và giờ đó; tìm ảnh tham khảo (lưu thành file trong `references/`).

### Kiểm tra khung hình (đừng dựa vào cảm giác) – checklist cho `review_video.py`
- Không ai đi xuyên tường, cửa hay người khác.
- Chân đặt trên sàn, không lún vào sàn.
- Cầu thang thật sự đi xuống, từng bậc một.
- Đồ vật trên tay có kích thước thật và đi theo bàn tay.
- Không ai biến mất giữa khung hình.
- Người đang nói có mặt trên màn hình, miệng cử động.
- Không có hai diễn viên phụ nào trông hay di chuyển giống nhau.
- Đám đông tản ra khác nhau: một người chạy, một người đứng sững, một người giúp đỡ.
- Không có bề mặt nhấp nháy hay đường kẻ chạy ngang tường.
- Mối nguy nằm ở giữa khung hình.

## Quy tắc tư thế tay POV (bắt buộc, chủ kênh 25.11.2026)
- **Không tự động vẽ tay phải cầm điện thoại ở mọi khung hình.** Chỉ giơ điện thoại khi cảnh có hành động trực tiếp liên quan (nhận/gọi cuộc gọi, đọc tin nhắn, xem Wi-Fi, gọi 911, đèn pin khi cần soi).
- Khi không dùng điện thoại, tay phải hạ thấp ra ngoài mép khung hình, buông dọc hông, hoặc cùng tay trái làm việc (mở/đẩy cửa, cầm thẻ, chống/vịn).
- **Tay trái (áo tay xanh lá) chỉ vào khung khi thực sự chạm / mở / cầm vật**; lúc không tương tác thì ra ngoài rìa khung.
- **Có những đoạn không hiện bàn tay nào:** khi chỉ nhìn quanh, ngước lên trần, đứng im nghe ngóng, bỏ cả hai tay khỏi khung sẽ rùng rợn và chân thật hơn.
- **Giảm số lần hiện màn hình có chữ/số (12:00, 911, Wi-Fi):** chỉ sáng màn hình khi phục vụ trực tiếp tình tiết sợ hãi/khẩn cấp; tránh lặp lại cùng một khung có điện thoại ở góc dưới phải.
- Giữ nguyên bảng màu trầm tối, nét phẳng cel-shaded, ánh sáng căng thẳng của phim kinh dị POV.

### Cầm đồ vật & viết chữ (chủ kênh 26.11.2026)
- **Ống nghe điện thoại bàn:** tay cầm đúng phần thân giữa của ống nghe, các ngón vòng ôm phía dưới thân, ngón cái đặt phía trên; nhấc nhẹ khỏi đế/mặt bàn. Không để nắm tay đè ngang lên trên ống nghe.
- **Cầm bút:** đúng tư thế viết, kẹp phần gần đầu bút giữa ngón cái, ngón trỏ và ngón giữa. Thân bút tuyệt đối không xuyên qua ngón tay hay nằm dưới lòng bàn tay.
- **Chữ viết tay trên giấy kẻ ngang:** rõ ràng, thẳng hàng trên dòng kẻ, đúng nội dung (ví dụ "Mile 14"), không vẽ nét nguệch ngoạc.
- Trước khi render cả cảnh: chụp ảnh thử cận cảnh (cắt phóng to) từng tư thế cầm để kiểm tra.
- **Cách làm đã được chủ kênh duyệt (27.11.2026, Mile 14 C01–C04, `src/scenes/mile14/Office.tsx`):** reset mọi xương về tư thế nghỉ mỗi khung; IK hai khớp + giới hạn góc cổ tay (`WRIST_MAX` 0,35 rad), hướng bàn tay = vai → điểm kẹp; bút là con của đốt giữa ngón trỏ, kẹp giữa đầu ngón cái và trỏ, nghiêng ~40°; ngón cái dùng `thumbCurl` dấu [1,−1,1] với `THUMB_G` 0,5 (thử 8 tổ hợp dấu cạnh nhau rồi chọn); thân chồm tới 20 cm khi viết (cánh tay chỉ dài ~0,5 m), không hạ thấp thân; kiểm tra khung SAU fisheye. Chi tiết trong bộ nhớ dự án `pov-hand-grip-rules`.

## Quy tắc mở cửa & cầm điện thoại ở góc nhìn thứ nhất (bắt buộc, chủ kênh 25.11.2026)
### Mở cửa (cửa mở VÀO TRONG, rồi bước ra)
1. **Mở hé dè chừng (hồi hộp):** tay đưa tới nắm tay nắm → xoay nhẹ → kéo/đẩy cho cửa hé một khe nhỏ, **dừng lại** một nhịp; qua khe lộ ra một vệt sáng mờ và bóng tối phía sau.
2. **Mở hẳn:** sau nhịp dừng, tay đẩy/kéo cửa mở rộng, lộ rõ không gian và ánh sáng phía sau.
3. **Ba ý cốt lõi khi viết cảnh:** (a) tay chạm tay nắm rồi xoay/đẩy; (b) ghi rõ mức mở: hé khe nhỏ hay mở rộng; (c) ghi rõ chiều mở (vào trong/ra ngoài) và vệt sáng/bóng tối lộ ra.
4. **Camera không bao giờ xuyên qua cánh cửa đóng.** Thứ tự bắt buộc: đi tới cách cửa ~0,6–0,9 m và DỪNG → tay chạm tay nắm → xoay (tiếng chốt cùng khung hình) → hé → kéo rộng (camera lùi nửa bước khi kéo cửa vào trong) → bước qua ngưỡng ra hành lang. Cánh cửa mở vào trong thì quét về phía người đứng: vị trí đứng phải ngoài bán kính cánh cửa (0,9 m quanh bản lề).
5. Tay nắm nằm đâu thì dùng tay phía đó (tay nắm lệch trái màn hình → tay trái). Camera nhìn xuống tay nắm khi chạm.
6. **Thời gian:** đoạn đi + mở cửa + bước ra phải dựng theo `scripts/nextdoor_timing.py` (khoảng lặng giữa hai câu thoại), bước chân và tiếng chốt trùng khung hình.

### Cảnh cầm điện thoại (tay phải)
> Mô tả chuẩn: tay phải đưa từ dưới phải lên, cầm chiếc điện thoại viền cam hơi nghiêng, màn hình hướng thẳng về phía người xem hiển thị cuộc gọi đến; ngón cái giữ ở cạnh dưới phải, các ngón còn lại vòng qua cạnh trái và thấy rõ từng ngón; phong cách 2D phẳng, tối giản.
- Dùng mô tả này cho mọi cảnh giơ điện thoại (gọi, nhắn, 911, Wi-Fi, đèn pin). Kiểm tra bằng ảnh thử: thấy ngón cái ở dưới phải và các ngón vòng cạnh trái.

### Nhật ký lỗi (đừng lặp lại)
- **25.11.2026, Midnight 0:33–0:35:** cửa 4B mở trong lúc camera đã tới đúng mặt phẳng cửa → camera xuyên qua cánh cửa đóng, hành lang hiện đột ngột, không có động tác tay. Sửa: đi tới sát cửa và dừng, tay nắm–xoay–hé–kéo rộng–bước ra (mục trên). Tay phải cầm điện thoại chỉ lên lại sau khi ra hành lang (đèn pin).
- **25.11.2026, Midnight bản 1:** tay phải cầm điện thoại ở gần mọi khung hình, hai ống tay áo luôn chĩa vào → đã sửa theo mục "Quy tắc tư thế tay POV".
- **25.11.2026:** tiến trình render nền bị chết mỗi khi phiên cloud kết nối lại → luôn render theo từng đoạn 300 khung, có thể làm tiếp (`scripts/build-nextdoor-chunked.sh`, biến `RANGE=lo-hi` để chạy một cụm), tách tiến trình bằng double-fork, và ghi file cuối ra `.part.mp4` rồi mới đổi tên (một file mp4 bị ngắt giữa chừng sẽ thiếu moov atom).

- **01.12.2026, The Column P1 bản toon v6 – lỗi chủ kênh chỉ ra (đừng lặp lại):** (1) đèn pin xuyên qua nắm tay → đèn đặt NGANG lòng bàn tay (power grip), ngón bọc quanh, đầu đèn nhô ra phía ngón cái; chụp cận tay trước khi render. (2) POV không thấy chân/thân → luôn dựng chân (và tay) của TÔI gắn theo máy quay, hiện khi cúi nhìn/ngồi dậy. (3) Cái lỗ giữa phòng quá nhỏ so với phòng (nửa lỗ 0,8 m / ô 3,4 m) → nửa lỗ `H = 1,15 m`; đèn trần, vị trí máy quay, người ngó ra phải tính lại theo H. (4) Lúc mở mắt phải chỉ thấy trần (không tay, không lỗ): máy quay nằm góc xa lỗ, nhìn lên trần. (5) Bê tông quá sáng → tông tù tối `#5a666d → #161d22`, phủ tối 30 %, vignette 60 %; thêm đèn lồng nhỏ ở bốn góc trần.

- **29.11.2026, Mile 14 C22: cửa bán tải mở ra bị trong suốt / mất mặt** (car.fbx chỉ có một lớp vỏ ngoài, FrontSide → nhìn từ khe cửa thấy mặt sau bị cull). **Quy tắc bắt buộc:** mọi vật rắn (cửa, thân xe, tường, bàn, tay nắm, đồ cầm tay) phải đặc hoàn toàn (`transparent: false`, `opacity: 1`, `depthWrite: true`) và tấm mỏng/panel dùng `THREE.DoubleSide`; chỉ kính/đèn tách mesh hoặc vật liệu riêng mới được trong suốt. Không dùng scale âm trên mesh/group vật lý khi chưa xử lý pháp tuyến; luôn kiểm tra `visible === true` trước khi chốt cảnh. Trong code: gọi `solidify(root, keep)` (`src/scenes/mile14/Scene.tsx`) cho mọi mô hình nạp từ FBX; hàm cảnh báo `SOLID:` khi gặp scale âm hoặc mesh bị ẩn.

## Bài học Mile 14 tập 1 (29.11.2026) – áp dụng cho mọi video sau
### Nhân vật 3D (Mixamo)
- **Nhân vật phụ cử động bằng động tác Mixamo thật** (cùng nhân vật/bộ xương, FBX, 30 fps, đi lại thì "In Place"). Chuyển clip gọn bằng `scripts/mile14_cole_clips.mjs` → `public/mile14/anim/*.json` (bỏ dời gốc, có thể lật trái↔phải), trộn theo trọng số (`setColeMix`/`coleMix` trong `src/scenes/mile14/`). **IK chỉ bật khi tay phải trúng một vật** (điện thoại, cổ tay, nút radio), không dùng IK để tạo cả tư thế.
- **Lỗi "áo rách" (đừng lặp lại):** trong FBX Mixamo, áo/quần có bộ xương trùng tên, bản `Hips` trùng là CON của `Hips` chính → khi đồng bộ xương, bản Hips trùng phải giữ identity (không chép phép xoay, không chép vị trí), nếu không hông áo xoay gấp đôi.
- Da thân nằm sát dưới áo: đẩy lùi ~1 cm vào trong (`hideSkinUnderClothes`), không xoá tam giác (mép cổ áo răng cưa).
- Nhân vật không có xương mặt: cảm xúc phải thể hiện bằng thân, tay, đầu và ánh sáng.
### Vật cầm đọc & góc máy
- Sổ/giấy cần đọc: cách mắt ~0,4–0,45 m, lệch trái, nằm trên dòng phụ đề, nghiêng ~12° về phía mắt; đèn pin rọi dòng chữ ~30 %, không chĩa vào ống kính.
- Tay không xuyên cửa/kính/thân xe; muốn với vào xe thì mở cửa hoặc với qua ô kính đã mở.
- Nhân vật đứng cách camera ≥ 0,8 m khi nói chuyện (gần hơn thì đầu bị cắt và đèn rọi gắt).
### Đăng bài (mẫu chủ kênh duyệt)
- **Ảnh bìa:** dựng riêng (không lấy khung trong video), một người sát camera phản ứng mạnh, cao trào ở phía sau, 1/3 trên để trống cho chữ; tiêu đề 2–5 từ tiếng Anh + "PART n" màu trắng, đọc được ở 300 px.
- **Chú thích:** ngôi thứ nhất, có "…", 1–2 emoji, 5 hashtag.
- **Tiêu đề/mô tả/tags:** `scenes/<id>/metadata.md`; mô tả có câu hỏi A/B, mốc chương theo file cuối, dòng "Voices were generated with AI"; nhắc bật nhãn AI.
### Render trên iMac của chủ kênh (máy cloud quá chậm)
- Gói 1: mô hình + giọng (ít đổi). Gói 2: mã nguồn (`src scripts scenes locations package*.json tsconfig remotion.config public/fonts public/mile14/anim/*.json` + `scripts/mac/*.command`), dựng lại mỗi lần sửa mã. Gói 3: các đoạn đã duyệt (mp4) để ghép cả tập.
- Mỗi đoạn có `scripts/mac/RENDER-*.command` (ffmpeg-full có libass, `--gl=angle`, `VOICE_DIR=audio/...`); chủ kênh tải gói vào `~/Downloads/Claude`, iMac giải nén vào `~/pov-studio-render/pov-studio` và render.

## Kamera und Hände
- Hände tun immer etwas: Handy, Tür, Geländer. Nie eine erstarrte Hand.

## Fehler, die nie wieder passieren
- **Bilder aus dem Chat sind keine Dateien.** Referenzen immer als Dateien ins Projekt legen (GitHub-Repo), nie nur im Chat.
- **Haarschale kleiner als der Schädel** → Haut sticht am Scheitel durch. Haarschalen immer ≥ 8 % größer als der Kopf.
- **Haarsträhnen enden genau an der Haarschale** → Topfschnitt-Look. Strähnen müssen über die Kante hinausragen.
- **Harter Glanz auf großen Flächen** (Facetten, dunkles Haar) → grauer Fleck. Glanz auf dunklem Haar niedrig halten.
- **Sommersprossen oder Details auf dem Augenweiß** → bei großen Augen Details unterhalb der Augen platzieren.
- **Nahaufnahme zu eng** → Kopfbedeckung abgeschnitten. Vor dem Rendern den Kopf samt Kopfbedeckung ins Bild einpassen.
- **Seitliche Haarspitzen wirken wie Hörner** → Spitzen nach unten fallen lassen, nicht waagerecht abstehen.
- **Kopf sitzt direkt auf dem Oberteil** → Hals muss sichtbar sein.
- **Ohren unter der Haarschale versteckt**, obwohl der Stil abstehende Ohren will → Ohren außerhalb der Haarschale ansetzen.
- **Randlichter zu breit** → halbes Gesicht blau. Randlicht nur als schmale Kante, auf Haut abgeschwächt.
- **Kapuze über dem Kopf wirkt wie ein Helm** (Kugelschale + Ring). Kapuzen nur hinten liegend bauen.
- **Haarschalen unter Kopfbedeckung stechen durch** → unter Kapuze/Mütze nur sichtbare Strähnen bauen.
- **Haar-Kegel um ihre Mitte verankert** → Strähne steht nach oben ab. Strähnen am Ansatz verankern, Spitze in Fallrichtung.
- **ElevenLabs-Schlüssel als `Authorization: Bearer` gespeichert** → „invalid bearer token“. Netzwerk-Secret immer mit Header `xi-api-key`, ohne Präfix. Nach einem Schlüsselwechsel ggf. neue Sitzung starten (Proxy hält den alten Wert).
- **Brille mit Outline im Comic-Stil** → Gestell wird zur Banditenmaske. Dünne dunkle Teile ohne Outline bauen.
- **Helle, beige Haare im 2-Ton-Stil** → warmer Schattenton sieht aus wie Haut, Kopf wirkt halb kahl. Haarfarben mit klarem Abstand zum Hautton wählen.
- **Gefahr hinter Fensterpfosten/Wand versteckt** (schräger Blick vom Sitzplatz zur Tür) → im Plan die Sichtlinie Kamera → Gefahr prüfen: sie muss durch eine Glasfläche gehen. Kamera-Ziel immer auf die Gefahr rechnen (nicht feste Yaw-Werte).
- **Figuren laufen durcheinander durch** → `plan_tool.py` prüft jetzt auch Wege gegen stehende/sitzende Figuren zur selben Zeit; Stehplätze so legen, dass spätere Wege frei bleiben.
- **POV-Hand oder Handy verdeckt die Gefahr** → Handy rechts unten, freie Hand an den Rand (Türkante, Tisch); Prüfbilder je Beat (`scripts/nachtzug-probe.sh`) vor dem Voll-Render.
- **4K-Render mit mehreren parallelen Tabs** (`--concurrency` > 1 bei `--scale=2`) → Software-WebGL liefert kaputte, gekachelte Bilder. 3D-Szenen in 4K immer mit `--concurrency=1` rendern und das Raw-Video vor dem Fisheye prüfen.
