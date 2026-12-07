# 01 — Project Brief

## 1. Lexigraph là gì?

Lexigraph là một ứng dụng web tạo mạng lưới tri thức từ vựng tiếng Anh–Việt. Người học có thể khám phá từ, nghĩa, sắc thái, quan hệ hình thái và các nhóm ngữ nghĩa bằng một bản đồ tương tác.

Đây không phải một danh sách từ vựng có thêm đường nối trang trí. Mỗi kết nối phải có ý nghĩa ngôn ngữ học rõ ràng; nhóm (Cluster) phải đại diện cho một thuộc tính hoặc phạm trù có thể giải thích.

## 2. Mục tiêu chính

- Biến dữ liệu Anki hiện có thành một mạng lưới có cấu trúc.
- Tách một từ đa nghĩa thành các Sense Node độc lập.
- Thể hiện quan hệ giữa các Sense Node và quan hệ hình thái giữa các từ.
- Tự động phát hiện và tổ chức các Cluster theo thuộc tính chung.
- Cho phép người dùng kiểm tra, sửa và quản lý kết quả AI.
- Giữ dữ liệu gốc, dữ liệu AI và chỉnh sửa thủ công tách biệt, có thể truy vết.

## 3. Nguyên tắc sản phẩm

1. **Không suy diễn quan hệ theo tính bắc cầu.** Nếu A gần nghĩa B và B gần nghĩa C, không tự động kết luận A gần nghĩa C.
2. **Cluster không phải Bond.** Cùng Cluster không có nghĩa hai thành viên có một Similarity Bond trực tiếp.
3. **Tách Strength và Confidence.** Strength biểu thị độ gần về nghĩa; Confidence biểu thị mức chắc chắn của hệ thống rằng phân loại đó đúng.
4. **Bảo toàn dữ liệu.** Thay đổi cấu trúc Cluster không được xóa Word, Sense hoặc Bond.
5. **Có bằng chứng.** Đặc biệt, Wordform Bond cần bằng chứng từ nguyên; trùng chuỗi ký tự không đủ.
6. **AI không được tự quyết định những điểm người dùng chưa chốt.** Đánh dấu là open question và đề xuất phương án.
7. **Thay đổi nhỏ, có thể kiểm tra và hoàn tác.** Không rewrite toàn bộ dự án nếu không có lý do kỹ thuật cụ thể.

## 4. Phạm vi giao diện

- Bản đồ mạng lưới có thể zoom, pan, chọn node và làm nổi bật quan hệ.
- Khi chọn node, mở **Floating Panel** nằm trên bản đồ; panel không làm thay đổi kích thước vùng bản đồ.
- Trên thiết bị di động, panel có thể chuyển thành Bottom Sheet.
- Panel hiển thị thông tin từ, các Sense, Bond và Cluster liên quan.
- Chọn một Sense khác của cùng Word Profile sẽ điều hướng tới vị trí node tương ứng trên bản đồ.
- Search cần hỗ trợ tiếng Anh, nghĩa tiếng Việt, POS và loại mục từ.

## 5. Không nằm trong phạm vi mặc định

Không tự thêm các hệ thống gamification, tài khoản xã hội, flashcard scheduler, AI chat tutor hoặc tính năng không được yêu cầu. Có thể đề xuất riêng, nhưng không tự triển khai.
