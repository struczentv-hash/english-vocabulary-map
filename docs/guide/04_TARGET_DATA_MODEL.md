# 04 — Target Data Model

Đây là mô hình đích ở mức khái niệm. Các schema JSON/TypeScript bên dưới là **đề xuất kỹ thuật ban đầu**, chưa phải schema đã được người dùng phê duyệt từng field. Claude Code phải kiểm tra tính phù hợp, trình bày migration và không tự ghi đè dữ liệu cũ.

## 1. Word Profile

Một hồ sơ đại diện cho một lexical item. Chứa dạng từ, dữ liệu deck gốc và thông tin dùng chung.

```ts
interface WordProfile {
  id: string
  canonicalForm: string
  lexicalType: 'word' | 'phrase' | 'phrasal-verb' | 'idiom' | 'collocation' | 'structure'
  sourceEntryIds: string[]
  deckData: {
    front: string
    back: string[]
    tags: string[]
    file: string
  }
  pronunciation?: string
  pos?: string[]
  metadata?: Record<string, unknown>
}
```

Lưu ý: `lexicalType` cần được map cẩn thận từ enum hiện tại. Không tự động coi mọi phrase là collocation hoặc ngược lại.

## 2. Sense Node

```ts
interface SenseNode {
  id: string
  wordProfileId: string
  senseKey: string
  meaningVi: string[]
  definitionEn: string[]
  examples: { en: string; vi?: string }[]
  context?: string
  notes?: { label: string; text: string }[]
  attributes: SenseAttribute[]
}

interface SenseAttribute {
  dimension: string
  value: string
  normalizedValue?: string
  evidence?: EvidenceRef[]
  confidence?: number
}
```

Một Word Profile có thể có một hoặc nhiều Sense Nodes. Không gộp senses chỉ vì chúng có cùng cách viết.

## 3. Bond

Dùng một record cho một cặp endpoint. Chuẩn hóa thứ tự endpoint để tránh duplicate. Thuộc tính có hướng phải giữ rõ chiều.

```ts
type BondType = 'wordform' | 'similarity' | 'antonym'

interface Bond {
  id: string
  endpointA: string
  endpointB: string
  type: BondType
  confidence: number
  evidenceStatus: 'verified' | 'ai-supported' | 'insufficient' | 'conflicting'
  evidence: EvidenceRef[]
  directionalAttributes?: {
    from: string
    to: string
    relation: string
    value?: string | number
  }[]
  status: 'accepted' | 'pending' | 'rejected'
}
```

Đây là skeleton khái niệm. Cần phân biệt endpoint ID của Word Profile với endpoint ID của Sense Node theo Bond type.

### Wordform extension

```ts
interface WordformBond extends Bond {
  type: 'wordform'
  wordA: string
  wordB: string
  level: 0 | 1 | 2 | 3 | 4
  sharedRoot?: string
  affixesAdded?: string[]
  affixesRemoved?: string[]
}
```

### Similarity extension

```ts
interface SimilarityBond extends Bond {
  type: 'similarity'
  senseA: string
  senseB: string
  strength: number // 0–100
  nuance: {
    dimension: string
    from: string
    to: string
  }[]
}
```

### Antonym extension

```ts
interface AntonymBond extends Bond {
  type: 'antonym'
  senseA: string
  senseB: string
  strength: 0
  subtype?: string
}
```

Người dùng đã chốt Antonym Strength = 0 trong thiết kế hiện tại. Không dùng field này để suy ra mức Confidence.

## 4. Same Word Connection

Đây là quan hệ cấu trúc đặc biệt giữa Sense Nodes cùng Word Profile, không phải Bond thông thường.

```ts
interface SameWordConnection {
  type: 'same-word'
  wordProfileId: string
  senseNodeIds: string[]
}
```

Có thể biểu diễn thành virtual edge lúc render thay vì lưu từng cặp edge; lựa chọn triển khai cần cân nhắc số lượng senses.

## 5. Cluster

```ts
interface Cluster {
  id: string
  name: string
  description?: string
  parentClusterId: string | null
  dimension: string
  definingAttribute: string
  status: 'active' | 'merged' | 'archived'
  createdBy: 'ai' | 'user'
  createdAt: string
  updatedAt: string
}

interface ClusterMembership {
  clusterId: string
  senseNodeId: string
  reason: string
  evidence?: EvidenceRef[]
}
```

- Membership là thực thể riêng, cho phép một Sense Node thuộc nhiều Cluster.
- Cluster hierarchy không giới hạn số tầng.
- Không tự xóa Cluster khi membership count giảm dưới 4.
- Nếu merge, cần giữ redirect/alias từ cluster cũ để không làm hỏng tham chiếu.
- Nếu split, phải tạo các Cluster mới và phân phối lại membership; không xóa Sense/Bond.

## 6. Evidence

```ts
interface EvidenceRef {
  sourceName: string
  sourceType: 'dictionary' | 'etymology' | 'corpus' | 'usage-example' | 'model-knowledge' | 'other'
  url?: string
  excerpt?: string
  accessedAt?: string
  supports: string
}
```

Lưu ý bản quyền: chỉ lưu trích đoạn ngắn cần thiết, metadata nguồn và diễn giải; không sao chép nội dung dài từ từ điển/corpus.

## 7. Pending Bonds

Pending Bond là Bond được lưu nhưng chưa được xem như quan hệ đã xác nhận trong graph. Cần có giao diện review sau này.

- `accepted`: qua confidence policy và Evidence Gate.
- `pending`: cần review hoặc thiếu điều kiện.
- `rejected`: người dùng hoặc quy tắc đã bác bỏ; không tự sinh lại như Bond mới mà không xét quyết định trước đó.

## 8. Migration từ mô hình cũ

Current:
- Entry
- Relationship(category = morphological/semantic/topical)
- AI annotations
- Manual relationship overrides

Target:
- WordProfile
- SenseNode
- WordformBond
- SimilarityBond
- AntonymBond
- SameWordConnection
- Cluster + ClusterMembership
- Evidence + Pending Bond

Không thể map 1:1 mọi Relationship cũ:
- Morphological: cần phân tích lại xem có đúng Wordform Bond, có phải phrase hay không, và có bằng chứng root.
- Semantic: subtype synonym/near-synonym/antonym/related cần được phân loại lại; không tự động biến mọi semantic relation thành Similarity.
- Topical: không chuyển thành Bond; có thể dùng làm thuộc tính đầu vào cho Cluster discovery.
- Các Entry đa nghĩa cần sense splitting; không đoán nghĩa mới nếu dữ liệu nguồn không đủ.

Giữ nguyên raw TSV, annotations và các JSON cũ cho tới khi migration được kiểm thử và đối chiếu.
