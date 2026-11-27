# Hướng dẫn dành cho Điều hành

## Trang chủ

Trang chủ hiện toàn bộ thông tin trong ngày. Chọn **ngày** ở góc phải header để xem ngày khác.

### Bảng thống kê (4 ô số)

| Ô | Nghĩa |
|---|---|
| **Chờ duyệt** | Số yêu cầu đang chờ bạn xử lý (không lọc ngày — yêu cầu cũ vẫn hiện) |
| **Đã xếp xe** | Số chuyến đã lên lịch trong ngày đang xem |
| **Đang chạy** | Số chuyến đang trên đường |
| **Hoàn thành** | Số chuyến đã kết thúc trong ngày |

### Dải xe

Mỗi thẻ xe hiện:
- **Chấm màu** góc phải: xanh lá = rảnh, xanh dương = đang chạy, cam = đang chờ chạy, xám = không khả dụng
- **Dòng dưới**: chuyến sắp tới hoặc đang chạy của xe đó (giờ + điểm đến)
- Bấm vào thẻ xe → xem chi tiết chuyến

### Danh sách chuyến

Liệt kê tất cả chuyến trong ngày, sắp theo giờ khởi hành.
- Bấm vào chuyến → xem chi tiết / hủy chuyến
- **"Xem tất cả"** → danh sách đầy đủ hơn

### Cảnh báo

Nếu có chuyến **hôm qua** chưa hoàn thành (đang chạy hoặc chưa bắt đầu), banner vàng hiện phía trên cùng. Bấm vào từng dòng để xử lý.

---

## Tab "Tạo chuyến"

Tab này hiện số yêu cầu chờ duyệt. Có **3 cách** tạo chuyến:

---

### Cách 1: Tạo chuyến mới (không cần yêu cầu)

Dùng khi điều hành tự lên lịch chuyến, không có yêu cầu từ nhân viên.

1. Bấm nút **"➕ Tạo chuyến mới"** (nút xanh trên cùng, chỉ hiện khi chưa chọn yêu cầu nào)
2. Chọn **xe**
3. Điền **ngày**, **giờ khởi hành**
4. Điền **điểm xuất phát**, **điểm đến**
5. Ghi chú (không bắt buộc)
6. Bấm **"Xếp xe"**

---

### Cách 2: Tạo chuyến từ yêu cầu

Dùng khi có yêu cầu từ nhân viên. Có thể chọn 1 hoặc nhiều yêu cầu để ghép chung 1 chuyến.

1. Trong danh sách yêu cầu, **bấm vào yêu cầu** để chọn (dấu ✓ xanh hiện góc phải)
   - Chọn **1 yêu cầu** → nút hiện "🚗 Tạo chuyến"
   - Chọn **nhiều yêu cầu** → nút hiện "🚗 Ghép chuyến mới"
2. Bấm nút **"🚗 Tạo chuyến"** hoặc **"🚗 Ghép chuyến mới"**
3. Màn tạo chuyến hiện lên, thông tin từ yêu cầu được điền sẵn:
   - Điểm đi, điểm đến, giờ khởi hành, mục đích
   - Danh sách hành khách (nếu ghép nhiều yêu cầu)
4. Chọn **xe**, kiểm tra lại thông tin
5. Bấm **"Xếp xe & Duyệt"**

> Sau khi tạo chuyến, yêu cầu tự chuyển sang trạng thái **"Đã xếp xe"**.
> Nếu chuyến có tài xế, popup **nhắn tin cho tài xế** hiện lên (xem mục **Nhắn tin cho tài xế** bên dưới).

---

### Cách 3: Gom yêu cầu vào chuyến đã có

Dùng khi đã có chuyến chờ chạy và muốn thêm hành khách vào chuyến đó.

1. **Chọn yêu cầu** cần gom (bấm vào yêu cầu để chọn)
2. Thanh thao tác hiện ở cuối màn hình với 2 nút:
   - **"📋 Gom chuyến"** (xanh lá) — chỉ hiện khi có chuyến đang chờ chạy
   - **"🚗 Tạo chuyến"** (xanh dương)
3. Bấm **"📋 Gom chuyến"**
4. Bảng chọn chuyến hiện lên, gồm:
   - Phía trên: yêu cầu bạn đang chọn (tên nhân viên, lộ trình)
   - Phía dưới: danh sách chuyến đang chờ chạy (giờ, xe, biển số, lộ trình, hành khách hiện tại)
5. Bấm vào chuyến muốn gom
6. Hộp thoại **xác nhận** hiện lên — kiểm tra thông tin chuyến, bấm **"✅ Xác nhận gom"**

> Yêu cầu được gom sẽ chuyển sang **"Đã xếp xe"**, hành khách được thêm vào chuyến.
> Nếu chuyến có tài xế, popup **nhắn tin cho tài xế** hiện lên để thông báo có hành khách thêm.

---

### Từ chối yêu cầu

- Trên mỗi thẻ yêu cầu, bấm nút **"Từ chối"**
- Nhập lý do (người yêu cầu sẽ thấy lý do này)
- Bấm **"Từ chối"** để xác nhận

---

### Mẹo

- **Gợi ý ghép**: yêu cầu cùng điểm đi + điểm đến + giờ gần nhau (trong 30 phút) sẽ hiện nhãn **"Có thể gom"** — tiện để nhận biết nhanh.
- **Bỏ chọn**: bấm **"Bỏ chọn"** trên thanh thao tác, hoặc bấm lại vào yêu cầu đã chọn.
- **Kéo xuống để làm mới** (pull to refresh) trên tab Trang chủ.

---

## Nhắn tin cho tài xế

Có 2 cách nhắn tin cho tài xế:

### Popup tự động sau tạo/gom chuyến

Sau khi **tạo chuyến**, **sửa chuyến**, hoặc **gom yêu cầu** thành công (nếu chuyến có tài xế):

1. Popup hiện **người nhận** (tên tài xế) và **nội dung tin nhắn** soạn sẵn
2. Bộ đếm ngược **6 giây** — sau 6 giây tự mở cửa sổ chat Zalo
3. Hoặc bấm **"Nhắn tin ngay"** để mở chat ngay lập tức

> Popup không thể bỏ qua — đảm bảo tài xế luôn nhận được thông tin chuyến kịp thời.

### Nút chat trên thẻ chuyến

Trên mỗi thẻ chuyến trong danh sách, nếu tài xế đã liên kết Zalo, hiện nút **💬** bên cạnh trạng thái. Bấm để mở chat Zalo trực tiếp với tài xế của chuyến đó.

---

## Tab "Báo cáo"

Xem thống kê KM, số chuyến theo khoảng thời gian. Xuất file Excel để gửi báo cáo.
