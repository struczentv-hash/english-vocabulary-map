# 05 — Engine Specification

## 1. Wordform Engine

### Phạm vi
Chỉ singular words. Không áp dụng cho phrases, idioms, collocations, phrasal verbs hay grammatical structures nhiều từ.

### Root verification
- Cần quan hệ từ nguyên thực sự.
- Không kết luận chung root chỉ dựa trên prefix/suffix hoặc substring.
- AI có thể tạo candidate từ hình thái, nhưng phải tìm bằng chứng từ nguyên trước khi accepted.
- Nếu nguồn mâu thuẫn hoặc thiếu: Pending, không tự xác nhận.

### Classification precedence
1. Level 4 — inflection (regular/irregular).
2. Level 3 — đúng một derivational affix khác biệt.
3. Level 2 — nhiều affix khác biệt.
4. Level 1 — shared etymological root nhưng không thuộc level 2–4.
5. Level 0 — unrelated.

Đếm số affix khác biệt cần thêm/bỏ để chuyển đổi hai từ. Không đếm tổng affix trong từng từ.

### Tránh duplicate
Một cặp Word Profile chỉ có một Wordform Bond cho cùng căn cứ root/biến tố. Không tạo nhiều Bond trùng chỉ vì có thể diễn giải root ở nhiều đoạn.

## 2. Meaning Engine

### Similarity
- Xét quan hệ giữa hai Sense Nodes, không phải hai từ viết giống nhau.
- Strength 0–100 biểu thị độ gần nghĩa.
- Confidence biểu thị mức chắc chắn rằng Similarity Bond là hợp lệ.
- Similarity không phải chỉ là hai từ có một phần chủ đề hoặc cảm xúc chung.
- Phải xem xét sense alignment, nuance, register, intensity, context, connotation và specificity.
- Không tạo Similarity Bond chỉ để thể hiện hai từ đối lập hoặc cùng lĩnh vực.

Ví dụ định hướng: `frustrated` – `angry` có thể có Strength thấp (khoảng 20/100) nếu đang so sánh các sense cụ thể đã nêu. Đây là ví dụ minh họa, không phải giá trị mặc định toàn cặp từ.

### Antonym
- Antonym là loại Bond độc lập, không phải Similarity âm.
- Antonym Mode OFF: hiển thị Similarity.
- Antonym Mode ON: ẩn Similarity và chỉ hiển thị Antonym.
- Antonym Strength hiện được quy định bằng 0; không diễn giải thành absence of relation.

### Directional nuance
Nếu `A` cụ thể hơn `B`, lưu hướng A → B và relation `more_specific`. Không suy ra chiều ngược bằng cách đổi nhãn một cách máy móc nếu quan hệ không đối xứng hoặc phụ thuộc sense.

## 3. Cluster Engine

### Vai trò
Cluster là grouping theo thuộc tính, không phải edge pairwise.

### Attribute discovery
AI phải xem xét nhiều chiều:
- semantic property;
- topic/domain;
- emotional tone;
- intensity;
- context/use case;
- functional/grammatical property;
- các thuộc tính có ý nghĩa khác do AI phát hiện.

Danh sách này là ví dụ về dimension, không phải taxonomy đóng.

### Formation rule đã chốt
- Phát hiện thuộc tính chung có ý nghĩa.
- Có ít nhất 4 matching Sense Nodes mới tạo Cluster.
- Áp dụng ở mọi cấp hierarchy.
- Không tạo Cluster chỉ vì các node liên quan lỏng lẻo; phải nêu rõ defining attribute và lý do membership.
- Cluster đã tạo sẽ tồn tại khi member count giảm dưới 4.

### Hierarchy
- Unlimited depth.
- Parent–child dựa trên inclusion.
- Ví dụ: Emotion → Negative Emotion → Anger.
- Có thể tạo root cluster nếu không có Parent thích hợp.
- Không tạo hierarchy chỉ để trang trí hoặc ép mọi cluster vào một taxonomy duy nhất.

### Multi-membership
Một Sense Node có thể thuộc nhiều Cluster ở các nhánh khác nhau. Mỗi membership cần `reason` cụ thể.

### Merge / Split
AI có thể merge duplicate, split nhóm không đồng nhất, move membership và điều chỉnh parent. Các thao tác phải bảo toàn Word, Sense, Bond và liên kết tham chiếu.

### Không có Cross-cluster Bond
Không tạo quan hệ Bond giữa hai Cluster. Quan hệ cluster chỉ gồm hierarchy và membership.

## 4. Confidence Engine

### Multi-criteria
Đánh giá ít nhất các tiêu chí:
- Linguistic Evidence
- Classification Clarity
- Sense Alignment
- Ambiguity Control

Tiêu chí và trọng số thay đổi theo loại Bond. Ví dụ:
- Wordform: etymological evidence có vai trò bắt buộc.
- Similarity: sense alignment và nuance quan trọng.
- Antonym: classification clarity và sense alignment quan trọng.

### Evidence Gate
Không cho phép confidence cao thay thế bằng chứng bắt buộc. Nếu Wordform thiếu etymological evidence, không auto-accept.

### Workflow
- High confidence + evidence gate passed → accepted.
- Low confidence hoặc evidence gate failed → pending.
- Người dùng có thể review và sửa.

### Chưa chốt
- Ngưỡng số confidence.
- Trọng số từng tiêu chí.
- Công thức tổng hợp.
- Quy trình calibration và đánh giá precision/recall.
- Cách chọn/ưu tiên nguồn từ điển và từ nguyên.

Không tự bịa ngưỡng 0.8/0.9 hay tuyên bố confidence là calibrated probability. Đề xuất cách thử nghiệm bằng tập dữ liệu đã được người dùng đánh giá trước khi chốt.
