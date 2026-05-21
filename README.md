# 📦 Product Manager - Node.js + MongoDB

Web quản lý sản phẩm xây dựng bằng **Node.js thuần** (không framework) + **MongoDB**.

---

## 📁 Cấu trúc thư mục

```
product-manager-node/
├── server.js               # Server chính - HTTP routing
├── includes/
│   ├── config.js           # Kết nối MongoDB + helper functions
│   └── template.js         # Render HTML (thay template engine)
├── public/
│   ├── css/style.css       # Stylesheet
│   ├── js/main.js          # JavaScript frontend
│   └── uploads/            # Ảnh sản phẩm
└── package.json
```

---

## ⚡ Cài đặt & Chạy

### Yêu cầu
- **Node.js** >= 16 → https://nodejs.org
- **MongoDB** >= 5.0 → https://www.mongodb.com/try/download/community

### Các bước

```bash
# 1. Clone repo
git clone <repo-url>
cd product-manager-node

# 2. Cài dependencies
npm install

# 3. Đảm bảo MongoDB đang chạy
mongod

# 4. Chạy server
npm start

# 5. Mở trình duyệt
# http://localhost:3000
```

### Tài khoản mặc định
| Email | Mật khẩu |
|-------|----------|
| admin@gmail.com | admin123 |

> Dữ liệu mẫu được tạo tự động khi chạy lần đầu!

---

## 🔑 Điểm khác biệt so với bản PHP

| | PHP + MySQL | Node.js + MongoDB |
|--|-------------|-------------------|
| Server | Apache (XAMPP) | Node.js HTTP module |
| Database | MySQL (quan hệ) | MongoDB (NoSQL) |
| Template | PHP native | Template functions (JS) |
| ID | INT auto increment | ObjectId (24 ký tự hex) |
| Query | SQL | MongoDB Aggregation Pipeline |
| Chạy | XAMPP | `node server.js` |

---

## ✨ Tính năng

- 📊 Dashboard thống kê (tổng SP, danh mục, sắp hết, hết hàng)
- 📦 CRUD sản phẩm + upload ảnh + tìm kiếm + lọc + phân trang
- 📂 CRUD danh mục
- 🔐 Đăng nhập / Đăng xuất (session + bcrypt)
- ⚡ AJAX xóa (không reload trang)
