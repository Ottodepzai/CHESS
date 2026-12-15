# ChessHv3 Studio — Phân Tích Đa Engine & Game Review

Ứng dụng phân tích cờ vua chuyên sâu chạy trực tiếp trên trình duyệt bằng **WebAssembly & Web Worker**, phục vụ **phân tích sau ván đấu (Post-Game Review), nghiên cứu sách khai cuộc và đối luyện cùng Bot theo mức Elo**.

## Tính năng chính

- **Phân tích Đa Engine (Local Web Worker)**:
  - **Stockfish 19 NNUE (WASM)** — Engine WebAssembly mạng nơ-ron NNUE tốc độ cao (~3190 Elo).
  - **Stockfish 19 Classic (ASM.js)** — Phiên bản JavaScript thuần tương thích mọi trình duyệt.
  - **Wukong Tactical JS** & **Human-Style Coach** — Engine chiến thuật & đánh giá thế trận tích hợp sẵn.
  - Hỗ trợ **Multi-PV (1–5 nhánh)** với 5 màu mũi tên tùy chỉnh trực tiếp trên bàn cờ và thanh **Evaluation Bar** thời gian thực.
- **Chấm điểm Game Review 9 cấp độ**:
  - Phân loại từng nước đi: *Brilliant (`!!`)*, *Great (`!`)*, *Best (`★`)*, *Excellent (`✦`)*, *Good (`✓`)*, *Book (`📖`)*, *Inaccuracy (`?!`)*, *Mistake (`?`)*, *Blunder (`??`)* kèm huy hiệu SVG trên bàn cờ và lời giải thích huấn luyện.
  - Tính **Accuracy (%)**, ước tính **Performance Elo** cho cả Trắng & Đen, cùng biểu đồ xác suất thắng tương tác.
- **Nhập PGN / FEN & Kết nối API Lịch sử ván đấu công khai**:
  - Nạp biên bản **PGN**, chuỗi **FEN**, bộ ván đấu kinh điển mẫu (*Morphy, Fischer, Kasparov*), hoặc tải các **ván đấu đã kết thúc** qua API công khai của **Lichess.org** và **Chess.com**.
- **Sách khai cuộc (Opening Book Explorer) & Đấu tập với Bot**:
  - Nhận diện mã **ECO** và gợi ý khai cuộc theo 5 phong cách (*Grandmaster, Fischer, Tal, Karpov, Gambit*).
  - Đấu tập trực tiếp với Engine theo mức Elo tùy chỉnh (`700 – 3000`) và chạy Game Review ngay sau khi kết thúc ván.
- **Lưu & Xuất cấu hình JSON (`Load / Export Config`)**.

## Khởi chạy dự án

```bash
npm install
npm run dev
```

Build bản production:

```bash
npm run build
```
