# AGENTS.md — blend-learning (Blender + Three.js Direct Harness)

Dự án học dựng mô hình 3D và đồ họa máy tính kết hợp **Blender (`bpy`)** và **Three.js (TypeScript/Vite)** theo mô hình làm việc trực tiếp **Người dùng ↔ Antigravity (`agy`) ↔ `gemini-api` CLI** (rút gọn từ `D:\.harnessing\agent-tutorial` v4.0; bỏ các tầng `agm`/`hc`/Codex/OpenCode/Copilot trừ khi bạn yêu cầu bật lại).

## Tài liệu chuẩn & Bộ nhớ dùng chung

- Quy trình cộng tác, Ponytail & Skill Routing: [docs/HARNESS.md](docs/HARNESS.md)
- Quy trình `gemini-api` cho đồ họa 3D: [docs/GEMINI-API-3D-WORKFLOW.md](docs/GEMINI-API-3D-WORKFLOW.md)
- Hàng rào mã nguồn TS/Three.js & Python `bpy`: [docs/CODE-GUARDRAILS.md](docs/CODE-GUARDRAILS.md)
- Tri thức bền vững: [decisions.md](.agents/memory/published/decisions.md), [invariants.md](.agents/memory/published/invariants.md), [gotchas.md](.agents/memory/published/gotchas.md)
- Trạng thái cuối phiên (≤ 30 dòng): [HANDOFF.md](.agents/memory/HANDOFF.md)

## Quy tắc cốt lõi

1. **Vai trò & Ponytail (không dùng `ultra` mặc định):**
   - Giải thích khái niệm, brainstorming, thiết kế scene/kiến trúc 3D: Ponytail `off` hoặc `lite`.
   - Triển khai mã nguồn (`bpy` / TypeScript / GLSL) và review mã: Ponytail `full`.
   - Người dùng là đầu mối chốt thiết kế và phê duyệt thay đổi lớn ở `published/decisions.md` hoặc `invariants.md`.
2. **Sử dụng `gemini-api` CLI (pool `GEMINI_API_KEY` tách biệt với `agy`):**
   - Luôn truyền `--no-interactive` trong script/lệnh tự động.
   - Tuyệt đối không gửi `.env*`, bí mật hoặc dữ liệu nhạy cảm lên khóa Free Tier.
   - Kết quả từ `gemini-api` chỉ mang tính tham khảo; luôn kiểm tra lại API/phiên bản/cú pháp thực tế trước khi đưa vào mã nguồn.
3. **Skill Routing & Vệ sinh ngữ cảnh:**
   - Mặc định 1 workflow skill + 1 domain skill phù hợp (không phải trần cứng), luôn giữ `verification-before-completion` trước khi báo xong.
   - Dùng `agy-fast` gộp tìm kiếm/đọc slice/chỉnh sửa nhiều tệp.
   - Đẩy việc soi ảnh render/viewport `.png`/`.jpg` số lượng lớn sang `gemini-api analyze` hoặc subagent chỉ đọc trả text để tránh làm vỡ prompt cache của phiên chính.
   - Khi ngữ cảnh chạm khoảng 150k–250k token, đề xuất `/compact` và cập nhật `.agents/memory/HANDOFF.md`.
4. **Kỷ luật mã nguồn & Bất biến 3D:**
   - Chỉ bọc `try/catch` / `try/except` tại 4 ranh giới core (I/O & parse ngoài; cô lập lỗi theo item ở orchestrator; OS/tiến trình/dọn tài nguyên; biên UI/WebGL fallback). Cấm bọc trong thuật toán toán học/hình học thuần và cấm `try/except` trong test.
   - Không để mã chết, wrapper suy đoán dùng một lần, hay chỉ thị bỏ qua lint mới (`eslint-disable`, `@ts-ignore`, `# noqa`, `# type: ignore`).
   - Đặt tên hàm tiếng Anh chuẩn, bắt đầu bằng động từ hành động (`camelCase` cho TS/JS, `snake_case` cho Python `bpy`, `is`/`has`/`can`/`should` cho boolean).
   - Hệ tọa độ chuẩn: Blender Z-up → glTF 2.0 (`.glb`, `+Y Up`) → Three.js Y-up; 1 đơn vị = 1 mét; luôn Apply Rotation & Scale trước khi xuất; bắt buộc `dispose()` tài nguyên GPU WebGL khi hủy scene.
