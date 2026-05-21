// includes/template.js - Render HTML thủ công (không dùng framework)
const { CONFIG, e, formatPrice } = require('./config');

// ── Layout chính (sidebar + topbar) ──
function layout(content, options = {}) {
    const { title = CONFIG.SITE_NAME, active = '', user = {}, flash = {} } = options;

    const flashHTML = flash.success
        ? `<div class="alert alert-success">✅ ${e(flash.success)}</div>`
        : flash.error
        ? `<div class="alert alert-error">❌ ${e(flash.error)}</div>`
        : '';

    const menu = [
        { key: 'dashboard',  href: '/',             icon: '📊', label: 'Dashboard' },
        { key: 'products',   href: '/products',      icon: '📦', label: 'Sản phẩm' },
        { key: 'categories', href: '/categories',    icon: '📂', label: 'Danh mục' },
    ];

    const menuHTML = menu.map(m => `
        <a href="${m.href}" class="nav-link ${active === m.key ? 'active' : ''}">
            <span class="icon">${m.icon}</span> ${m.label}
        </a>
    `).join('');

    const initial = (user.name || 'A')[0].toUpperCase();

    return `<!DOCTYPE html>
<html lang="vi">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${e(title)} | ${CONFIG.SITE_NAME}</title>
    <link rel="stylesheet" href="/css/style.css">
</head>
<body>
<div class="app-layout">
    <aside class="sidebar">
        <div class="sidebar-logo">
            <span>📦</span>
            <div>
                <div>${CONFIG.SITE_NAME}</div>
                <div style="font-size:10px;font-weight:400;opacity:.4;">Node.js + MongoDB</div>
            </div>
        </div>
        <nav>
            <div class="nav-section">Menu chính</div>
            ${menuHTML}
            <div class="nav-section" style="margin-top:8px;">Hệ thống</div>
            <a href="/logout" class="nav-link" style="color:rgba(255,100,100,.7);">
                <span class="icon">🚪</span> Đăng xuất
            </a>
        </nav>
        <div class="sidebar-footer">
            <div class="user-info">
                <div class="user-avatar">${initial}</div>
                <div>
                    <div class="user-name">${e(user.name || '')}</div>
                    <div class="user-role">Quản trị viên</div>
                </div>
            </div>
        </div>
    </aside>

    <div class="main-content">
        <div class="topbar">
            <div class="topbar-title">${e(title)}</div>
            <div class="topbar-right">👤 ${e(user.name || '')}</div>
        </div>
        <div class="page-body">
            ${flashHTML}
            ${content}
        </div>
    </div>
</div>
<script src="/js/main.js"></script>
</body>
</html>`;
}

// ── Trang Login ──
function loginPage(error = '') {
    return `<!DOCTYPE html>
<html lang="vi">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Đăng nhập | ${CONFIG.SITE_NAME}</title>
    <link rel="stylesheet" href="/css/style.css">
</head>
<body>
<div class="login-page">
    <div class="login-card">
        <div class="login-logo">
            <div class="icon">📦</div>
            <h1>${CONFIG.SITE_NAME}</h1>
            <p>Node.js + MongoDB</p>
        </div>
        ${error ? `<div class="alert alert-error">❌ ${e(error)}</div>` : ''}
        <form method="POST" action="/login">
            <div class="form-group" style="margin-bottom:14px;">
                <label>Email</label>
                <input class="form-control" type="email" name="email"
                       placeholder="admin@gmail.com" required autofocus>
            </div>
            <div class="form-group" style="margin-bottom:20px;">
                <label>Mật khẩu</label>
                <input class="form-control" type="password" name="password"
                       placeholder="••••••••" required>
            </div>
            <button type="submit" class="btn btn-primary"
                    style="width:100%;justify-content:center;padding:11px;">
                Đăng nhập →
            </button>
        </form>
        <div style="text-align:center;margin-top:16px;font-size:12px;color:var(--text-3);">
            Demo: admin@gmail.com / admin123
        </div>
    </div>
</div>
</body>
</html>`;
}

// ── Dashboard ──
function dashboardPage(stats, recent, lowStock) {
    const recentRows = recent.map(p => `
        <tr>
            <td>
                <div class="prod-info">
                    <div class="prod-img">
                        ${p.image ? `<img src="/uploads/${e(p.image)}">` : '📦'}
                    </div>
                    <div>
                        <div class="prod-name">${e(p.name)}</div>
                        <div class="prod-cat">${e(p.cat_name || '')}</div>
                    </div>
                </div>
            </td>
            <td style="font-weight:600;color:var(--primary);">${formatPrice(p.price)}</td>
            <td>${p.stock}</td>
        </tr>
    `).join('');

    const lowRows = lowStock.map(p => `
        <tr>
            <td style="font-weight:500;">${e(p.name)}</td>
            <td><span class="badge badge-info">${e(p.cat_name || '')}</span></td>
            <td>
                <span class="badge ${p.stock === 0 ? 'badge-danger' : 'badge-warning'}">
                    ${p.stock === 0 ? 'Hết hàng' : p.stock + ' còn'}
                </span>
            </td>
        </tr>
    `).join('') || '<tr><td colspan="3" style="text-align:center;color:var(--text-3);padding:20px;">✅ Tất cả sản phẩm còn đủ hàng</td></tr>';

    return `
    <div class="stats-grid">
        <div class="stat-card">
            <div class="stat-icon-box blue">📦</div>
            <div><div class="stat-label">Tổng sản phẩm</div><div class="stat-value">${stats.total}</div></div>
        </div>
        <div class="stat-card">
            <div class="stat-icon-box green">📂</div>
            <div><div class="stat-label">Danh mục</div><div class="stat-value">${stats.cats}</div></div>
        </div>
        <div class="stat-card">
            <div class="stat-icon-box orange">⚠️</div>
            <div><div class="stat-label">Sắp hết (≤5)</div><div class="stat-value" style="color:var(--warning);">${stats.low}</div></div>
        </div>
        <div class="stat-card">
            <div class="stat-icon-box red">❌</div>
            <div><div class="stat-label">Hết hàng</div><div class="stat-value" style="color:var(--danger);">${stats.out}</div></div>
        </div>
    </div>

    <div style="display:grid;grid-template-columns:1fr 1fr;gap:20px;">
        <div class="card">
            <div class="card-header">
                <h3>🆕 Sản phẩm mới thêm</h3>
                <a href="/products" class="btn btn-ghost btn-sm">Xem tất cả</a>
            </div>
            <div class="table-wrap">
                <table>
                    <thead><tr><th>Sản phẩm</th><th>Giá</th><th>Kho</th></tr></thead>
                    <tbody>${recentRows || '<tr><td colspan="3" style="text-align:center;padding:20px;color:var(--text-3);">Chưa có sản phẩm</td></tr>'}</tbody>
                </table>
            </div>
        </div>
        <div class="card">
            <div class="card-header">
                <h3>⚠️ Sắp hết hàng</h3>
                <a href="/products?filter=low" class="btn btn-ghost btn-sm">Xem tất cả</a>
            </div>
            <div class="table-wrap">
                <table>
                    <thead><tr><th>Sản phẩm</th><th>Danh mục</th><th>Kho</th></tr></thead>
                    <tbody>${lowRows}</tbody>
                </table>
            </div>
        </div>
    </div>`;
}

// ── Danh sách sản phẩm ──
function productsListPage(products, cats, query, total, pages, page) {
    const catOptions = cats.map(c =>
        `<option value="${c._id}" ${query.cat === String(c._id) ? 'selected' : ''}>${e(c.name)}</option>`
    ).join('');

    const rows = products.map(p => `
        <tr>
            <td style="color:var(--text-3);font-size:12px;">#${String(p._id).slice(-6)}</td>
            <td>
                <div class="prod-info">
                    <div class="prod-img">
                        ${p.image ? `<img src="/uploads/${e(p.image)}">` : '📦'}
                    </div>
                    <div>
                        <div class="prod-name">${e(p.name)}</div>
                        ${p.description ? `<div class="prod-cat">${e(p.description.substring(0,50))}...</div>` : ''}
                    </div>
                </div>
            </td>
            <td><span class="badge badge-info">${e(p.cat_name || '—')}</span></td>
            <td style="font-weight:600;color:var(--primary);">${formatPrice(p.price)}</td>
            <td>
                <span class="badge ${p.stock === 0 ? 'badge-danger' : p.stock <= 5 ? 'badge-warning' : p.stock <= 10 ? 'badge-warning' : 'badge-success'}">
                    ${p.stock === 0 ? 'Hết hàng' : p.stock + ' cái'}
                </span>
            </td>
            <td style="color:var(--text-3);font-size:12px;">${new Date(p.createdAt).toLocaleDateString('vi-VN')}</td>
            <td>
                <div class="td-actions">
                    <a href="/products/edit/${p._id}" class="btn btn-ghost btn-sm btn-icon" title="Sửa">✏️</a>
                    <a href="/products/delete/${p._id}" data-name="${e(p.name)}"
                       class="btn btn-danger btn-sm btn-icon delete-btn" title="Xóa">🗑</a>
                </div>
            </td>
        </tr>
    `).join('') || `
        <tr><td colspan="7">
            <div class="empty-state">
                <div class="empty-icon">📦</div>
                <h3>Không tìm thấy sản phẩm</h3>
            </div>
        </td></tr>`;

    const paginationHTML = pages > 1 ? Array.from({length: pages}, (_, i) => i + 1).map(i =>
        `<a href="/products?s=${query.s||''}&cat=${query.cat||''}&filter=${query.filter||''}&page=${i}"
            class="page-link ${i === page ? 'active' : ''}">${i}</a>`
    ).join('') : '';

    return `
    <div class="filter-bar">
        <form method="GET" action="/products" style="display:contents;">
            <div class="search-input-wrap">
                <span class="search-icon">🔍</span>
                <input class="search-input" type="text" name="s"
                       value="${e(query.s || '')}" placeholder="Tìm tên sản phẩm...">
            </div>
            <select class="filter-select" name="cat" onchange="this.form.submit()">
                <option value="">Tất cả danh mục</option>
                ${catOptions}
            </select>
            <select class="filter-select" name="filter" onchange="this.form.submit()">
                <option value="">Tất cả trạng thái</option>
                <option value="low" ${query.filter==='low'?'selected':''}>⚠️ Sắp hết (≤10)</option>
                <option value="nostock" ${query.filter==='nostock'?'selected':''}>❌ Hết hàng</option>
            </select>
            <button class="btn btn-primary btn-sm" type="submit">Lọc</button>
            ${query.s || query.cat || query.filter
                ? `<a href="/products" class="btn btn-ghost btn-sm">✕ Xóa lọc</a>` : ''}
        </form>
        <div style="margin-left:auto;">
            <a href="/products/add" class="btn btn-primary">➕ Thêm sản phẩm</a>
        </div>
    </div>

    <div class="card">
        <div class="card-header">
            <h3>📦 Danh sách sản phẩm</h3>
            <span style="font-size:12px;color:var(--text-3);">Tổng: <strong>${total}</strong> sản phẩm</span>
        </div>
        <div class="table-wrap">
            <table>
                <thead>
                    <tr><th>#</th><th>Sản phẩm</th><th>Danh mục</th><th>Giá bán</th><th>Tồn kho</th><th>Ngày thêm</th><th>Thao tác</th></tr>
                </thead>
                <tbody>${rows}</tbody>
            </table>
        </div>
        ${pages > 1 ? `<div style="padding:12px 20px;border-top:1px solid var(--border);">
            <div class="pagination" style="padding:0;">${paginationHTML}</div>
        </div>` : ''}
    </div>`;
}

// ── Form thêm/sửa sản phẩm ──
function productFormPage(product, cats, action) {
    const isEdit = action === 'edit';
    const catOptions = cats.map(c =>
        `<option value="${c._id}" ${product && String(product.category_id) === String(c._id) ? 'selected' : ''}>${e(c.name)}</option>`
    ).join('');

    const formAction = isEdit ? `/products/edit/${product._id}` : '/products/add';

    return `
    <div style="max-width:700px;">
        <div style="margin-bottom:16px;">
            <a href="/products" class="btn btn-ghost btn-sm">← Quay lại</a>
        </div>
        <div class="card">
            <div class="card-header">
                <h3>${isEdit ? '✏️ Sửa sản phẩm' : '➕ Thêm sản phẩm mới'}</h3>
            </div>
            <div class="card-body">
                <form method="POST" action="${formAction}" enctype="multipart/form-data" id="product-form">
                    <input type="hidden" name="current_image" value="${e(product?.image || '')}">
                    <div class="form-grid">
                        <div class="form-group full">
                            <label>Tên sản phẩm *</label>
                            <input class="form-control" type="text" name="name"
                                   value="${e(product?.name || '')}"
                                   placeholder="VD: iPhone 15 Pro Max" required autofocus>
                        </div>
                        <div class="form-group">
                            <label>Danh mục *</label>
                            <select class="form-control filter-select" name="category_id" required style="width:100%">
                                <option value="">-- Chọn danh mục --</option>
                                ${catOptions}
                            </select>
                        </div>
                        <div class="form-group">
                            <label>Giá bán (VNĐ) *</label>
                            <input class="form-control" type="number" name="price"
                                   value="${product?.price || ''}"
                                   placeholder="VD: 29990000" min="0" required>
                        </div>
                        <div class="form-group">
                            <label>Tồn kho *</label>
                            <input class="form-control" type="number" name="stock"
                                   value="${product?.stock ?? 0}" min="0" required>
                        </div>
                        <div class="form-group">
                            <label>Hình ảnh</label>
                            <div class="img-upload-box" onclick="document.getElementById('img_input').click()">
                                <img id="img_preview" class="img-preview ${product?.image ? 'show' : ''}"
                                     src="${product?.image ? '/uploads/' + e(product.image) : ''}">
                                <div id="upload_text" style="font-size:13px;color:var(--text-3);">
                                    📁 Click để chọn ảnh<br>
                                    <span style="font-size:11px;">JPG, PNG, WebP · Tối đa 5MB</span>
                                </div>
                            </div>
                            <input type="file" id="img_input" name="image" accept="image/*" style="display:none">
                        </div>
                        <div class="form-group full">
                            <label>Mô tả</label>
                            <textarea class="form-control" name="description"
                                      placeholder="Mô tả chi tiết sản phẩm...">${e(product?.description || '')}</textarea>
                        </div>
                    </div>
                    <div class="form-actions">
                        <button type="submit" class="btn btn-primary">
                            💾 ${isEdit ? 'Cập nhật' : 'Thêm sản phẩm'}
                        </button>
                        <a href="/products" class="btn btn-ghost">Hủy</a>
                    </div>
                </form>
            </div>
        </div>
    </div>`;
}

// ── Trang danh mục ──
function categoriesPage(cats) {
    const rows = cats.map(c => `
        <tr>
            <td style="color:var(--text-3);font-size:12px;">#${String(c._id).slice(-6)}</td>
            <td style="font-weight:600;">📂 ${e(c.name)}</td>
            <td><span class="badge badge-info">${c.product_count} sản phẩm</span></td>
            <td style="color:var(--text-3);font-size:12px;">${new Date(c.createdAt).toLocaleDateString('vi-VN')}</td>
            <td>
                <div class="td-actions">
                    <a href="/categories/edit/${c._id}" class="btn btn-ghost btn-sm btn-icon">✏️</a>
                    <a href="/categories/delete/${c._id}" data-name="${e(c.name)}"
                       class="btn btn-danger btn-sm btn-icon delete-btn">🗑</a>
                </div>
            </td>
        </tr>
    `).join('') || '<tr><td colspan="5" style="text-align:center;padding:20px;color:var(--text-3);">Chưa có danh mục</td></tr>';

    return `
    <div style="display:grid;grid-template-columns:1fr 340px;gap:20px;align-items:start;">
        <div class="card">
            <div class="card-header">
                <h3>📂 Danh sách danh mục</h3>
                <span style="font-size:12px;color:var(--text-3);">${cats.length} danh mục</span>
            </div>
            <div class="table-wrap">
                <table>
                    <thead><tr><th>#</th><th>Tên danh mục</th><th>Số SP</th><th>Ngày tạo</th><th>Thao tác</th></tr></thead>
                    <tbody>${rows}</tbody>
                </table>
            </div>
        </div>
        <div class="card" style="position:sticky;top:70px;">
            <div class="card-header"><h3>➕ Thêm danh mục</h3></div>
            <div class="card-body">
                <form method="POST" action="/categories/add">
                    <div class="form-group" style="margin-bottom:16px;">
                        <label>Tên danh mục *</label>
                        <input class="form-control" type="text" name="name"
                               placeholder="VD: Điện thoại, Laptop..." required autofocus>
                    </div>
                    <button type="submit" class="btn btn-primary" style="width:100%;justify-content:center;">
                        💾 Thêm danh mục
                    </button>
                </form>
            </div>
        </div>
    </div>`;
}

// ── Form sửa danh mục ──
function categoryEditPage(cat) {
    return `
    <div style="max-width:400px;">
        <div style="margin-bottom:16px;">
            <a href="/categories" class="btn btn-ghost btn-sm">← Quay lại</a>
        </div>
        <div class="card">
            <div class="card-header"><h3>✏️ Sửa danh mục</h3></div>
            <div class="card-body">
                <form method="POST" action="/categories/edit/${cat._id}">
                    <div class="form-group" style="margin-bottom:16px;">
                        <label>Tên danh mục *</label>
                        <input class="form-control" type="text" name="name"
                               value="${e(cat.name)}" required autofocus>
                    </div>
                    <div style="display:flex;gap:10px;">
                        <button type="submit" class="btn btn-primary">💾 Cập nhật</button>
                        <a href="/categories" class="btn btn-ghost">Hủy</a>
                    </div>
                </form>
            </div>
        </div>
    </div>`;
}

module.exports = { layout, loginPage, dashboardPage, productsListPage, productFormPage, categoriesPage, categoryEditPage };
