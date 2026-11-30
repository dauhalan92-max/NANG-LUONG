# Thử thách năng lượng – Khoa học 4

24 câu hỏi theo Bài 8–13, phục vụ Bài 14. Chọn 4/6/8 câu mỗi vòng hoặc một chủ đề. Ba chế độ: tạo dáng, chạm ô ảo bằng cổ tay, chuột/phím A–D. Giáo viên chuyển câu thủ công. Mỗi câu đúng 10 điểm; mỗi vòng đúng toàn bộ nhận một tinh thể.

## GitHub Pages
1. Đăng nhập github.com, tạo repository public `thu-thach-nang-luong`.
2. Giải nén ZIP, tải **các file bên trong** thư mục lên thư mục gốc repository (index.html, game.js, questions.json, README.md). Commit changes.
3. Settings → Pages → Build and deployment → Deploy from a branch → main / (root) → Save.
4. Mở URL Pages được GitHub hiển thị. Dùng Chrome/Edge, cho phép camera. Cần mạng để tải MediaPipe và mô hình. Không mở index.html bằng file://.

Camera xử lý cục bộ; không lưu hoặc tải ảnh học sinh lên máy chủ. Chỉ một học sinh đứng trong khung, hai tay nhìn rõ, giữ tư thế 1,5 giây, hạ tay giữa các câu. Chạm ô ảo bằng cổ tay (không phải đầu ngón tay). Có thể dùng chuột/phím bất cứ lúc nào. Nếu camera không hoạt động, kiểm tra quyền camera, HTTPS, mạng và thử chế độ chuột.

Sửa nội dung trong questions.json: mỗi dòng là [câu hỏi, [A,B,C,D], chỉ số đáp án đúng 0–3, giải thích]. Giữ 8 câu mỗi nhóm theo thứ tự ánh sáng, âm thanh, nhiệt nếu không sửa logic nhóm.

Bản mẫu chưa kiểm thử webcam trên thiết bị thật. Tinh chỉnh ngưỡng trong hàm pose nếu cần.
