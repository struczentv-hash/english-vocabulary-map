# 03 — Product Design Decisions

Tài liệu này ghi lại các quyết định đã được người dùng thống nhất trong quá trình thiết kế. Đây là yêu cầu sản phẩm, không phải mô tả những gì source code hiện tại đã triển khai.

## 1. Các thực thể chính

- **Word Profile:** hồ sơ của một từ/biểu thức từ vựng.
- **Sense Node:** một nghĩa cụ thể của Word Profile, là node riêng trên bản đồ.
- **Bond:** quan hệ trực tiếp giữa hai endpoint.
- **Cluster:** nhóm các Sense Node chia sẻ thuộc tính có ý nghĩa. Cluster không phải Bond.

## 2. Word Profile và Sense Node

- Các nghĩa khác nhau của từ đa nghĩa phải được tách thành các Sense Node riêng.
- Ví dụ `bright`: một Sense Node mang nghĩa “sáng”, một Sense Node mang nghĩa “thông minh”.
- Mỗi Sense Node nằm gần cluster ngữ nghĩa phù hợp với nghĩa đó.
- Các Sense Node thuộc cùng một Word Profile có **Same Word Connection** đặc biệt.
- Same Word Connection không phải Similarity/Antonym/Cluster Bond; không cần Strength hoặc Confidence.
- Khi mở một Sense Node, Floating Panel hiển thị toàn bộ senses của Word Profile và làm nổi bật sense đang chọn.
- Người dùng có thể chọn sense khác; ứng dụng điều hướng tới node tương ứng.
- Meaning Similarity, Antonym và Cluster membership hoạt động ở cấp Sense Node.
- Wordform Bond hoạt động ở cấp Word Profile/Word, không phải cấp Sense.

## 3. Bond chung

- Bond là một record duy nhất nối hai endpoint; không lưu hai bản A→B và B→A.
- Endpoint `source` và `target` chỉ là định danh hai đầu, không mặc định biểu thị hướng.
- Bond có thể chứa sub-attributes có hướng. Mỗi thuộc tính hướng phải chỉ rõ `from` và `to`.
- Thuộc tính đối xứng (ví dụ Similarity Strength) không cần hướng.
- Không suy ra Bond A–C chỉ vì có A–B và B–C.
- Bond có Confidence riêng. Confidence đánh giá độ chắc chắn của phân loại Bond, không phải Strength.

## 4. Wordform Bond

- Chỉ áp dụng cho **singular words**. Phrase, idiom, collocation và các mục nhiều từ không có Wordform Bond.
- Root phải thực sự cùng nguồn gốc từ nguyên; giống chuỗi ký tự không đủ.
- Người dùng chọn cách đếm affix theo **số affix khác biệt cần thêm/bỏ để biến đổi từ này thành từ kia**, không đếm tất cả affix có trong mỗi từ.
- Phân loại theo thứ tự ưu tiên:
  1. Level 4: inflectional forms, kể cả regular và irregular.
  2. Level 3: base word và dạng có đúng một derivational affix khác biệt.
  3. Level 2: cùng root nhưng cần nhiều affix khác biệt.
  4. Level 1: cùng etymological root, nhưng không thuộc các level cụ thể hơn.
  5. Level 0: không liên quan.
- Ví dụ đã thảo luận:
  - `use` – `reuse`: Level 3 (`re-`).
  - `predict` – `unpredictable`: Level 2 (`un-`, `-able`).
  - `unpredictable` – `unpredictability`: Level 3 (`-ity`).
  - `predict` – `unpredictability`: Level 2 (nhiều affix khác biệt).
  - `animate` – `animation`: Level 3.
  - `child` – `children`, `interesting` – `interested`, `go` – `went`: Level 4.
  - `demoralize` – `morality`: một quan hệ dựa trên root chung, không tạo nhiều Bond trùng lặp.
- Bằng chứng từ nguyên phải được AI tự truy xuất khi có thể; không được dùng string matching làm bằng chứng cuối cùng.

## 5. Meaning Bond

- Meaning Bond tập trung vào **Similarity** và **Antonym**.
- Similarity gồm synonym và near-synonym, tập trung vào mức độ gần nghĩa và khác biệt về sắc thái.
- Similarity Strength là mức gần nghĩa, không phải confidence.
- Ví dụ `frustrated` – `angry` được ước lượng là similarity thấp (khoảng 20/100) vì chỉ giao nhau một phần về cảm xúc, không đồng nghĩa.
- Các sắc thái có thể có nhiều chiều: intensity, formality/register, emotional tone, context, connotation, specificity.
- Sub-attributes có hướng phải ghi rõ chiều so sánh.
- Người dùng chọn **Antonym Mode**:
  - Tắt: hiển thị Similarity Bonds thông thường.
  - Bật: ẩn các Similarity Bonds và chỉ hiển thị Antonym Bonds.
- Antonym Bond có `strength = 0` theo quyết định hiện tại. Không diễn giải số 0 này thành “không có quan hệ”. Cách hiển thị và ý nghĩa mở rộng của trường này chưa cần tự suy diễn.

## 6. Cluster

- Topic Bond bị loại bỏ. Không tạo Topic Bond.
- Cluster thay thế vai trò gom nhóm theo chủ đề/thuộc tính; topic vẫn có thể là một loại thuộc tính dùng để phát hiện Cluster.
- Cluster không phải Bond; cùng Cluster không chứng minh hai node có Similarity Bond.
- Chọn mô hình **Hybrid Cluster**: Main Cluster tương đối ổn định; Subcluster linh hoạt.
- Hierarchy không giới hạn số tầng. AI chỉ tạo tầng mới khi cần thiết.
- Cluster có thể được tạo ở bất kỳ cấp nào, kể cả root-level Main Cluster; gán Parent nếu phù hợp, nếu không thì là root.
- Parent–child dựa trên quan hệ bao hàm. Ví dụ Emotion → Negative Emotion → Anger.
- Một Sense Node có thể thuộc nhiều Cluster ở các nhánh khác nhau, nếu mỗi membership có lý do ngữ nghĩa/thuộc tính rõ ràng.
- AI tự động tạo Cluster khi phát hiện thuộc tính/nhóm có ý nghĩa với ít nhất **4 matching Sense Nodes**.
- Ngưỡng tối thiểu 4 áp dụng cho cả Main Cluster và Subcluster.
- Cluster đã được tạo không tự biến mất khi số thành viên giảm xuống dưới 4.
- AI có thể tự động merge cluster trùng lặp, split cluster không đồng nhất, di chuyển membership và điều chỉnh hierarchy.
- Các thao tác Cluster không được xóa Sense Nodes, Word Profiles, Meaning Bonds hoặc Wordform Bonds.
- AI phải xem xét Similarity Bonds, Topic và các thuộc tính khác; không chỉ dựa vào Similarity.
- Không tạo Cross-cluster Bond.

## 7. Confidence và duyệt Bond

- Người dùng chọn phương án Confidence-based.
- Confidence được đánh giá cho từng Bond, không phải toàn cặp từ chung chung.
- Multi-criteria evaluation được chọn thay cho một tiêu chí duy nhất.
- Các tiêu chí nền:
  - Linguistic Evidence
  - Classification Clarity
  - Sense Alignment
  - Ambiguity Control
- Tầm quan trọng/trọng số phải thay đổi theo loại Bond.
- Evidence Gate: confidence cao không đủ để tự động chấp nhận nếu thiếu bằng chứng bắt buộc.
- Ví dụ: Wordform Bond cần bằng chứng từ nguyên đáng tin cậy.
- High-confidence Bond được tự động đưa vào graph chính khi qua Evidence Gate.
- Low-confidence Bond đi vào Pending Bonds, không hiển thị như quan hệ đã xác nhận.
- AI cần tự tìm definitions, usage examples, etymology và nguồn bằng chứng phù hợp thay vì yêu cầu người dùng cung cấp.
- Trạng thái bằng chứng được đề xuất: `Verified`, `AI-supported`, `Insufficient`, `Conflicting`.
- Ngưỡng số cụ thể, công thức tổng hợp và cách hiệu chuẩn Confidence **chưa được quyết định**.
- Confidence không được tuyên bố là xác suất đã hiệu chuẩn nếu chưa có kiểm định.

## 8. Giao diện node

- Chọn **Floating Panel**, không phải sidebar cố định.
- Panel nổi trên bản đồ và không resize map.
- Trên mobile có thể chuyển thành Bottom Sheet.
- Khi chọn node: highlight node và Bond trực tiếp; làm mờ node không liên quan; mở panel; cho phép điều hướng qua related nodes; giữ nguyên zoom/viewport trừ khi người dùng yêu cầu điều hướng.
