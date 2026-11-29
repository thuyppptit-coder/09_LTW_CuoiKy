# Quản lý nhà trọ

Bài tập lớn cuối kỳ Lập trình Web. Đề 4: Quản lý nhà trọ.

## Công nghệ
React (Vite), React Router, Redux Toolkit, Tailwind, Node.js, Express, MongoDB.

## Cài đặt

### Server
```bash
cd server
npm install --legacy-peer-deps
cp .env.example .env
# rồi điền giá trị thật
npm run dev
```

### Client
```bash
cd client
npm install
cp .env.example .env
npm run dev
```

## Seed dữ liệu
Chạy lệnh sau trong thư mục `server` (lưu ý script sẽ xóa dữ liệu cũ trong DB hiện tại để nạp lại dữ liệu mẫu gồm 4 tài khoản, 2 dãy trọ, 7 phòng, 3 hợp đồng, 4 yêu cầu sửa chữa, 3 liên hệ và 12 hóa đơn 6 tháng):
```bash
cd server
npm run seed
```

## Tài khoản demo
| Vai trò | Email | Mật khẩu | Ghi chú |
|---|---|---|---|
| Chủ trọ (`owner`) | `owner@demo.com` | `123456` | Quản lý toàn bộ dãy trọ, phòng, hợp đồng, hóa đơn, thống kê |
| Người thuê (`tenant`) | `tenant1@demo.com` | `123456` | Đang thuê phòng A101 |
| Người thuê (`tenant`) | `tenant2@demo.com` | `123456` | Đang thuê phòng A102 |
| Người thuê (`tenant`) | `tenant3@demo.com` | `123456` | Hợp đồng cũ phòng B102 (đã kết thúc) |

## Thành viên
- Phạm Phương Thúy - B25DCCC215
- Đặng Phương Thúy - B25DCCC216
- Tống Thị Vân Anh - B24DCCC027