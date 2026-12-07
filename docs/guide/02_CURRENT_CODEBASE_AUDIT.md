# 02 — Current Codebase Audit

**Nguồn kiểm tra:** `english-vocabulary-map-main.zip` do người dùng tải lên ngày 07-12-2026. Đây là mô tả source code tại thời điểm ZIP được tạo, không khẳng định trạng thái deployment hiện tại.

## 1. Stack được khai báo

- TanStack Start
- React 19
- TanStack Router
- Vite 8
- TypeScript 6, strict mode
- Tailwind CSS 4
- shadcn/ui (Radix UI)
- Cytoscape.js và `cytoscape-fcose`
- Netlify, qua `@netlify/vite-plugin-tanstack-start`
- pnpm

Kiểm tra phiên bản chính xác trong `package.json` và lockfile trước khi nâng cấp dependency.

## 2. Các file quan trọng

| File | Vai trò hiện tại |
|---|---|
| `README.md` | Hướng dẫn chạy dự án và mô tả dữ liệu |
| `PLAN.md` | Milestone đã làm và còn thiếu |
| `AGENTS.md` | Quy ước làm việc của agent |
| `data/source/anki-deck.tsv` | Bản export Anki gốc |
| `data/annotations.json` | Lớp chú giải AI |
| `data/relationships.ai.json` | Quan hệ do AI tạo |
| `data/relationships.manual.json` | Quan hệ chỉnh sửa thủ công |
| `scripts/import-vocab.mjs` | Import TSV/CSV/Anki text sang JSON |
| `scripts/layout-graph.mjs` | Tạo layout node ổn định |
| `src/data/entries.json` | Dữ liệu Entry đã import |
| `src/data/relationships.json` | Quan hệ hợp nhất cho ứng dụng |
| `src/data/layout.json` | Tọa độ node |
| `src/lib/vocab.ts` | Data access layer và kiểu dữ liệu |
| `src/components/map/VocabGraph.tsx` | Cytoscape graph component |
| `src/components/map/bits.tsx` | Thành phần hỗ trợ bản đồ |
| `src/routes/index.tsx` | Trang chủ hiện là placeholder |
| `src/routes/__root.tsx` | Root shell, metadata và provider |

## 3. Số liệu dữ liệu đã xác nhận

- `src/data/entries.json`: **393 entries**.
- `src/data/relationships.json`: **325 relationships**.
- Phân bố category trong `PLAN.md` và `src/lib/vocab.ts`:
  - Morphological: 43
  - Semantic: 202
  - Topical: 80
- `data/relationships.manual.json` hiện là mảng rỗng (`[]`).
- `src/data/layout.json` chứa tọa độ được tạo sẵn cho các node.
- `data/annotations.json` là lớp AI riêng, không nhập lẫn vào trường gốc của deck.

## 4. Kiểu dữ liệu hiện tại

`src/lib/vocab.ts` định nghĩa:

### Entry

- `id`, `sourceId`, `term`
- `deck`: `front`, `back`, `tags`, `file`
- `pronunciation`, `context`
- `meaningVi`, `definitionEn`, `examples`, `notes`
- `pos`, `type`, `domains`
- `ai`: `pos`, `posNote`, `type`, `topics`, `spelling`, `note`

### Relationship

- `id`, `source`, `target`
- `category`: `morphological | semantic | topical`
- `subtype`, `confidence`, `explanation`
- `origin`: `ai | manual`

Đây là mô hình cũ, không tương đương với mô hình Word/Sense/Bond/Cluster mục tiêu.

## 5. Graph component hiện tại

`VocabGraph.tsx` đã có Cytoscape graph component với:
- node theo Entry;
- edge theo Relationship;
- network/focus modes;
- độ sâu focus 1 hoặc 2;
- filter category và confidence;
- highlight node/edge;
- zoom API và chọn node;
- node shape theo `VocabType`;
- màu edge theo category cũ.

Tuy nhiên, `src/routes/index.tsx` vẫn hiển thị trang placeholder và chưa mount graph component. Vì vậy không được mô tả ứng dụng hiện tại là đã có bản đồ hoạt động hoàn chỉnh.

## 6. Milestone theo PLAN.md

Hoàn thành:
1. Import Anki deck và script import.
2. AI annotation layer.
3. Phân tích 325 relationships và manual override.
4. Precomputed graph layout.
5. Data module.

Đang làm:
6. Graph component đã viết nhưng chưa mount.

Chưa làm:
7. Detail side panel.
8. Home page bản đồ, search, filters, controls và mobile sheet.
9. In-app management và persistence.
10. Upload TSV/CSV/.apkg trên trình duyệt.

## 7. Rủi ro và điểm cần kiểm tra

- `README.md` mô tả quy trình build dữ liệu; chạy script import có thể ghi đè các JSON sinh ra. Không chạy trước khi backup và hiểu input.
- Không sửa trực tiếp file generated như `src/routeTree.gen.ts`.
- `src/lib/vocab.ts` đang là data access layer duy nhất; thay đổi kiểu dữ liệu cần cập nhật đồng bộ toàn bộ consumer.
- Có sự khác biệt lớn giữa mô hình hiện tại (Entry/Relationship) và mô hình mục tiêu (Word Profile/Sense Node/Bond/Cluster). Cần migration có kiểm soát.
- Kiểm tra `package.json`, `netlify.toml`, tests và build scripts trước khi quyết định cách chạy.
- Không xóa dữ liệu cũ chỉ vì nó không phù hợp mô hình mới. Giữ raw source và tạo migration/rebuild có thể lặp lại.

## 8. Các lệnh dự án được README ghi nhận

```bash
pnpm install
node scripts/import-vocab.mjs
node scripts/layout-graph.mjs
netlify dev --port 8889
```

Không tự chạy import hoặc layout generator trên dữ liệu gốc trước khi sao lưu. Kiểm tra `package.json` để xác nhận các script lint, typecheck, test và build đang có.
