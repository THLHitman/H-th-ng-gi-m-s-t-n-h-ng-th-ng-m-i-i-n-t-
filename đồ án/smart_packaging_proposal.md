# ĐỀ XUẤT CHỨC NĂNG GIÁM SÁT ĐÓNG GÓI BẰNG CAMERA THỰC TẾ CHO ĐƠN HÀNG TMĐT
*(Tài liệu bổ sung nội dung cho Đồ án tốt nghiệp)*

## 1. Đặt vấn đề và Sự cần thiết của Chức năng

Trong chuỗi cung ứng Thương mại điện tử (TMĐT), tranh chấp giữa khách hàng và đơn vị vận chuyển/người bán về việc **giao thiếu hàng**, **giao sai hàng**, hoặc **hàng hóa bị tráo đổi** xảy ra rất phổ biến. 

Để giải quyết triệt để vấn đề này, hệ thống cần cung cấp một cơ chế **giám sát đóng gói minh bạch**:
- **Trạm đóng gói**: Sử dụng Camera thực tế (Webcam) kết nối trực tiếp với giao diện web để ghi hình thực tế quá trình đóng gói và chụp ảnh nhãn vận đơn.
- **Phía Khách hàng (Customer UI)**: Khách hàng khi tra cứu hoặc xem chi tiết đơn hàng của mình sẽ được xem trực tiếp video ghi hình quá trình đóng gói hàng hóa và ảnh chụp nhãn hộp sản phẩm của họ làm bằng chứng xác thực.

---

## 2. Giải pháp Công nghệ Áp dụng

Hệ thống sử dụng các công nghệ Web chuẩn (Web APIs) chạy trực tiếp trên trình duyệt mà không cần cài đặt phần mềm trung gian phức tạp:

1. **Truy cập Camera thực tế (HTML5 getUserMedia API)**:
   - Sử dụng API `navigator.mediaDevices.getUserMedia({ video: true })` để yêu cầu quyền truy cập và hiển thị luồng live-stream từ webcam của máy tính trực tiếp lên giao diện trạm đóng gói.

2. **Ghi hình quá trình đóng gói (MediaRecorder API)**:
   - Khi nhân viên bắt đầu đóng gói, hệ thống sử dụng class `MediaRecorder` của JavaScript để ghi lại luồng luân chuyển video từ camera (định dạng WebM/MP4).
   - Khi hoàn thành đóng gói, video được xuất dưới dạng dữ liệu nhị phân (Blob) và gửi trực tiếp lên server.

3. **Chụp ảnh nhãn vận đơn (Canvas API)**:
   - Sử dụng một thẻ `<canvas>` ẩn để vẽ khung hình hiện tại từ thẻ `<video>` tại thời điểm nhãn vận đơn đã được dán, từ đó tạo ra file ảnh chụp thực tế nhãn thùng hàng (PNG/JPEG).

4. **Tích hợp phía Khách hàng (Client Evidence View)**:
   - Bổ sung trình phát video HTML5 `<video>` và thẻ hiển thị ảnh `<img>` trong trang quản lý đơn hàng của Khách hàng và trang tra cứu đơn hàng công khai, giúp khách hàng tự kiểm chứng gói hàng của mình trước khi nhận.

---

## 3. Sơ đồ quy trình hoạt động (Camera thực tế & Khách hàng xem)

```mermaid
sequenceDiagram
    autonumber
    actor NV as Nhân viên kho
    participant Front as Trạm đóng gói (Vue 3)
    participant Back as Backend PostDB
    actor KH as Khách hàng
    participant TraCuu as Giao diện Khách hàng

    Note over NV, Front: Quá trình đóng gói tại Kho
    NV->>Front: Quét/Nhập mã vận đơn
    Front->>Front: Yêu cầu quyền truy cập Camera & hiển thị Live Stream
    NV->>Front: Bấm "Bắt đầu đóng gói"
    Front->>Front: Kích hoạt MediaRecorder ghi hình video
    NV->>NV: Tiến hành bỏ sản phẩm vào hộp và dán băng keo
    NV->>Front: Bấm "Chụp ảnh nhãn & Hoàn thành"
    Front->>Front: Dừng MediaRecorder, lưu video Blob & chụp snapshot từ thẻ video
    Front->>Back: Gửi FormData chứa file video và ảnh chụp
    Back->>Back: Lưu file vào thư mục static /uploads/
    Back->>Back: Cập nhật cơ sở dữ liệu (đường dẫn video, ảnh, đổi trạng thái đơn)
    Back-->>Front: Trả về kết quả thành công

    Note over KH, TraCuu: Khách hàng kiểm tra bằng chứng
    KH->>TraCuu: Truy cập Chi tiết đơn hàng / Tra cứu mã vận đơn
    TraCuu->>Back: Lấy thông tin chi tiết đơn hàng
    Back-->>TraCuu: Trả về thông tin kèm link video/ảnh đóng gói
    TraCuu->>TraCuu: Hiển thị Video phát lại quá trình đóng gói & Ảnh chụp nhãn hộp
```

---

## 4. Kiến trúc lưu trữ và dữ liệu

### Cập nhật Cơ sở dữ liệu (MySQL)
Bảng `don_hang` được bổ sung các trường sau:
- `hinh_anh_dong_goi` (VARCHAR(255) NULL): Lưu đường dẫn ảnh chụp nhãn hộp lúc đóng gói xong.
- `video_dong_goi` (VARCHAR(255) NULL): Lưu đường dẫn video ghi hình toàn bộ quá trình đóng gói.
- `thoi_gian_dong_goi` (DATETIME NULL): Lưu mốc thời gian hoàn tất đóng gói.

### Các API bổ sung ở Backend (Node.js/Express)
- `POST /api/dong-goi/:ma_van_don/xac-nhan`:
  - Sử dụng thư viện `multer` để nhận file ảnh (`hinh_anh_dong_goi`) và file video (`video_dong_goi`) tải lên từ trình duyệt.
  - Lưu file vào thư mục `/uploads/evidence/`.
  - Cập nhật thông tin vào bảng `don_hang` và tạo 1 dòng lịch sử quét mới với hành động là `DONG_GOI`.

---

## 5. Kế hoạch triển khai mã nguồn

- **Bước 1**: Chạy script cập nhật Database MySQL để thêm các trường lưu trữ file đóng gói.
- **Bước 2**: Viết API backend nhận upload ảnh và video thực tế, xử lý cập nhật trạng thái đơn hàng.
- **Bước 3**: Thiết kế giao diện Trạm đóng gói sử dụng API Camera thực tế của trình duyệt, có nút điều khiển ghi hình và nút chụp ảnh nhãn.
- **Bước 4**: Cập nhật trang chi tiết đơn hàng của Khách hàng (`DonHangDetailView.vue`) và trang tra cứu đơn hàng công khai (`TraCuuDonView.vue`) để hiển thị trình phát video và ảnh đóng gói thực tế.
