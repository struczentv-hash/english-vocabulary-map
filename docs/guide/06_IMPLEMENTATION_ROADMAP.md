# 06 — Implementation Roadmap

## Nguyên tắc

Không triển khai tất cả trong một lần. Trước mỗi giai đoạn, audit phụ thuộc và dữ liệu; sau mỗi giai đoạn chạy kiểm tra. Giữ nguyên source data và có thể rollback.

## Phase 0 — Baseline & backup

1. Xác nhận branch, commit và working tree.
2. Cài dependencies theo lockfile.
3. Chạy build, typecheck, lint, format check và tests hiện có.
4. Ghi lại lỗi có sẵn trước khi sửa.
5. Tạo backup/tag/branch baseline.
6. Không chạy import script nếu chưa xác nhận tác động lên generated JSON.

**Acceptance:** Có báo cáo baseline, không mất dữ liệu, xác định được lệnh kiểm tra thực tế.

## Phase 1 — Architecture map

1. Trace đường đi từ TSV → annotations/relationships → generated JSON → `vocab.ts` → graph.
2. Liệt kê toàn bộ consumers của `Entry`, `Relationship`, `Category`.
3. Xác định nơi layout, filters và graph phụ thuộc vào schema hiện tại.
4. Xác định cách lưu dữ liệu lâu dài và Netlify integration thực sự có sẵn.
5. Viết migration plan, chưa sửa mô hình.

**Acceptance:** Có sơ đồ phụ thuộc và mapping cũ → mới, các trường hợp không thể tự động map được nêu rõ.

## Phase 2 — Target schema & migration prototype

1. Thiết kế TypeScript schemas và validation.
2. Tạo migration prototype trên bản copy dữ liệu.
3. Bảo toàn raw Anki deck và AI annotation.
4. Đề xuất cách chia Entry thành Word Profile/Sense Nodes.
5. Đưa các quan hệ không chắc chắn vào review/pending.
6. So sánh counts, IDs, meanings và data loss.

**Acceptance:** Migration lặp lại được, có report các bản ghi chuyển đổi/không chuyển đổi, không phá dữ liệu gốc.

## Phase 3 — Bond engines

1. Xây Wordform candidate generation và evidence verification.
2. Xây Similarity và Antonym riêng biệt.
3. Xây multi-criteria confidence evaluation và Evidence Gate.
4. Xây Pending Bond workflow/data state.
5. Thêm tests cho precedence, duplicate prevention, endpoint normalization và directionality.

**Acceptance:** Test cases đã duyệt chạy đúng; không có false-positive từ substring matching; confidence và strength độc lập.

## Phase 4 — Cluster Engine

1. Attribute extraction trên Sense Nodes.
2. Attribute normalization và evidence/reason.
3. Cluster formation với ngưỡng ≥4.
4. Unlimited hierarchy và root clusters.
5. Multi-cluster membership.
6. Merge/split/move với bảo toàn tham chiếu.
7. Persistence khi member count giảm dưới 4.

**Acceptance:** Không tạo Cluster từ quan hệ lỏng lẻo; mỗi membership có reason; merge/split không xóa node hoặc Bond.

## Phase 5 — Graph & interaction

1. Mount graph vào home route.
2. Tích hợp Sense Nodes và các loại edge.
3. Thể hiện Cluster membership/hierarchy.
4. Implement Floating Panel; mobile Bottom Sheet.
5. Same Word Connection và điều hướng giữa senses.
6. Antonym Mode toggle.
7. Search/filter, zoom/pan, loading/empty/error states.

**Acceptance:** Người dùng có thể khám phá và chuyển giữa nodes; panel không làm resize map; Antonym Mode đúng quy tắc.

## Phase 6 — Editing & persistence

1. CRUD Word Profile/Sense Node.
2. Review Pending Bonds.
3. Manual correction/rejection.
4. Cluster management.
5. Persistence server-side.
6. Audit log/versioning và backup.

**Acceptance:** Chỉnh sửa thủ công không bị AI regeneration ghi đè; thao tác có thể truy vết và khôi phục.

## Phase 7 — Import & deployment

1. Upload TSV/CSV trước; .apkg chỉ khi parser đã được kiểm chứng.
2. Validate và preview import.
3. Detect duplicates và mapping tags/POS/type.
4. Regenerate annotations/bonds có kiểm soát.
5. Deploy qua GitHub → Netlify.
6. Test production và rollback.

**Acceptance:** Import không xóa dữ liệu đã chỉnh sửa; deployment có thể rollback; secrets không nằm trong client bundle.

## Definition of Done cho mọi PR

- Có mô tả mục tiêu và phạm vi.
- Có tests cho logic mới hoặc giải thích vì sao không cần.
- Build/typecheck/lint/tests liên quan chạy thành công.
- Không thay đổi ngoài phạm vi.
- Không xóa dữ liệu hoặc thay schema âm thầm.
- Có migration/rollback khi thay đổi dữ liệu.
- Ghi rõ những gì chưa làm và rủi ro còn lại.
