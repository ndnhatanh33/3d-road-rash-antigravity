# ROAD FURY 3D — 3D Road Rash Antigravity

Game đua xe mô tô chiến đấu 3D lấy cảm hứng từ **Road Rash**, xây dựng bằng **Three.js** + **UnrealBloomPass** (PBR materials, hiệu ứng ánh sáng hậu kỳ sắc nét, hỗ trợ cả **Mobile** lẫn **Web PC**).

## Tính năng nổi bật
- **Đồ họa 3D sắc nét (No Low-Poly):** Mô tô với lớp sơn bóng Clearcoat, vành hợp kim phát sáng, phanh đĩa, ống xả đôi, hiệu ứng lửa Nitro và ánh sáng Bloom.
- **3 Đường đua 3D:** Đại Lộ Hoàng Hôn (Ven biển), Siêu Đô Thị Neon (Cao tốc đêm), Hẻm Núi Tử Thần (Sa mạc).
- **Garage 3D tương tác:** 4 dòng xe, 4 loại vũ khí (Nắm đấm/Đá, Gậy Thép, Xích Sắt, Dùi Cui Điện), 4 nhánh nâng cấp (Động cơ, Nitro, Giáp, Cận chiến), lưu tiến trình tự động (`localStorage`).
- **Chiến đấu & Truy nã:** Đánh trái/phải, đá văng đối thủ vào xe dân sự, **Đỡ đòn (Parry) để cướp vũ khí**, hệ thống Truy nã Cảnh sát (Heat 1–3 sao).
- **Âm thanh Web Audio:** Tiếng động cơ 6 cấp số biến thiên theo vòng tua, tiếng va chạm, còi cảnh sát và nhạc nền Synthwave.
- **Hỗ trợ đa nền tảng:** Điều khiển cảm ứng Mobile (vuốt lái + nút bấm công thái học) và bàn phím PC.

## Điều khiển
- **Mobile:** Vuốt nửa trái màn hình để lái · Nút bên phải để **Đánh**, **Đỡ/Cướp vũ khí**, **Phanh**, **Nitro**.
- **PC:** `A/D` hoặc `←/→` Lái · `Space` Nitro · `J/L` Đánh Trái/Phải · `K` Đỡ & Cướp vũ khí · `F` Đá · `S` Phanh · `Esc` Tạm dừng.

## Chạy & Build
```bash
npm install
npm run dev      # Chạy server phát triển
npm run build    # Đóng gói thành 1 file HTML duy nhất trong dist/index.html
```
