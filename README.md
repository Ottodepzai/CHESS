# ChessHv3 Studio — Phân Tích Đa Engine, Game Review & Microsoft Edge Extension

Ứng dụng phân tích cờ vua chuyên sâu chạy bằng **Stockfish 19 WebAssembly & Web Worker**, hỗ trợ chạy song song dưới dạng **Web App** và **Tiện ích mở rộng Microsoft Edge / Chromium (Manifest V3)** phục vụ **phân tích sau ván đấu (Post-Game Review), nghiên cứu sách khai cuộc và đối luyện cùng Bot theo Elo**.

> **Lưu ý Fair-Play:** Tiện ích tuân thủ nguyên tắc Fair-Play — chỉ tải và phân tích các **ván đấu đã kết thúc** thông qua API công khai chính thức của Chess.com (`api.chess.com/pub/*`) & Lichess (`lichess.org/api/*`), hoàn toàn không can thiệp hay chèn gợi ý vào các ván đấu trực tuyến đang diễn ra.

## Cách gắn vào Microsoft Edge (`edge://extensions`)

1. Tải gói **`chesshv3-edge-extension.zip`** trực tiếp từ mục **Edge Extension & Tùy chỉnh → GUIDE** trên giao diện ứng dụng (hoặc build local bằng lệnh `npm run build:extension` để lấy thư mục `dist/`).
2. Mở trình duyệt **Microsoft Edge**, truy cập `edge://extensions` và bật **Developer mode (Chế độ nhà phát triển)**.
3. Nhấn **Load unpacked (Tải tiện ích đã giải nén)** và chọn thư mục vừa giải nén (hoặc thư mục `dist/`).
4. Ghim biểu tượng **ChessHv3 Studio** lên thanh công cụ Edge để mở **Popup điều khiển nhanh**, **Thanh bên (Edge Side Panel)** hoặc **Bảng Tùy Chỉnh (`GUIDE | SETTINGS | LOAD | EXPORT`)** bất cứ lúc nào!

## Tính năng chính

- **Phân tích Đa Engine (Local Web Worker)**:
  - **Stockfish 19 NNUE (WASM)** (~3190 Elo), **Stockfish 19 Classic (ASM.js)**, **Wukong Tactical JS** & **Human-Style Coach**.
  - Hỗ trợ **Multi-PV (1–5 nhánh)** với 5 màu mũi tên tùy chỉnh trực tiếp trên bàn cờ và thanh **Evaluation Bar**.
- **Chấm điểm Game Review 9 cấp độ**:
  - Phân loại từng nước đi: *Brilliant (`!!`)*, *Great (`!`)*, *Best (`★`)*, *Excellent (`✦`)*, *Good (`✓`)*, *Book (`📖`)*, *Inaccuracy (`?!`)*, *Mistake (`?`)*, *Blunder (`??`)* kèm huy hiệu SVG trên bàn cờ, **Accuracy (%)**, **Performance Elo** và biểu đồ xác suất thắng.
- **Bảng Tùy Chỉnh Trung Tâm (`GUIDE | SETTINGS | LOAD | EXPORT`)**:
  - Mở ra chỉnh sửa bất cứ lúc nào từ thanh công cụ Edge hoặc giao diện chính; đồng bộ cấu hình thời gian thực qua `chrome.storage.local` và hỗ trợ nhập/xuất JSON.

## Khởi chạy & Đóng gói

```bash
npm install
npm run dev
npm run build:extension
```
