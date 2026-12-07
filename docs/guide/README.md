# Lexigraph — Guide Pack

**Mục đích:** giúp Claude Code (và người phát triển) hiểu đúng source code hiện tại, sản phẩm Lexigraph mà người dùng muốn xây dựng, các quyết định thiết kế đã chốt và quy trình triển khai an toàn.

## Thứ tự đọc bắt buộc

1. `01_PROJECT_BRIEF.md` — mục tiêu sản phẩm và nguyên tắc.
2. `02_CURRENT_CODEBASE_AUDIT.md` — source code hiện tại thực sự có gì.
3. `03_PRODUCT_DESIGN_DECISIONS.md` — các quyết định thiết kế đã thống nhất.
4. `04_TARGET_DATA_MODEL.md` — mô hình dữ liệu mục tiêu và quy tắc quan hệ.
5. `05_ENGINE_SPECIFICATION.md` — Wordform, Meaning, Cluster và confidence.
6. `06_IMPLEMENTATION_ROADMAP.md` — thứ tự triển khai và tiêu chí nghiệm thu.
7. `CLAUDE.md` — chỉ dẫn làm việc dành cho Claude Code.

## Phân biệt ba loại thông tin

- **Hiện trạng (Current):** xác nhận từ source code ZIP được cung cấp ngày 07-12-2026.
- **Đã chốt (Decided):** quyết định thiết kế người dùng đã đồng ý trong quá trình thảo luận.
- **Đề xuất / chưa chốt (Open):** hướng triển khai cần được phân tích, không được tự ý biến thành yêu cầu đã duyệt.

## Cách dùng

Đặt toàn bộ thư mục guide này ở root của repository `english-vocabulary-map`. Giữ nguyên source code hiện tại. Mở Claude Code tại root repository và yêu cầu nó đọc `CLAUDE.md` cùng toàn bộ guide trước khi đề xuất hoặc sửa code.

**Không yêu cầu Claude triển khai toàn bộ ngay lập tức.** Giai đoạn đầu chỉ audit, đối chiếu và đề xuất kế hoạch có kiểm chứng.
