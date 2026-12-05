# Thiết kế CSDL và API (Đề 4: Quản lý nhà trọ)

## 0. Phân công

| Phần | Người | Phạm vi chính |
|---|---|---|
| A | Phạm Phương Thúy | Xác thực, phân quyền, người thuê, yêu cầu sửa chữa |
| B | Tống Thị Vân Anh | Dãy trọ, phòng, hợp đồng, liên hệ, trang khách |
| C | Đặng Phương Thúy | Chỉ số điện nước, hóa đơn, dashboard |

## 1. Quy ước chung

- Mọi model dùng `{ timestamps: true }`.
- 9 collection (tên mặc định của Mongoose): `users`, `buildings`, `rooms`, `contracts`, `invoices`, `repairrequests`, `contacts`, `notifications`, `nonrenewalrequests`.
- Quan hệ chính dùng tham chiếu `_id` vì dữ liệu thay đổi độc lập. Lồng document chỉ dùng cho `auditLogs` (luôn đọc cùng bản ghi cha). Hóa đơn lưu bản chụp đơn giá để đổi giá sau này không làm sai hóa đơn cũ.
- Vai trò: khách (không đăng nhập), `tenant`, `owner`.
- Tiền tính bằng VND. Ngày hợp đồng và hạn thanh toán lưu ở 0 giờ UTC; "hôm nay", "tháng này" tính theo giờ Việt Nam.

| Mã trong DB | Hiển thị |
|---|---|
| Room: `available` / `occupied` / `maintenance` | Trống / Đang thuê / Đang sửa |
| Contract: `active` / `expired` / `ended` | Đang hiệu lực / Đã hết hạn / Đã kết thúc |
| Invoice: `draft` / `issued` / `paid` | Chủ trọ: Chờ phát hành / Chờ thu / Đã thu. Người thuê: Chưa thanh toán / Đã thanh toán |
| RepairRequest: `new` / `in_progress` / `done` | Mới / Đang xử lý / Xong |
| NonRenewalRequest: `pending` / `acknowledged` / `withdrawn` | Chờ xác nhận / Đã xác nhận / Đã rút |
| Contact (lưu trực tiếp tiếng Việt) | `Mới`, `Đã liên hệ`, `Đã hẹn xem`, `Đã chốt`, `Không thuê` |

## 2. Collection

Ký hiệu: `*` là bắt buộc, `→` là tham chiếu.

### User
| Trường | Kiểu | Ghi chú |
|---|---|---|
| `name`* | String | |
| `email`* | String | unique, lowercase, kiểm tra định dạng |
| `password`* | String | tối thiểu 6 ký tự, bcrypt, `select: false` |
| `phone` | String | tùy chọn; tự bỏ khoảng trắng, sau đó phải đủ 10 số bắt đầu bằng 0 và không lặp cùng một số |
| `role` | `owner` \| `tenant` | mặc định `tenant` |
| `deletedAt` | Date | xóa mềm khi người thuê có lịch sử thuê |

### Building
`ownerId`* → User, `name`*, `address`*, `electricPrice`* (≥ 0), `waterPrice`* (≥ 0), `serviceFee` (mặc định 0), `description`, `images` [String].

### Room
`buildingId`* → Building, `name`*, `price`* (≥ 0), `deposit` (mặc định 0), `area`* (≥ 1), `description`, `images` [String], `status` (mặc định `available`), `contractLockUntil` (khóa tạm khi lập hợp đồng, `select: false`).
Index: unique `(buildingId, name)`.

### Contract
| Nhóm | Trường |
|---|---|
| Liên kết | `roomId`* → Room, `tenantId`* → User |
| Thời hạn | `startDate`*, `endDate`*, `endedAt`, `renewalCount` |
| Tiền | `rent`*, `deposit`*, `nextRent`, `nextRentFrom` (`YYYY-MM`) |
| Quyết toán | `depositDeduction`, `depositNote`, `depositRefund` |
| Trạng thái | `status`, `tenantEndAllowed` |
| Công nợ khi hết hạn | `hasOutstandingDebt`, `unpaidDebtCount`, `unpaidDebtTotal`, `debtMarkedAt` |
| Nhật ký | `auditLogs[]`: `action` (`auto_renewed`, `expired`, `ended`), `fromStatus`, `toStatus`, `actorId`, `actorRole`, `note`, `at` |

Index: `(roomId, startDate, endDate, status)`, không unique vì một phòng có nhiều hợp đồng không chồng thời gian.

### Invoice
| Nhóm | Trường |
|---|---|
| Liên kết | `roomId`* → Room, `contractId`* → Contract, `tenantId`* → User |
| Kỳ | `month`* (`YYYY-MM`) |
| Chỉ số | `electricOld`*, `electricNew`*, `waterOld`*, `waterNew`* (≥ 0) |
| Bản chụp giá | `electricPrice`, `waterPrice`, `roomFee`, `serviceFee` |
| Thành tiền | `electricFee`, `waterFee`, `total` |
| Trạng thái | `status` (mặc định `draft`), `issuedAt`, `dueDate`, `paidAt` |

Index: unique `(roomId, month)`; `(status, month)`; `(tenantId, status)`.

### RepairRequest
`tenantId`* → User, `roomId` → Room, `contractId` → Contract, `title`* (≤ 100), `description` (≤ 1000), `images` [String], `status` (mặc định `new`).

### Contact
`roomId` → Room (null khi khách hẹn xem chung cả dãy hoặc hỏi chung; có giá trị khi khách chủ động chọn phòng), `fullName`*, `phone`* (đã bỏ khoảng trắng, cùng quy tắc với User), `email` (tùy chọn, đúng định dạng nếu có), `message`*, `status` (mặc định `Mới`).

### Notification
`recipientId`* → User, `type`*, `category`* (`invoice`, `repair`, `contract`, `system`), `severity`* (`normal`, `important`, `urgent`), `data`, `link`, `dedupeKey`, `contractId`, `requestId`, `message` (dữ liệu cũ), `isRead`, `readAt`, `expiresAt`.
Index: `(recipientId, isRead, createdAt)`, `(recipientId, category, createdAt)`, `dedupeKey` unique sparse, TTL theo `expiresAt` (90 ngày sau khi đọc).

### NonRenewalRequest
`contractId`* → Contract, `contractEndDate`*, `roomId`* → Room, `tenantId`* → User, `ownerId`* → User, `reason` (≤ 500), `expectedMoveOutDate`, `status`, `requestedAt`, `acknowledgedAt`, `acknowledgedBy`, `acknowledgementNote`, `autoAcknowledged`, `withdrawnAt`, `unpaidInvoicesCountAtRequest`, `unpaidInvoicesTotalAtRequest`, `auditLogs[]`.
Index: unique `(contractId, contractEndDate)` khi `status` là `pending` hoặc `acknowledged`.

## 3. Quy tắc nghiệp vụ

### Hợp đồng và trạng thái phòng
- Ngày bắt đầu từ hôm nay đến tối đa 1 năm sau; thời hạn từ 1 tháng đến 5 năm.
- Phòng đang bảo trì: không lập được (400). Có hợp đồng hiệu lực, chồng thời gian, hoặc đang được request khác lập: 409.
- Chống đồng thời bằng khóa `contractLockUntil` (cập nhật nguyên tử, tự hết hạn sau 15 giây).
- Còn hợp đồng `active` chưa hết hạn (kể cả sắp bắt đầu) thì phòng là `occupied`; hết thì về `available`. Không ghi đè `maintenance`.
- Sửa giá thuê áp dụng từ tháng sau; lệch quá 20% giá phòng phải xác nhận.
- Người thuê chỉ tự kết thúc khi chủ trọ cho phép và không còn hóa đơn `issued`.
- Chủ trọ kết thúc khi còn hóa đơn nháp/chưa thu phải xác nhận; tiền khấu trừ từ 0 đến bằng tiền cọc.

### Hóa đơn
1. Không lập cho tháng tương lai. Phòng phải có hợp đồng giao với tháng đó (kể cả đã kết thúc/hết hạn), nếu không trả 400.
2. Chỉ số cũ lấy từ hóa đơn tháng trước gần nhất; chưa có thì nhập tay.
3. Chỉ số mới nhỏ hơn chỉ số cũ: 400. Không được lớn hơn chỉ số cũ của hóa đơn tháng sau.
4. `total` = tiền phòng + (điện mới − cũ) × đơn giá + (nước mới − cũ) × đơn giá + phí dịch vụ. Server tính, không nhận số tiền từ client.
5. Mỗi phòng một hóa đơn mỗi tháng: 409.
6. Luồng `draft → issued → paid`. Chỉ sửa/xóa khi `draft`; không xóa nếu đã có hóa đơn tháng sau (409).
7. Hạn = `dueDate`, thiếu thì ngày phát hành + 7. Quá hạn khi hạn trước hôm nay.
8. Phòng nợ = còn hóa đơn `issued`. Doanh thu = tổng `total` hóa đơn `paid` theo `month`.

Giới hạn đã biết: đổi người thuê giữa tháng chỉ lập được một hóa đơn cho phòng trong tháng đó, và tiền phòng tính tròn tháng (đề bài yêu cầu mỗi phòng một hóa đơn mỗi tháng).

### Phân quyền theo sở hữu
- Chủ trọ chỉ thao tác trên dãy, phòng, hợp đồng, hóa đơn, yêu cầu sửa chữa của mình.
- Liên hệ không gắn phòng hiển thị cho mọi chủ trọ.
- Người thuê chỉ xem hóa đơn của mình ở trạng thái `issued`/`paid`: của người khác 403, nháp của mình 404.

### Tài khoản
- Đăng ký luôn tạo `tenant`. JWT chỉ chứa `{ id, role }`, có thời hạn.
- Đăng ký và đăng nhập chỉ nhận `name`, `email`, `password` là chuỗi (payload dạng object như `{"$gt": ""}` bị từ chối 400, chống NoSQL Injection).
- Người thuê không xóa được tài khoản khi còn hợp đồng `active` hoặc hóa đơn `draft`/`issued`. Có lịch sử thuê thì xóa mềm (giữ tên, SĐT; giải phóng email).

### Sửa chữa
`new → in_progress → done`, chuyển sai thứ tự trả 400. Người thuê cần hợp đồng `active` để gửi (không có thì 403; chỉ gửi được cho phòng mình đang thuê), và chỉ hủy được khi còn `new`. `GET /api/repairs/mine` chỉ trả yêu cầu thuộc hợp đồng đang hiệu lực; yêu cầu của hợp đồng đã kết thúc vẫn được giữ để chủ trọ xem lịch sử. Chủ trọ chỉ xem và đổi trạng thái yêu cầu của phòng thuộc dãy trọ của mình (phòng của chủ khác: 403). Tối đa 3 ảnh JPG/PNG/WEBP, mỗi ảnh 2MB.

### Kiểm tra dữ liệu đầu vào (server)
Quy tắc dùng chung nằm ở `server/src/utils/validators.js`, khớp với form phía client và không phụ thuộc vào client (gọi thẳng bằng Postman/cURL vẫn bị chặn):
- **Email**: dạng `a@b.c`, không chứa khoảng trắng, tối đa 254 ký tự. Áp dụng cho User (schema + `register`) và Contact (`POST /api/contacts`). Sai định dạng trả 400.
- **Số điện thoại**: bỏ khoảng trắng (`090 123 4567` → `0901234567`), sau đó phải gồm 10 số, bắt đầu bằng 0, không phải 0 theo sau 9 chữ số giống nhau (vd `0111111111`). Bắt buộc ở Contact, tùy chọn ở User. Sai định dạng trả 400.
- **Mật khẩu**: tối thiểu 6 ký tự.
- Dữ liệu seed ghi trực tiếp bằng `findOneAndUpdate` nên không đi qua bước kiểm tra này; các số điện thoại mẫu vẫn đúng quy tắc.

### CORS
- `CLIENT_URL` nhận nhiều origin, cách nhau bằng dấu phẩy. Dấu `/` ở cuối và chữ hoa/thường được bỏ qua khi so khớp. Dấu `*` khớp một đoạn tên miền (chữ, số, gạch ngang) để dùng cho link preview của Vercel, ví dụ `https://nha-tro.vercel.app,https://nha-tro-*-nhom114.vercel.app`.
- Request không có `Origin` (Postman, cURL) được cho qua; origin không khớp thì server không gắn header CORS nên trình duyệt chặn.

### Liên hệ của khách
- `POST /api/contacts` công khai. Nút "Hẹn xem trực tiếp" ở trang dãy trọ cho phép khách chọn một phòng đang trống (tùy chọn); không chọn thì `roomId = null`, chủ trọ nhận liên hệ chung cho cả dãy.
- Liên hệ không gắn phòng hiển thị cho mọi chủ trọ; liên hệ có phòng chỉ hiển thị cho chủ của dãy chứa phòng đó.
- Số liên hệ "Mới" trên thanh bên của chủ trọ lấy từ `GET /api/contacts?status=Mới` (lọc ở server), tự làm mới mỗi 30 giây và khi chuyển trang.

### Tác vụ hằng ngày (00:05 giờ Việt Nam và lúc khởi động server)
- Hợp đồng quá `endDate`: hết hạn nếu có yêu cầu không gia hạn đã xác nhận hoặc phòng có hợp đồng kế tiếp; ngược lại tự gia hạn 3 tháng.
- Yêu cầu không gia hạn: gửi trong khoảng 60 đến 30 ngày trước hạn; tự xác nhận khi còn 7 ngày.
- Đồng bộ trạng thái phòng.
- Nhắc hóa đơn còn 3 ngày đến hạn và quá hạn (tối đa 3 ngày một lần).
- Nhắc hợp đồng còn 60, 30, 7 ngày.

## 4. API

Mọi API cần đăng nhập trả **401** khi thiếu/sai token, **403** khi sai vai trò. Lỗi không lường trước trả **500**. Lỗi có dạng `{ message }`. Bảng dưới ghi các mã còn lại.

### Xác thực và người dùng
| Method | URL | Vai trò | Mã |
|---|---|---|---|
| GET | `/api/health` | Công khai | 200 |
| POST | `/api/auth/register` | Công khai | 201, 400, 409 |
| POST | `/api/auth/login` | Công khai | 200, 400, 401 |
| GET | `/api/auth/me` | Đăng nhập | 200 |
| PATCH | `/api/auth/change-password` | Đăng nhập | 200, 400 |
| DELETE | `/api/auth/me` | Đăng nhập | 200, 400, 403, 409 |
| GET | `/api/users?role=` | owner | 200, 400 |

### Dãy trọ và phòng
| Method | URL | Vai trò | Mã |
|---|---|---|---|
| GET | `/api/buildings/public` | Công khai | 200 |
| GET | `/api/buildings/public/:id` | Công khai | 200, 400, 404 |
| GET | `/api/buildings` | owner | 200 |
| POST | `/api/buildings` | owner | 201, 400, 503 |
| PUT | `/api/buildings/:id` | owner | 200, 400, 404, 503 |
| DELETE | `/api/buildings/:id` | owner | 200, 400, 404, 409 |
| GET | `/api/rooms?q&status&buildingId&region&minPrice&maxPrice&minArea&maxArea&sortPrice&page&limit` | Công khai (khách chỉ thấy phòng trống; owner thấy phòng của mình) | 200, 400 |
| GET | `/api/rooms/:id` | Công khai | 200, 400, 403, 404 |
| POST | `/api/rooms` | owner | 201, 400, 403, 409, 503 |
| PUT | `/api/rooms/:id` | owner | 200, 400, 403, 404, 409, 503 |
| DELETE | `/api/rooms/:id` | owner | 200, 400, 403, 404, 409 |

### Hợp đồng và liên hệ
| Method | URL | Vai trò | Mã |
|---|---|---|---|
| GET | `/api/contracts?status&q` | owner, tenant | 200, 400 |
| POST | `/api/contracts` | owner | 201, 400, 403, 404, 409 |
| GET | `/api/contracts/:id/settlement` | owner | 200, 400, 403, 404 |
| PATCH | `/api/contracts/:id/rent` | owner | 200, 400, 403, 404, 409 |
| PATCH | `/api/contracts/:id/allow-end` | owner | 200, 400, 403, 404 |
| PATCH | `/api/contracts/:id/end` | owner, tenant | 200, 400, 403, 404, 409 |
| POST | `/api/contacts` | Công khai | 201, 400 |
| GET | `/api/contacts?status=` | owner | 200, 400 |
| PATCH | `/api/contacts/:id/status` | owner | 200, 400, 404 |
| DELETE | `/api/contacts/:id` | owner | 200, 400, 404 |

### Người thuê và sửa chữa
| Method | URL | Vai trò | Mã |
|---|---|---|---|
| GET | `/api/tenant/overview` | tenant | 200 |
| GET | `/api/tenant/contracts/active` | tenant | 200 |
| POST | `/api/repairs` (multipart) | tenant | 201, 400, 403, 503 |
| GET | `/api/repairs/mine` | tenant | 200 |
| DELETE | `/api/repairs/:id` | tenant | 200, 400, 403, 404 |
| GET | `/api/repairs?status&page&limit` | owner | 200 |
| PATCH | `/api/repairs/:id/status` | owner | 200, 400, 403, 404 |

### Hóa đơn và thống kê
| Method | URL | Vai trò | Mã |
|---|---|---|---|
| POST | `/api/invoices` (mỗi request một phòng) | owner | 201, 400, 403, 404, 409 |
| GET | `/api/invoices?view=todo\|month\|all&month&status&page&limit` | owner | 200 |
| PATCH | `/api/invoices/:id` | owner | 200, 400, 403, 404 |
| DELETE | `/api/invoices/:id` | owner | 200, 400, 403, 404, 409 |
| PATCH | `/api/invoices/:id/issue` | owner | 200, 400, 403, 404 |
| PATCH | `/api/invoices/:id/pay` | owner | 200, 400, 403, 404 |
| GET | `/api/invoices/mine?month&status&page&limit` (tối đa 50/trang, kèm `summary`) | tenant | 200 |
| GET | `/api/invoices/:id` | tenant, owner | 200, 400, 403, 404 |
| GET | `/api/stats/summary` | owner | 200 |
| GET | `/api/stats/overdue` (mọi phòng đang nợ, kèm phần quá hạn) | owner | 200 |
| GET | `/api/stats/revenue?year=YYYY` | owner | 200, 400 |
| GET | `/api/stats/latest-readings?month=YYYY-MM` | owner | 200 |
| GET | `/api/stats/billable-rooms?month=YYYY-MM` | owner | 200, 400 |

### Không gia hạn và thông báo
| Method | URL | Vai trò | Mã |
|---|---|---|---|
| POST | `/api/non-renewal-requests` | tenant | 201, 400, 403, 404, 409 |
| GET | `/api/non-renewal-requests/mine?contractId=` | tenant | 200, 400 |
| PATCH | `/api/non-renewal-requests/:id/withdraw` | tenant | 200, 400, 403, 404 |
| PATCH | `/api/non-renewal-requests/:id/acknowledge` (chưa có giao diện) | owner | 200, 400, 403, 404 |
| GET | `/api/notifications?category&unread&page&limit` | tenant, owner | 200, 400 |
| GET | `/api/notifications/unread-count` | tenant, owner | 200 |
| PATCH | `/api/notifications/read-all` | tenant, owner | 200 |
| PATCH | `/api/notifications/:id/read` | tenant, owner | 200, 400, 404 |
| DELETE | `/api/notifications/:id` | tenant, owner | 200, 400, 404 |
| POST | `/api/notifications/dev/simulate` (chỉ ngoài production) | tenant, owner | 201, 400 |

## 5. Aggregation Pipeline

| Mục đích | Các stage chính |
|---|---|
| Doanh thu theo tháng | `$match` (paid, phòng của chủ, năm) → `$group` theo `month` → `$sort` |
| Phòng đang nợ | `$match` issued → `$addFields` hạn thực tế → `$sort` → `$group` theo `roomId` → `$lookup` rooms → `$unwind` → `$project` → `$sort` |
| Số phòng theo trạng thái | `$match` → `$group` theo `status` |
| Thống kê theo dãy trọ | `$group` theo `buildingId` (`$sum`, `$min`, `$max`, `$push`) |
| Danh sách phòng | `$match` → `$lookup` buildings → `$unwind` → `$sort` → `$skip` → `$limit` |
| Chỉ số mới nhất | `$match` → `$sort` → `$group` (`$first`) |
| Tổng hợp hóa đơn người thuê / công nợ hợp đồng | `$match` → `$group` |
