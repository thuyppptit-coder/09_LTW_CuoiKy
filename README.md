# Quản lý nhà trọ

Bài tập lớn cuối kỳ môn **Lập trình Web**, **Đề 4: Quản lý nhà trọ**.
Ứng dụng quản lý dãy trọ, phòng, hợp đồng, điện nước, hóa đơn, yêu cầu sửa chữa và doanh thu với 3 vai trò: **Khách**, **Người thuê (`tenant`)**, **Chủ trọ (`owner`)**.

**Link triển khai:** Frontend (Vercel): https://114-ltw-cuoi-ky.vercel.app · Backend (Render): _chưa cập nhật_

## Tính năng

- **Khách:** xem dãy trọ và phòng trống, lọc theo giá, diện tích, dãy, khu vực; xem chi tiết; gửi liên hệ hẹn xem (có thể chọn một phòng cụ thể, không chọn thì hẹn xem chung cả dãy).
- **Người thuê:** đăng ký, đăng nhập, đổi mật khẩu, xóa tài khoản; xem phòng và hợp đồng; xem hóa đơn; gửi yêu cầu sửa chữa kèm ảnh; yêu cầu không gia hạn; thông báo và lịch sử hoạt động.
- **Chủ trọ:** quản lý dãy, phòng, hợp đồng (sửa giá, quyết toán cọc), liên hệ; nhập chỉ số điện nước hàng loạt; lập, phát hành, thu tiền, in hóa đơn; xử lý sửa chữa; dashboard doanh thu và công nợ.
- **Tự động:** gia hạn/hết hạn hợp đồng, nhắc nợ, nhắc hợp đồng sắp hết hạn.
- **Giao diện:** responsive, chế độ sáng/tối.

Chưa làm: giá điện bậc thang, gửi email nhắc nợ, xuất file PDF trực tiếp (đang dùng in/lưu PDF của trình duyệt), giao diện thông báo và xác nhận yêu cầu không gia hạn cho chủ trọ (mới có API).

Giới hạn đã biết: mỗi phòng chỉ lập được một hóa đơn mỗi tháng và tiền phòng tính tròn tháng (đề bài yêu cầu như vậy), nên khi đổi người thuê giữa tháng chỉ lập được một hóa đơn cho tháng đó.

## Công nghệ

- **Client:** React 19, Vite, React Router 7, Redux Toolkit, Tailwind CSS 4, lucide-react.
- **Server:** Node.js, Express 5, MongoDB, Mongoose 9, node-cron.
- **Xác thực, ảnh:** jsonwebtoken, bcryptjs, Multer, Cloudinary.

## Cấu trúc

```text
├── client/src/
│   ├── components/  context/  features/  hooks/
│   ├── pages/ (owner/, tenant/)  services/  store/  utils/
├── server/src/
│   ├── config/  controllers/  jobs/  middleware/  models/
│   ├── routes/  seed/  services/  utils/
└── docs/  (schema.md, notes.md)
```

Thiết kế CSDL, quy tắc nghiệp vụ và danh sách API: [docs/schema.md](docs/schema.md).

## Bảo mật và kiểm tra dữ liệu

- Xác thực bằng JWT (`Authorization: Bearer <token>`), mật khẩu mã hóa bằng bcrypt; đăng ký luôn tạo tài khoản `tenant`.
- Phân quyền theo vai trò và theo quyền sở hữu: chủ trọ chỉ thao tác trên dãy, phòng, hợp đồng, hóa đơn, yêu cầu sửa chữa của mình.
- Đăng ký/đăng nhập chỉ nhận chuỗi (chống NoSQL Injection). Email và số điện thoại được kiểm tra ở server bằng `server/src/utils/validators.js` (SĐT 10 số bắt đầu bằng 0, không lặp cùng một số; tự bỏ khoảng trắng).
- CORS cho phép nhiều origin qua `CLIENT_URL` (xem bảng biến môi trường bên dưới).

## Quản lý state và hook

- **Context API:** `AuthContext` (đăng nhập), `ThemeContext` (sáng/tối).
- **Redux Toolkit:** `rooms`, `contracts`.
- **Custom hook:** `useFetch`, `useDebounce`, `useLocalStorage`, `useConfirm`, `useOwnerNotifications`, `useTenantNotifications`.

## Route phía client

| Nhóm | Route |
|---|---|
| Công khai | `/`, `/login`, `/register`, `/rooms`, `/rooms/:id`, `/buildings/:id`, `/huong-dan`, `/lien-he` |
| Chủ trọ | `/owner`, `/owner/repairs`, `/owner/buildings`, `/owner/buildings/:buildingId`, `/owner/rooms`, `/owner/rooms/:id`, `/owner/contacts`, `/owner/contracts`, `/owner/invoices`, `/owner/readings` |
| Người thuê | `/tenant`, `/tenant/invoices`, `/tenant/invoices/:id`, `/tenant/repairs`, `/tenant/activity`, `/tenant/notifications` |
| Đã đăng nhập | `/account`, `/account/password` |
| Khác | `*` (404) |

## Cài đặt và chạy

Yêu cầu: Node.js ≥ 20.19, MongoDB (cục bộ hoặc Atlas).

```bash
git clone https://github.com/thuyppptit-coder/114_LTW_CuoiKy.git
cd 114_LTW_CuoiKy

# Server
cd server
npm install --legacy-peer-deps
cp .env.example .env      # điền biến môi trường
npm run seed
npm run dev               # http://localhost:5000/api/health

# Client (cửa sổ terminal khác, từ thư mục gốc)
cd client
npm install
cp .env.example .env
npm run dev               # http://localhost:5173
```

### Biến môi trường server

| Biến | Mô tả | Mặc định / ví dụ |
|---|---|---|
| `PORT` | Cổng server | `5000` |
| `MONGO_URI` | Chuỗi kết nối MongoDB | `mongodb://localhost:27017/nha_tro` |
| `JWT_SECRET` | Khóa ký JWT | chuỗi ngẫu nhiên dài |
| `JWT_EXPIRES_IN` | Thời hạn token | `1d` |
| `CLIENT_URL` | Origin được phép CORS, cách nhau bằng dấu phẩy; bỏ qua dấu `/` ở cuối; `*` khớp một đoạn tên miền (cho link preview Vercel) | `http://localhost:5173` hoặc `https://nha-tro.vercel.app,https://nha-tro-*-nhom114.vercel.app` |
| `NODE_ENV` | `production` khi deploy | `development` |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Lưu ảnh | bỏ trống khi chạy cục bộ thì ảnh lưu vào `uploads/` |
| `NOTICE_DAYS_MIN`, `NOTICE_DAYS_MAX` | Khoảng ngày được gửi yêu cầu không gia hạn | `30`, `60` |
| `AUTO_ACK_DAYS` | Tự xác nhận yêu cầu | `7` |
| `RENEWAL_PERIOD_MONTHS` | Số tháng tự gia hạn | `3` |
| `NON_RENEWAL_CRON` | Lịch tác vụ hằng ngày | `5 0 * * *` |

Client: `VITE_API_URL` (bắt buộc khi build production, có đuôi `/api`), ví dụ `http://localhost:5000/api`.

### Triển khai

- Server: đặt `NODE_ENV=production`, cấu hình đủ 3 biến Cloudinary (thiếu thì tải ảnh trả 503).
- Client (Vercel): đặt `VITE_API_URL` rồi build lại. `client/vercel.json` đã cấu hình rewrite mọi đường dẫn về `index.html` để React Router chạy khi tải lại trang.
- `CLIENT_URL` trên server phải chứa địa chỉ Vercel (thêm mẫu có `*` nếu muốn dùng cả link preview).
- Sau khi deploy, kiểm tra server đang chạy đúng phiên bản: `GET /api/health` trả `{"status":"ok"}` và `GET /api/stats/billable-rooms?month=YYYY-MM` (kèm token chủ trọ) không trả 404.

## Dữ liệu mẫu

`npm run seed` **không xóa** dữ liệu. Script tạo mới hoặc ghi đè (upsert) các bản ghi mẫu:

| Dữ liệu | Số lượng |
|---|---|
| Tài khoản | 4 (1 chủ trọ, 3 người thuê) |
| Dãy trọ | 9 |
| Phòng | 23 (Hà Đông 6, Thanh Xuân 3, 7 dãy còn lại mỗi dãy 2) |
| Hợp đồng | 3 (2 đang hiệu lực: HD101, HD102; 1 đã kết thúc: TX102) |
| Yêu cầu sửa chữa | 4 |
| Liên hệ | 3 |
| Hóa đơn | 12, tháng 06–11/2026 của HD101 và HD102 (7 đã thu, 3 chờ thu, 2 nháp) |

Số liệu trên là phần do seed tạo; DB đã dùng thử có thể nhiều hơn.

## Tài khoản demo

| Vai trò | Email | Mật khẩu | Ghi chú |
|---|---|---|---|
| Chủ trọ | `owner@demo.com` | `123456` | Sở hữu 9 dãy mẫu |
| Người thuê | `tenant1@demo.com` | `123456` | Đang thuê HD101 |
| Người thuê | `tenant2@demo.com` | `123456` | Đang thuê HD102 |
| Người thuê | `tenant3@demo.com` | `123456` | Hợp đồng TX102 đã kết thúc |

## Thành viên và phân công

| Thành viên | MSSV | Mảng phụ trách |
|---|---|---|
| Phạm Phương Thúy | B25DCCC215 | Nền tảng, xác thực và phân quyền, phía người thuê, yêu cầu sửa chữa, component dùng chung, `useFetch`, `useLocalStorage` |
| Tống Thị Vân Anh | B24DCCC027 | Dãy trọ, phòng, hợp đồng, liên hệ, trang khách, Redux Toolkit, `useDebounce` |
| Đặng Phương Thúy | B25DCCC216 | Nhập chỉ số điện nước, hóa đơn và in hóa đơn, dashboard và biểu đồ doanh thu |
