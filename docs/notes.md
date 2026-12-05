# Ghi chú kỹ thuật & Quy ước phát triển (Đề 4: Quản lý nhà trọ)

> File này mô tả đúng theo code hiện tại. Khi đổi route, luồng xử lý hoặc biến môi trường, cập nhật lại tại đây và trong `docs/schema.md`.

## 1. Cấu trúc thư mục & Môi trường chạy
- **`/server` (mã nguồn chính trong `server/src/`)**: Backend Node.js + Express 5 + MongoDB (Mongoose), mặc định cổng `5000`.
  - Chạy phát triển: `npm run dev` (nodemon) · chạy thật: `npm start` · nạp dữ liệu mẫu: `npm run seed`.
  - Kiểm tra server sống: `GET /api/health` → `{"status":"ok"}`.
- **`/client` (mã nguồn chính trong `client/src/`)**: Frontend React + Vite + Tailwind CSS + Redux Toolkit, mặc định cổng `5173`.
  - Chạy giao diện: `npm run dev`. Địa chỉ API đọc từ `VITE_API_URL` (có đuôi `/api`, bắt buộc khi build production).
  - `client/vercel.json` rewrite mọi đường dẫn về `index.html` để React Router chạy khi tải lại trang.
- **Biến môi trường (`.env`)**:
  - Tuyệt đối **không** commit file `.env` lên GitHub.
  - Khi thêm biến môi trường mới, cập nhật tên biến mẫu vào `.env.example` (server và client) và bảng biến trong `README.md`.
  - Biến server hiện có: `PORT`, `MONGO_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `CLIENT_URL`, `NODE_ENV`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `NOTICE_DAYS_MIN`, `NOTICE_DAYS_MAX`, `AUTO_ACK_DAYS`, `RENEWAL_PERIOD_MONTHS`, `NON_RENEWAL_CRON`.
  - `CLIENT_URL` nhận nhiều origin cách nhau bằng dấu phẩy, bỏ dấu `/` cuối, ký tự `*` khớp một đoạn tên miền (dùng cho link preview Vercel). Xử lý trong `server/src/config/cors.js`.

## 2. Quy ước API & Xử lý lỗi (Backend)
- **Phản hồi & lỗi**: Controller trả JSON. Hàm bất đồng bộ bọc bằng `asyncHandler` (hoặc `try/catch` + `next(err)`), lỗi nghiệp vụ ném `AppError(message, status)` và được `errorHandler` xử lý tập trung. Cuối `index.js` có `notFound` cho route không tồn tại. Hình dạng JSON thành công **không hoàn toàn đồng nhất** giữa các nhóm API (ví dụ `{ data }` ở buildings/rooms/contracts, `{ invoice }`/`{ invoices, page, totalPages, total }` ở invoices, `{ repair }`/`{ repairs, ... }` ở repairs) nên khi sửa client cần xem controller tương ứng.
- **Xác thực & Phân quyền** (`server/src/middleware/auth.js`):
  - Client gửi JWT qua Header: `Authorization: Bearer <token>`.
  - `protect` giải mã token, nạp **document `User`** từ DB và gắn vào `req.user` (dùng `req.user._id`, `req.user.role`); token sai/hết hạn hoặc tài khoản đã xóa (`deletedAt`) → `401`.
  - `authorize("owner")`, `authorize("tenant")` hoặc nhiều vai trò như `authorize("owner", "tenant")`; sai vai trò → `403`.
  - `optionalAuth`: có token hợp lệ thì gắn `req.user`, không thì coi như khách (dùng cho `GET /api/rooms`, `/api/buildings/public`).
  - Phân quyền theo quyền sở hữu: chủ trọ chỉ thao tác trên dữ liệu thuộc dãy trọ của mình (`utils/ownership.js`: `getOwnerRoomIds`, `assertOwnsRoom`).
- **Upload ảnh** (`server/src/middleware/upload.js`):
  - `multer` dùng `memoryStorage` (tối đa 3 ảnh, mỗi ảnh ≤ 2MB, chỉ JPG/PNG/WEBP); trường file tên `images`.
  - Hàm `uploadRepairImages(files)` quyết định nơi lưu:
    - Có đủ `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` → upload lên Cloudinary (thư mục `quan-ly-nha-tro`), lưu URL `https://res.cloudinary.com/...` vào DB.
    - Thiếu cấu hình và `NODE_ENV !== "production"` → lưu cục bộ vào `server/uploads` và phục vụ tĩnh qua `/uploads/<tên-file>` (`express.static("uploads")` trong `index.js`).
    - Thiếu cấu hình và `NODE_ENV === "production"` → trả `503` (ổ đĩa Render là tạm thời nên không lưu cục bộ để tránh mất ảnh âm thầm).
  - Phía client dùng `imageUrl()` (`client/src/utils/imageUrl.js`): URL `http(s)` giữ nguyên (Cloudinary được chèn tham số tối ưu theo `width`), đường dẫn `/uploads/...` được nối với `SERVER_URL`.
- **Quy ước dữ liệu**: cấu trúc collection và enum (`available`/`occupied`/`maintenance` cho phòng, `draft`/`issued`/`paid` cho hóa đơn, `new`/`in_progress`/`done` cho sửa chữa, `active`/`expired`/`ended` cho hợp đồng) theo `docs/schema.md`.
- **Giờ Việt Nam**: các mốc "hôm nay", "tháng hiện tại" tính theo UTC+7 (`utils/vnTime.js`), tháng luôn dạng chuỗi `YYYY-MM`.

### Danh sách route hiện hành (`/api/...`)

| Nhóm | Route | Quyền |
|---|---|---|
| Hệ thống | `GET /health` | công khai |
| Auth | `POST /auth/register`, `POST /auth/login` | công khai |
| | `GET /auth/me`, `PATCH /auth/change-password`, `DELETE /auth/me` | đã đăng nhập |
| Người dùng | `GET /users?role=tenant\|owner` | owner |
| Dãy trọ | `GET /buildings/public`, `GET /buildings/public/:id` | công khai (`optionalAuth`) |
| | `GET /buildings`, `POST /buildings`, `PUT /buildings/:id`, `DELETE /buildings/:id` (POST/PUT nhận `images`) | owner |
| Phòng | `GET /rooms`, `GET /rooms/:id` | công khai (`optionalAuth`) |
| | `POST /rooms`, `PUT /rooms/:id` (nhận `images`), `DELETE /rooms/:id` | owner |
| Hợp đồng | `GET /contracts` | owner, tenant |
| | `POST /contracts`, `GET /contracts/:id/settlement`, `PATCH /contracts/:id/rent`, `PATCH /contracts/:id/allow-end` | owner |
| | `PATCH /contracts/:id/end` | owner; tenant khi chủ trọ đã cho phép |
| Liên hệ | `POST /contacts` | công khai |
| | `GET /contacts`, `PATCH /contacts/:id/status`, `DELETE /contacts/:id` | owner |
| Sửa chữa | `POST /repairs` (multipart, nhận `images`), `GET /repairs/mine`, `DELETE /repairs/:id` | tenant |
| | `GET /repairs`, `PATCH /repairs/:id/status` | owner |
| Hóa đơn (chủ trọ) | `POST /invoices`, `GET /invoices`, `PATCH /invoices/:id`, `DELETE /invoices/:id`, `PATCH /invoices/:id/issue`, `PATCH /invoices/:id/pay` | owner |
| Hóa đơn (người thuê) | `GET /invoices/mine` | tenant |
| | `GET /invoices/:id` | tenant (hóa đơn của mình) hoặc owner (phòng của mình) |
| Thống kê | `GET /stats/summary`, `GET /stats/overdue`, `GET /stats/revenue?year=YYYY`, `GET /stats/latest-readings?month=YYYY-MM`, `GET /stats/billable-rooms?month=YYYY-MM` | owner |
| Người thuê | `GET /tenant/contracts/active`, `GET /tenant/overview` | tenant |
| Không gia hạn | `POST /non-renewal-requests`, `GET /non-renewal-requests/mine`, `PATCH /non-renewal-requests/:id/withdraw` | tenant |
| | `PATCH /non-renewal-requests/:id/acknowledge` (chỉ có API, chưa có giao diện) | owner |
| Thông báo | `GET /notifications`, `GET /notifications/unread-count`, `PATCH /notifications/read-all`, `PATCH /notifications/:id/read`, `DELETE /notifications/:id` | owner, tenant |
| | `POST /notifications/dev/simulate` (chỉ đăng ký khi `NODE_ENV !== "production"`) | owner, tenant |

Lưu ý thứ tự mount trong `index.js`: `invoiceRoutes` (chủ trọ) được mount trước `tenantInvoiceRoutes` (`/mine`, `/:id`) trên cùng tiền tố `/api/invoices`. Trong `repairRoutes`, `GET /mine` phải đứng trước các route có `:id`.

## 3. Quy ước Giao diện & Luồng điều hướng (Frontend)
- **Phân luồng sau đăng nhập**:
  - Vai trò `owner` (Chủ trọ) -> cụm route `/owner/...` (`OwnerArea`).
  - Vai trò `tenant` (Người thuê) -> cụm route `/tenant/...` (`TenantArea`).
  - Route công khai: `/`, `/login`, `/register`, `/rooms`, `/rooms/:id`, `/buildings/:id`, `/huong-dan`, `/lien-he`; route cho cả hai vai trò: `/account`, `/account/password`; còn lại là `NotFound`. Danh sách đầy đủ ở `README.md`.
- **Bảo vệ Route**: `ProtectedRoute` (nhận `roles={["owner"]}` hoặc `["tenant"]`, bỏ trống nghĩa là chỉ cần đăng nhập) chặn người chưa đăng nhập hoặc sai vai trò.
- **Gọi API**: mọi lời gọi đi qua `client/src/services/api.js` (tự gắn token, gửi `FormData` khi `isFormData: true`, gặp `401` thì xóa token và về `/login`).
- **Giao diện Sáng/Tối (Dark Mode)**: quản lý bằng `ThemeContext`, áp dụng class `dark` của Tailwind lên thẻ gốc `<html>`.
- **State**: Context API cho `AuthContext`, `ThemeContext`; Redux Toolkit cho `rooms` và `contracts` (`client/src/store/store.js`, slice ở `client/src/features/rooms/roomSlice.js` và `client/src/features/contracts/contractSlice.js`).

## 4. Quy trình Git của nhóm
- **Nhánh chung**: `main` (chỉ merge code đã chạy ổn định, không lỗi).
- **Nhánh cá nhân**:
  - Phạm Phương Thúy (Phần A – Nền tảng, xác thực, người thuê & sửa chữa): `pham-thuy/auth`
  - Tống Thị Vân Anh (Phần B – Dãy trọ, phòng, hợp đồng & trang khách): `van-anh/rooms`
  - Đặng Phương Thúy (Phần C – Chỉ số điện nước, hóa đơn & dashboard): `feature/invoices`
- **Lưu ý trước khi code**: Luôn chạy `git pull origin main` về nhánh cá nhân trước khi bắt đầu tính năng mới để tránh xung đột (conflict).

---

## 5. Chi tiết luồng xử lý & Lưu ý kỹ thuật theo phân hệ

### 5.1. Xác thực, Phân quyền & Giao diện nền (Phạm Phương Thúy)
- **Chức năng chính**: Đăng nhập/đăng ký, duy trì đăng nhập sau khi tải lại trang (F5), phân quyền route theo vai trò, đổi mật khẩu, xóa tài khoản (xóa mềm bằng `deletedAt`), chuyển chế độ Sáng/Tối.
- **Tệp liên quan**: `server/src/routes/authRoutes.js`, `authController.js`, `middleware/auth.js`, `client/src/services/api.js`, `context/AuthContext.jsx`, `components/ProtectedRoute.jsx`, `components/Layout.jsx`, `App.jsx`, `context/ThemeContext.jsx`, `hooks/useLocalStorage.js`, `pages/Account.jsx`.
- **Luồng xử lý**: Mở ứng dụng → `AuthProvider` đọc `token` từ `localStorage` → gọi `GET /api/auth/me` → lưu `user` → `ProtectedRoute` kiểm tra quyền → `Layout` hiển thị `<Outlet />`. Đăng ký luôn tạo tài khoản `tenant`.
- **Lỗi thường gặp**:
  - Thiếu kiểm tra trạng thái `loading` trong `ProtectedRoute` khiến người dùng bị đẩy về `/login` khi bấm F5 lúc `/auth/me` chưa phản hồi.
  - Gọi `useAuth()` ngoài phạm vi `AuthProvider` do bọc Provider sai thứ tự.
  - Lỗi **CORS** do `CLIENT_URL` trong `server/.env` không khớp địa chỉ chạy client (`http://localhost:5173` hoặc domain Vercel).

### 5.2. Yêu cầu sửa chữa & Khu vực làm việc (Phạm Phương Thúy)
- **Chức năng chính**: Người thuê gửi yêu cầu sửa chữa kèm tối đa 3 ảnh, theo dõi tiến độ và hủy yêu cầu khi còn trạng thái `new`; chủ trọ xem danh sách sự cố của phòng thuộc dãy mình và cập nhật trạng thái theo thứ tự `new` → `in_progress` → `done`.
- **Tệp liên quan**: `server/src/models/RepairRequest.js`, `middleware/upload.js`, `controllers/repairController.js`, `routes/repairRoutes.js`, `services/repairService.js`, `index.js`, `client/src/pages/OwnerArea.jsx`, `TenantArea.jsx`, `pages/owner/Repairs.jsx`, `pages/tenant/Repairs.jsx`, `components/ImageUploader.jsx`, `ImageGallery.jsx`, `utils/imageFormData.js`, `utils/imageUrl.js`.
- **Luồng xử lý**:
  - **Người thuê**: nhập sự cố, chọn ảnh → đóng gói `FormData` → `POST /api/repairs` → `protect` + `authorize("tenant")` → `multer` đọc ảnh vào bộ nhớ → server kiểm tra người thuê có hợp đồng `active` (nếu không `403`; có nhiều hợp đồng thì phải gửi `roomId`) → `uploadRepairImages` lưu ảnh (Cloudinary hoặc `uploads/` khi chạy local) → tạo bản ghi gắn `roomId`, `contractId` → tải lại danh sách bằng `GET /api/repairs/mine` (chỉ hiện yêu cầu thuộc hợp đồng đang hiệu lực). Hủy yêu cầu: `DELETE /api/repairs/:id` (chỉ của chính mình và còn `new`).
  - **Chủ trọ**: vào `/owner/repairs` → `GET /api/repairs?status=&page=&limit=` (limit tối đa 50) → chọn trạng thái kế tiếp → `PATCH /api/repairs/:id/status`. Server gọi `changeRepairStatus` trong `repairService.js` (chỉ cho chuyển đúng thứ tự, nếu sai trả `400`) và tự gửi thông báo tới người thuê.
- **Lỗi thường gặp**:
  - Gửi ảnh nhưng không dùng `FormData` hoặc ép header `Content-Type: application/json` khiến `multer` không nhận được file (`api.js` đã tự bỏ header này khi `isFormData: true`).
  - Hiển thị ảnh bằng `<img src>` trực tiếp thay vì qua `imageUrl()` làm ảnh local `/uploads/...` bị sai domain.
  - Deploy production mà chưa đặt đủ 3 biến Cloudinary: upload ảnh trả `503`.
  - Khai báo route con trong `App.jsx` nhưng quên `<Outlet />` trong `OwnerArea.jsx`/`TenantArea.jsx`.

### 5.3. Thành phần dùng chung & Tối ưu gọi API (Phạm Phương Thúy)
- **Chức năng chính**: Thành phần dùng chung (`Button`, `InputField`, `Badge`, `Modal`, `Pagination`, `Spinner`, `EmptyState`, ...) và custom hook `useFetch`, áp dụng vào trang quản lý sửa chữa để lọc, phân trang, xem chi tiết và hủy request cũ.
- **Tệp liên quan**: `client/src/components/Button.jsx`, `InputField.jsx`, `Badge.jsx`, `Modal.jsx`, `Pagination.jsx`, `hooks/useFetch.js`, `services/api.js`, `pages/owner/Repairs.jsx`, `pages/tenant/Repairs.jsx`.
- **Luồng xử lý**: state lọc/phân trang nằm ở component cha → tạo chuỗi `path` (ví dụ `/repairs?status=new&page=1`) → truyền vào `useFetch(path)` → gọi `api()` → trả về `{ data, loading, error, refetch }`. `Pagination` và `Modal` chỉ nhận dữ liệu qua `props` và báo ngược lên cha bằng callback. `path = null` nghĩa là chưa cần gọi API.
- **Lỗi thường gặp**:
  - Sửa `useFetch` mà bỏ `AbortController.abort()` trong cleanup khiến request cũ phản hồi chậm ghi đè dữ liệu của request mới.
  - Quên gọi `refetch()` sau khi thêm/sửa/xóa nên danh sách không cập nhật.
  - `Modal` đăng ký sự kiện bàn phím nhưng quên gỡ listener khi đóng.

### 5.4. Dãy trọ, Phòng, Hợp đồng & Trang khách (Tống Thị Vân Anh)
- **Chức năng chính**: CRUD dãy trọ và phòng (lọc theo giá, diện tích, trạng thái, phân trang ở server, ảnh qua `upload.array("images", 3)`), lập/kết thúc hợp đồng (tự đồng bộ trạng thái phòng, chặn trùng thời gian), sửa giá thuê theo lịch, quyết toán tiền cọc, trang khách xem dãy/phòng trống và gửi liên hệ hẹn xem. Dùng Redux Toolkit để quản lý state phòng và hợp đồng.
- **Tệp liên quan**: `server/src/models/Building.js`, `Room.js`, `Contract.js`, `Contact.js`, `controllers/buildingController.js`, `roomController.js`, `contractController.js`, `contactController.js`, `routes/buildingRoutes.js`, `roomRoutes.js`, `contractRoutes.js`, `contactRoutes.js`, `client/src/hooks/useDebounce.js`, `features/rooms/roomSlice.js`, `features/contracts/contractSlice.js`, `store/store.js`, `pages/GuestRoomsPage.jsx`, `BuildingDetailPage.jsx`, `RoomDetail.jsx`, `OwnerContractsPage.jsx`, `pages/owner/Buildings.jsx`, `Rooms.jsx`, `Contacts.jsx`.
- **Luồng xử lý**:
  - **Tạo hợp đồng** (`POST /api/contracts`): kiểm tra ngày (định dạng `YYYY-MM-DD`, bắt đầu không ở quá khứ và không quá 1 năm sau hôm nay, thời hạn 1 tháng đến 5 năm), người thuê phải là tài khoản `tenant`, phòng thuộc chủ trọ và không `maintenance` → **khóa phòng** bằng trường `contractLockUntil` (15 giây, nếu bị khóa trả `409`) → trả `409` nếu phòng đang có hợp đồng hiệu lực hoặc thời gian chồng với hợp đồng `active` khác → tạo hợp đồng (`rent` và `deposit` lấy từ phòng) → `updateRoomAvailability` rồi mở khóa.
  - **Trạng thái phòng**: có hợp đồng `active` chưa quá `endDate` thì `available` → `occupied`; hết hợp đồng thì `occupied` → `available`; phòng `maintenance` không bị ghi đè. `expirePastContracts()` chạy khi gọi `GET /api/contracts` và `GET /api/stats/summary` để xử lý hợp đồng quá hạn.
  - **Kết thúc hợp đồng** (`PATCH /api/contracts/:id/end`): chủ trọ kết thúc được bất kỳ lúc nào; nếu còn hóa đơn `draft`/`issued` phải gửi `confirmOutstanding: true`, có thể kèm `depositDeduction` (0 đến bằng tiền cọc) và `depositNote`. Người thuê chỉ tự kết thúc được khi chủ trọ đã bật `PATCH /api/contracts/:id/allow-end` (`{ allowed: true }`) và không còn hóa đơn `issued` chưa thanh toán. Xem trước quyết toán bằng `GET /api/contracts/:id/settlement`.
  - **Sửa giá thuê** (`PATCH /api/contracts/:id/rent`): lưu `nextRent` và `nextRentFrom` (tháng kế tiếp), lệch quá 20% so với giá phòng phải gửi `confirmPriceDeviation: true`, gửi thông báo `contract_terms_changed` cho người thuê.
  - **Trang khách**: ô tìm kiếm/lọc dùng `useDebounce` → `GET /api/rooms?status=available&...`; xem dãy qua `GET /api/buildings/public` và `/public/:id`; gửi liên hệ qua `POST /api/contacts`.
- **Lỗi thường gặp**:
  - Khóa phòng hết hạn sau 15 giây; nếu sửa luồng tạo hợp đồng phải đảm bảo luôn nhả khóa trong `finally`.
  - Đặt trùng tên store hoặc import `store` ở nhiều nơi; chỉ import một `store` duy nhất tại `main.jsx`.
  - Quên kiểm tra quyền sở hữu dãy/phòng khi thêm API mới cho chủ trọ.

### 5.5. Chỉ số điện nước, Hóa đơn & Dashboard (Đặng Phương Thúy)
- **Chức năng chính**: Nhập chỉ số điện nước theo tháng cho các phòng có hợp đồng trong tháng đó (kể cả hợp đồng đã kết thúc/hết hạn để lập được tháng cuối), tự tính tiền kèm snapshot đơn giá, quản lý vòng đời hóa đơn `draft` → `issued` → `paid`, in hóa đơn (dùng chức năng in/lưu PDF của trình duyệt, chưa xuất PDF trực tiếp), Dashboard chủ trọ (phòng trống/đang thuê/bảo trì, phòng nợ tiền, doanh thu theo tháng).
- **Tệp liên quan**: `server/src/models/Invoice.js`, `controllers/invoiceController.js`, `tenantInvoiceController.js`, `statsController.js`, `routes/invoiceRoutes.js`, `tenantInvoiceRoutes.js`, `statsRoutes.js`, `utils/calcInvoice.js`, `getEffectiveRent.js`, `billing.js`, `invoiceDue.js`, `client/src/pages/owner/Readings.jsx`, `Invoices.jsx`, `Dashboard.jsx`, `pages/tenant/Invoices.jsx`, `InvoiceDetail.jsx`, `components/ReadingRow.jsx`, `InvoiceCard.jsx`, `InvoiceDetailModal.jsx`, `StatCard.jsx`, `RevenueChart.jsx`, `utils/readingValidation.js`.
- **Luồng xử lý**:
  - **Nhập chỉ số & lập hóa đơn**: trang `Readings.jsx` chọn tháng `YYYY-MM` → gọi `GET /api/stats/billable-rooms?month=` (danh sách phòng) và `GET /api/stats/latest-readings?month=` (chỉ số cũ gần nhất và các hóa đơn đã có trong tháng) → validate từng dòng bằng `readingValidation.js` (mới ≥ cũ) → với mỗi phòng đã nhập, client gọi **`POST /api/invoices`** (body: `roomId`, `month`, `electricOld`, `waterOld`, `electricNew`, `waterNew`, tùy chọn `dueDate`), từng phòng một, lỗi của phòng nào hiện ở dòng đó. **Không có API tạo hàng loạt.**
  - **Server khi `POST /api/invoices`**: kiểm tra `month` đúng `YYYY-MM` và không vượt tháng hiện tại (giờ VN), phòng thuộc chủ trọ, tìm hợp đồng giao với tháng bằng `findBillableContract` (ưu tiên `active`), trả `409` nếu `(roomId, month)` đã có hóa đơn. Chỉ số cũ lấy từ `electricNew`/`waterNew` của hóa đơn tháng trước; chỉ khi chưa có hóa đơn trước mới nhận `electricOld`/`waterOld` từ client. Chỉ số mới không được vượt chỉ số cũ của hóa đơn tháng sau (nếu có). `roomFee` lấy từ `getEffectiveRent(contract, month)` (hoặc giá phòng), `electricPrice`, `waterPrice`, `serviceFee` lấy từ `Building` rồi tính `electricFee`, `waterFee`, `total` bằng `calcInvoice` và lưu `draft`.
  - **Sửa/Xóa nháp**: `PATCH /api/invoices/:id` sửa chỉ số và `dueDate`, `DELETE /api/invoices/:id` xóa; cả hai chỉ áp dụng cho hóa đơn `draft` (xóa còn bị chặn nếu phòng đã có hóa đơn tháng sau).
  - **Phát hành & Thu tiền**: `PATCH /api/invoices/:id/issue` chuyển `draft` → `issued` (hạn thanh toán ưu tiên: ngày chủ trọ gửi, hạn đã lưu lúc tạo nháp nếu chưa quá, mặc định +7 ngày) và gửi thông báo `invoice_issued`; `PATCH /api/invoices/:id/pay` chuyển `issued` → `paid` và gửi thông báo `invoice_paid`.
  - **Người thuê xem hóa đơn**: `GET /api/invoices/mine` (chỉ `issued` và `paid`, có `months`, `selectedMonth`, `summary`, phân trang) và `GET /api/invoices/:id` (hóa đơn của người khác `403`, hóa đơn `draft` trả `404`). Chủ trọ liệt kê hóa đơn bằng `GET /api/invoices?view=todo|month&month=&status=&page=&limit=`.
  - **Dashboard & Biểu đồ**: `GET /api/stats/summary` (`{ rooms, overdueRooms }`, dùng `$match` + `$group`), `GET /api/stats/overdue` (hóa đơn `issued` theo phòng, tính quá hạn với `$addFields`, `$group`, `$lookup`), `GET /api/stats/revenue?year=YYYY` (đủ 12 tháng, chỉ cộng hóa đơn `paid`).
- **Lỗi thường gặp**:
  - Tin dữ liệu tiền từ client thay vì để server tự lấy `Contract.rent`/`Building` và tính lại.
  - Cho phép sửa chỉ số khi hóa đơn đã `issued` hoặc `paid` (chỉ được sửa khi còn `draft`).
  - Sai định dạng `month` (bắt buộc `YYYY-MM`, ví dụ `"2026-11"`) làm việc sắp xếp và lọc theo năm sai.
  - Gọi lại các route cũ không còn tồn tại (`/api/invoices/bulk`, `/api/stats/dashboard`, `/api/repairs/my`); route đúng là `POST /api/invoices`, `GET /api/stats/summary` (cùng `overdue`, `revenue`, `billable-rooms`) và `GET /api/repairs/mine`.
  - Kiểm tra sau deploy: `GET /api/stats/billable-rooms?month=YYYY-MM` (kèm token chủ trọ) phải khác `404` thì server mới đúng phiên bản.

### 5.6. Không gia hạn, Thông báo & Tác vụ tự động
- **Chức năng chính**: Người thuê gửi/rút yêu cầu không gia hạn hợp đồng (trong khoảng `NOTICE_DAYS_MIN`–`NOTICE_DAYS_MAX` ngày), chủ trọ xác nhận đã nhận (chỉ có API); thông báo trong ứng dụng cho cả hai vai trò; tác vụ hằng ngày tự gia hạn/hết hạn hợp đồng.
- **Tệp liên quan**: `server/src/controllers/nonRenewalController.js`, `notificationController.js`, `jobs/nonRenewalJob.js`, `services/notificationService.js`, `notificationTemplates.js`, `models/NonRenewalRequest.js`, `Notification.js`, `client/src/hooks/useOwnerNotifications.js`, `useTenantNotifications.js`, `pages/tenant/Notifications.jsx`, `ActivityHistory.jsx`.
- **Luồng xử lý**: khi khởi động, `index.js` kiểm tra cấu hình (`validateNonRenewalConfig`, sai thì thoát tiến trình), chạy `runNonRenewalDailyJob()` một lần rồi `startNonRenewalCronJob()` theo lịch `NON_RENEWAL_CRON` (mặc định `5 0 * * *`, giờ Việt Nam). Lỗi của tác vụ phụ chỉ ghi log, không làm sập server. Thông báo được tạo qua `notify()` trong `notificationService.js` (có `dedupeKey` để không gửi trùng).
