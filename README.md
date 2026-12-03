# Quản lý nhà trọ

Bài tập lớn cuối kỳ môn **Lập trình Web** — **Đề 4: Quản lý nhà trọ**.  
Ứng dụng web quản lý dãy trọ, phòng trọ, hợp đồng thuê, chỉ số điện nước, hóa đơn, yêu cầu sửa chữa và thống kê doanh thu với 3 vai trò: **Khách vãng lai**, **Người thuê (`tenant`)** và **Chủ trọ (`owner`)**.

---

## Tính năng chính

- **Khách vãng lai**: Xem danh sách phòng trống, lọc theo giá & diện tích, phân trang phía server, xem chi tiết phòng/đơn giá điện nước và gửi form liên hệ.
- **Người thuê (`tenant`)**: Đăng ký/đăng nhập, xem thông tin phòng & hợp đồng đang hiệu lực, xem danh sách & chi tiết hóa đơn của chính mình (chặn truy cập hóa đơn phòng khác bằng `403`, ẩn hóa đơn nháp bằng `404`), gửi yêu cầu sửa chữa kèm ảnh (Cloudinary) và theo dõi tiến độ xử lý.
- **Chủ trọ (`owner`)**:
  - Quản lý dãy trọ, phòng trọ (CRUD, chặn xóa khi còn phòng/hợp đồng hiệu lực `409`), lập & kết thúc hợp đồng (tự động đổi trạng thái phòng), xem danh sách liên hệ khách.
  - Nhập chỉ số điện nước hàng loạt có validate từng dòng, tự động tính tiền & lưu snapshot đơn giá ở server, quản lý vòng đời hóa đơn (`Nháp → Đã phát hành → Đã thu tiền`), in/xuất hóa đơn.
  - Xử lý yêu cầu sửa chữa (`Mới → Đang xử lý → Xong`).
  - Dashboard thống kê số phòng theo trạng thái, danh sách phòng đang nợ và biểu đồ doanh thu 12 tháng bằng MongoDB Aggregation Pipeline.
- **Trải nghiệm chung**: Chế độ giao diện Sáng/Tối (Dark Mode), responsive trên màn hình di động (`320px+`).

---

## Công nghệ sử dụng

- **Frontend**: React 19, Vite, React Router v7, Redux Toolkit, Tailwind CSS v4.
- **Backend**: Node.js, Express 5, MongoDB & Mongoose (Aggregation Pipeline).
- **Xác thực & Lưu trữ**: JWT (`jsonwebtoken`), `bcryptjs`, Multer + Cloudinary.

---

## Cấu trúc dự án & Tài liệu

```text
114_LTW_CuoiKy/
├── client/
├── server/
└── docs/
    ├── schema.md
    └── notes.md
```

- Thiết kế CSDL & danh sách API: [docs/schema.md](docs/schema.md)
- Ghi chú kỹ thuật & luồng xử lý: [docs/notes.md](docs/notes.md)

---

## Yêu cầu môi trường
- Node.js >= 20.19 và npm
- MongoDB (cài cục bộ hoặc MongoDB Atlas)
- Tài khoản Cloudinary (chỉ cần để gửi ảnh yêu cầu sửa chữa; các chức năng khác chạy bình thường nếu thiếu)

---

## Hướng dẫn cài đặt & chạy cục bộ

### Bước 1: Clone dự án
```bash
git clone https://github.com/thuyppptit-coder/114_LTW_CuoiKy.git
cd 114_LTW_CuoiKy
```

### Bước 2: Cài đặt & cấu hình Backend (`server/`)
```bash
cd server
npm install --legacy-peer-deps
cp .env.example .env
```

Điền các biến môi trường trong `server/.env`:

| Biến | Mô tả | Ví dụ |
|---|---|---|
| `PORT` | Cổng chạy backend | `5000` |
| `MONGO_URI` | Chuỗi kết nối MongoDB / MongoDB Atlas | `mongodb://localhost:27017/nha_tro` |
| `JWT_SECRET` | Chuỗi bí mật ký JWT | `chuoi_bi_mat_ngau_nhien` |
| `JWT_EXPIRES_IN` | Thời hạn token JWT | `1d` |
| `CLIENT_URL` | Địa chỉ frontend được phép CORS | `http://localhost:5173` |
| `CLOUDINARY_CLOUD_NAME` | Cloud name trên Cloudinary | `your_cloud_name` |
| `CLOUDINARY_API_KEY` | API key trên Cloudinary | `your_api_key` |
| `CLOUDINARY_API_SECRET` | API secret trên Cloudinary | `your_api_secret` |

### Bước 3: Nạp dữ liệu mẫu & khởi chạy Server
Chạy trong thư mục `server/` (script xóa dữ liệu cũ trong DB để nạp lại 4 tài khoản, 2 dãy trọ, 7 phòng, 3 hợp đồng, 4 yêu cầu sửa chữa, 3 liên hệ và 12 hóa đơn 6 tháng):
```bash
npm run seed
npm run dev
```
Server chạy mặc định tại `http://localhost:5000` (kiểm tra tại `http://localhost:5000/api/health`).

### Bước 4: Cài đặt & khởi chạy Frontend (`client/`)
```bash
cd client
npm install
cp .env.example .env
npm run dev
```
Mặc định `client/.env` sử dụng `VITE_API_URL=http://localhost:5000/api`.  
Truy cập ứng dụng tại **`http://localhost:5173`**.

---

## Tài khoản demo

| Vai trò | Email | Mật khẩu | Ghi chú |
|---|---|---|---|
| Chủ trọ (`owner`) | `owner@demo.com` | `123456` | Quản lý toàn bộ dãy trọ, phòng, hợp đồng, hóa đơn, sửa chữa, thống kê |
| Người thuê (`tenant`) | `tenant1@demo.com` | `123456` | Đang thuê phòng `A101` |
| Người thuê (`tenant`) | `tenant2@demo.com` | `123456` | Đang thuê phòng `A102` |
| Người thuê (`tenant`) | `tenant3@demo.com` | `123456` | Hợp đồng cũ phòng `B102` (đã kết thúc) |

---

## Thành viên & Phân công

| Thành viên | MSSV | Mảng phụ trách |
|---|---|---|
| Phạm Phương Thúy | B25DCCC215 | — Nền tảng, xác thực & phân quyền (JWT/bcrypt), phía người thuê (phòng/hợp đồng, hóa đơn `403`), yêu cầu sửa chữa (Multer + Cloudinary), component dùng chung & custom hook (`useFetch`, `useLocalStorage`) |
| Tống Thị Vân Anh | B24DCCC027 | — Quản lý dãy trọ, phòng trọ, hợp đồng, liên hệ khách vãng lai, Redux Toolkit & custom hook (`useDebounce`) |
| Đặng Phương Thúy | B25DCCC216 | — Nhập chỉ số điện nước hàng loạt, hóa đơn & in hóa đơn, Dashboard & biểu đồ doanh thu (Aggregation Pipeline) |
