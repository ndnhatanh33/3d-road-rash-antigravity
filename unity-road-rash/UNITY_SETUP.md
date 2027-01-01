# Hướng dẫn dựng Game Road Rash Siêu Thực Bụi Bặm trên Unity 6 (URP) — Mobile & Web

Thư mục `unity-road-rash/` chứa bộ C# scripts cốt lõi chuẩn **Unity 6 (URP)** để bạn kết hợp với **Model PBR thật (`.fbx` / `.glb`)** và tạo ra game đua xe chiến đấu đường phố bụi bặm, sắc nét, chạy được cả **Android / iOS** lẫn **WebGL**.

---

## 1. Tạo Project & Cài đặt ban đầu
1. Mở **Unity Hub** -> **New Project** -> Chọn template **3D (URP)** (Universal Render Pipeline) trên **Unity 6**.
2. Copy toàn bộ thư mục `unity-road-rash/Assets/Scripts/` vào `Assets/Scripts/` của project Unity.
3. Mở **Package Manager** (`Window -> Package Manager`), đảm bảo đã cài:
   * `Universal RP` (có sẵn trong template URP)
   * `Post Processing` / URP Volume (có sẵn)
   * `Cinemachine` (tuỳ chọn nếu muốn mở rộng camera)

---

## 2. Nguồn Asset PBR thật (Miễn phí / CC0) để ra chất "Siêu thực bụi bặm"
Thay vì tự dựng hình bằng code, hãy tải model thật:
* **Mô tô phân khối lớn & Xe dân sự (`.glb` / `.fbx`):**
  * [Sketchfab](https://sketchfab.com) (lọc `Downloadable` + `CC Attribution`): tìm `sportbike`, `cruiser motorcycle`, `damaged sedan`, `police car`.
  * [Unity Asset Store](https://assetstore.unity.com): tìm *Realistic Motorcycles*, *Traffic Vehicles Pack*.
* **Nhân vật tay đua mặc áo da + Animation (đấm, đá, ngã xe):**
  * [Mixamo](https://www.mixamo.com) (miễn phí): chọn nhân vật mặc áo khoác/bảo hộ, tải các animation `Driving`, `Punching`, `Side Kick`, `Ducking`.
  * Dùng **Ragdoll Wizard** của Unity (`GameObject -> 3D Object -> Ragdoll`) gắn vào xương tay đua rồi kéo các Collider/Rigidbody vào mảng `ragdollColliders` & `ragdollBodies` trong [`StreetCombatSystem.cs`](Assets/Scripts/Combat/StreetCombatSystem.cs).
* **Đường nhựa nứt vỡ, lề đất bụi, bê tông (Texture PBR 2K/4K):**
  * [Poly Haven](https://polyhaven.com/textures) & [AmbientCG](https://ambientcg.com): tải bộ `Asphalt 02` / `Cracked Asphalt` / `Gravel` (gồm Albedo, Normal, Roughness, AO) gắn vào `URP/Lit` Material.

---

## 3. Cấu hình Ánh sáng & Post-Processing "Đường Phố Bụi Bặm"
1. Tạo **Global Volume** (`GameObject -> Volume -> Global Volume`) -> tạo Profile mới, thêm các Override sau:
   * **Tonemapping:** `ACES` (tạo độ tương phản điện ảnh, hết cảm giác nhựa).
   * **Color Adjustments:** `Contrast: +18`, `Saturation: -12` (giảm độ rực màu hoạt hình), `Color Filter` hơi ngả vàng cam bụi (`#FFE6C7`).
   * **Bloom:** `Threshold: 1.05`, `Intensity: 0.35` (chỉ đèn xe và tia lửa mới phát sáng nhẹ).
   * **Vignette:** `Intensity: 0.28` (tối nhẹ 4 góc tạo chiều sâu).
   * **Film Grain:** `Thin 1`, `Intensity: 0.15` (chất bụi bặm đường phố).
   * **Motion Blur:** `Intensity: 0.35` (tăng cảm giác tốc độ cao).
2. **Fog (Sương bụi):** Vào `Window -> Rendering -> Lighting -> Environment` -> bật **Fog** (`Exponential Squared`, màu nâu xám bụi `#4A3B32`, Density `0.004`).

---

## 4. Lắp ráp Prefab Player Bike
1. Tạo Empty GameObject `PlayerBike`, tag là `Player`.
2. Gắn [`ArcadeBikeController`](Assets/Scripts/Bike/ArcadeBikeController.cs), [`StreetCombatSystem`](Assets/Scripts/Combat/StreetCombatSystem.cs), và [`MobileAndPCInput`](Assets/Scripts/Input/MobileAndPCInput.cs).
3. Đặt model xe 3D vào object con `BikeVisualPivot`, kéo `FrontWheel`, `RearWheel`, `TrailRenderer` (vệt cháy lốp) và `ParticleSystem` (lửa Nitro, bụi đất) vào Inspector.
4. Gắn [`GrittyChaseCamera`](Assets/Scripts/Camera/GrittyChaseCamera.cs) lên `Main Camera` và trỏ `targetBike` về `PlayerBike`.

---

## 5. Build ra Mobile & Web
* **Android / iOS:** `File -> Build Profiles -> Android` (hoặc `iOS`) -> dùng **IL2CPP** + **ARM64**, bật **URP Low/Medium Quality** (giảm Shadow Resolution xuống 1024, tắt Motion Blur trên máy yếu để giữ 60 FPS).
* **Web (WebGL / WebGPU):** `File -> Build Profiles -> Web` -> bật **Compression Format: Brotli** hoặc **Gzip** để tải nhanh trên trình duyệt.
