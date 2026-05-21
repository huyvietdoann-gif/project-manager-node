// server.js - Node.js HTTP server thuần (không dùng Express)
const http    = require('http');
const fs      = require('fs');
const path    = require('path');
const bcrypt  = require('bcryptjs');
const multiparty = require('multiparty');

const {
    CONFIG, getDB, ObjectId,
    parseBody, parseQuery, getPath,
    jsonRes, redirect, getSession, setSession, clearSession, isAjax, e
} = require('./includes/config');

const {
    layout, loginPage, dashboardPage,
    productsListPage, productFormPage,
    categoriesPage, categoryEditPage
} = require('./includes/template');

// ── MIME types cho static files ──
const MIME = {
    '.css':  'text/css',
    '.js':   'application/javascript',
    '.png':  'image/png',
    '.jpg':  'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.webp': 'image/webp',
    '.gif':  'image/gif',
    '.ico':  'image/x-icon',
};

// ── Serve static files ──
function serveStatic(res, filePath) {
    const ext  = path.extname(filePath);
    const mime = MIME[ext] || 'text/plain';
    if (!fs.existsSync(filePath)) {
        res.writeHead(404); res.end('Not found'); return;
    }
    res.writeHead(200, { 'Content-Type': mime });
    fs.createReadStream(filePath).pipe(res);
}

// ── Parse multipart form (upload file) ──
function parseMultipart(req) {
    return new Promise((resolve, reject) => {
        const form = new multiparty.Form();
        form.parse(req, (err, fields, files) => {
            if (err) return reject(err);
            const f = {};
            for (const k in fields) f[k] = fields[k][0];
            resolve({ fields: f, files });
        });
    });
}

// ── Upload ảnh ──
async function handleImageUpload(files) {
    if (!files.image || !files.image[0] || !files.image[0].originalFilename) return null;
    const file = files.image[0];
    if (!file.originalFilename) return null;

    const ext     = path.extname(file.originalFilename).toLowerCase();
    const allowed = ['.jpg','.jpeg','.png','.webp','.gif'];
    if (!allowed.includes(ext) || file.size > 5_000_000) return null;

    const fname  = `prod_${Date.now()}${ext}`;
    const dest   = path.join(__dirname, 'public/uploads', fname);
    const srcData = fs.readFileSync(file.path);
    fs.writeFileSync(dest, srcData);
    return fname;
}

// ── Flash message via session ──
function getFlash(session) {
    const flash = session.flash || {};
    delete session.flash;
    return flash;
}
function setFlash(session, type, msg) {
    session.flash = { [type]: msg };
}

// ── HTML response helper ──
function sendHTML(res, html, code = 200) {
    res.writeHead(code, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(html);
}

// ══════════════════════════════════════════
//              ROUTE HANDLERS
// ══════════════════════════════════════════

// ── Auth: Login ──
async function handleLogin(req, res, session) {
    if (req.method === 'GET') {
        return sendHTML(res, loginPage());
    }
    const body = await parseBody(req);
    const { email, password } = body;

    const db   = await getDB();
    const user = await db.collection('users').findOne({ email });
    if (user && await bcrypt.compare(password, user.password)) {
        session.user = { id: String(user._id), name: user.name, email: user.email };
        setSession(res, session);
        return redirect(res, '/');
    }
    sendHTML(res, loginPage('Email hoặc mật khẩu không đúng.'));
}

// ── Auth: Logout ──
function handleLogout(req, res) {
    clearSession(res);
    redirect(res, '/login');
}

// ── Dashboard ──
async function handleDashboard(req, res, session) {
    const db = await getDB();

    const [total, cats, low, out] = await Promise.all([
        db.collection('products').countDocuments({ is_active: true }),
        db.collection('categories').countDocuments(),
        db.collection('products').countDocuments({ is_active: true, stock: { $gt: 0, $lte: 5 } }),
        db.collection('products').countDocuments({ is_active: true, stock: 0 }),
    ]);

    // Sản phẩm mới nhất (JOIN categories)
    const recent = await db.collection('products').aggregate([
        { $match: { is_active: true } },
        { $sort: { createdAt: -1 } },
        { $limit: 5 },
        { $lookup: { from: 'categories', localField: 'category_id', foreignField: '_id', as: 'cat' } },
        { $addFields: { cat_name: { $arrayElemAt: ['$cat.name', 0] } } },
    ]).toArray();

    // Sản phẩm sắp hết
    const lowStock = await db.collection('products').aggregate([
        { $match: { is_active: true, stock: { $lte: 10 } } },
        { $sort: { stock: 1 } },
        { $limit: 5 },
        { $lookup: { from: 'categories', localField: 'category_id', foreignField: '_id', as: 'cat' } },
        { $addFields: { cat_name: { $arrayElemAt: ['$cat.name', 0] } } },
    ]).toArray();

    const flash = getFlash(session);
    setSession(res, session);
    const content = dashboardPage({ total, cats, low, out }, recent, lowStock);
    sendHTML(res, layout(content, { title: 'Dashboard', active: 'dashboard', user: session.user, flash }));
}

// ── Products: Danh sách ──
async function handleProductsList(req, res, session) {
    const db    = await getDB();
    const query = parseQuery(req.url);
    const page  = Math.max(1, parseInt(query.page) || 1);
    const per   = CONFIG.ITEMS_PER_PAGE;

    // Build filter
    const filter = { is_active: true };
    if (query.s)   filter.name = { $regex: query.s, $options: 'i' };
    if (query.cat) filter.category_id = new ObjectId(query.cat);
    if (query.filter === 'low')     filter.stock = { $lte: 10 };
    if (query.filter === 'nostock') filter.stock = 0;

    const total = await db.collection('products').countDocuments(filter);
    const pages = Math.max(1, Math.ceil(total / per));

    // Aggregate với category name
    const products = await db.collection('products').aggregate([
        { $match: filter },
        { $sort: { createdAt: -1 } },
        { $skip: (page - 1) * per },
        { $limit: per },
        { $lookup: { from: 'categories', localField: 'category_id', foreignField: '_id', as: 'cat' } },
        { $addFields: { cat_name: { $arrayElemAt: ['$cat.name', 0] } } },
    ]).toArray();

    const cats  = await db.collection('categories').find().sort({ name: 1 }).toArray();
    const flash = getFlash(session);
    setSession(res, session);
    const content = productsListPage(products, cats, query, total, pages, page);
    sendHTML(res, layout(content, { title: 'Quản lý sản phẩm', active: 'products', user: session.user, flash }));
}

// ── Products: Form thêm/sửa ──
async function handleProductForm(req, res, session, id = null) {
    const db   = await getDB();
    const cats = await db.collection('categories').find().sort({ name: 1 }).toArray();
    let product = null;

    if (id) {
        product = await db.collection('products').findOne({ _id: new ObjectId(id), is_active: true });
        if (!product) { setFlash(session, 'error', 'Không tìm thấy sản phẩm.'); setSession(res, session); return redirect(res, '/products'); }
    }

    const flash = getFlash(session);
    setSession(res, session);
    const content = productFormPage(product, cats, id ? 'edit' : 'add');
    sendHTML(res, layout(content, { title: id ? 'Sửa sản phẩm' : 'Thêm sản phẩm', active: 'products', user: session.user, flash }));
}

// ── Products: Lưu (Thêm/Sửa) ──
async function handleProductSave(req, res, session, id = null) {
    const { fields, files } = await parseMultipart(req);
    const { name, category_id, price, stock, description, current_image } = fields;

    if (!name || !category_id || price === undefined) {
        setFlash(session, 'error', 'Vui lòng điền đầy đủ thông tin bắt buộc.');
        setSession(res, session);
        return redirect(res, id ? `/products/edit/${id}` : '/products/add');
    }

    // Xử lý upload ảnh
    let image = current_image || null;
    const uploaded = await handleImageUpload(files);
    if (uploaded) image = uploaded;

    const db   = await getDB();
    const data = {
        name:        name.trim(),
        category_id: new ObjectId(category_id),
        price:       parseInt(price) || 0,
        stock:       parseInt(stock) || 0,
        description: (description || '').trim(),
        image,
    };

    if (id) {
        await db.collection('products').updateOne(
            { _id: new ObjectId(id) },
            { $set: { ...data, updatedAt: new Date() } }
        );
        setFlash(session, 'success', `Đã cập nhật sản phẩm "${name}".`);
    } else {
        await db.collection('products').insertOne({
            ...data, is_active: true, createdAt: new Date()
        });
        setFlash(session, 'success', `Đã thêm sản phẩm "${name}" thành công.`);
    }

    setSession(res, session);
    redirect(res, '/products');
}

// ── Products: Xóa ──
async function handleProductDelete(req, res, session, id) {
    const db = await getDB();
    await db.collection('products').updateOne(
        { _id: new ObjectId(id) },
        { $set: { is_active: false } }
    );

    if (isAjax(req)) return jsonRes(res, true, 'Đã xóa sản phẩm.');
    setFlash(session, 'success', 'Đã xóa sản phẩm.');
    setSession(res, session);
    redirect(res, '/products');
}

// ── Categories: Danh sách ──
async function handleCategoriesList(req, res, session) {
    const db   = await getDB();
    const cats = await db.collection('categories').aggregate([
        { $lookup: { from: 'products', let: { cid: '$_id' }, pipeline: [
            { $match: { $expr: { $and: [{ $eq: ['$category_id', '$$cid'] }, { $eq: ['$is_active', true] }] } } }
        ], as: 'prods' } },
        { $addFields: { product_count: { $size: '$prods' } } },
        { $sort: { name: 1 } },
    ]).toArray();

    const flash = getFlash(session);
    setSession(res, session);
    const content = categoriesPage(cats);
    sendHTML(res, layout(content, { title: 'Quản lý danh mục', active: 'categories', user: session.user, flash }));
}

// ── Categories: Thêm ──
async function handleCategoryAdd(req, res, session) {
    const body = await parseBody(req);
    const name = (body.name || '').trim();
    if (!name) { setFlash(session, 'error', 'Tên danh mục không được để trống.'); setSession(res, session); return redirect(res, '/categories'); }

    const db = await getDB();
    const exists = await db.collection('categories').findOne({ name });
    if (exists) { setFlash(session, 'error', `Danh mục "${name}" đã tồn tại!`); setSession(res, session); return redirect(res, '/categories'); }

    await db.collection('categories').insertOne({ name, createdAt: new Date() });
    setFlash(session, 'success', `Đã thêm danh mục "${name}".`);
    setSession(res, session);
    redirect(res, '/categories');
}

// ── Categories: Form sửa ──
async function handleCategoryEditForm(req, res, session, id) {
    const db  = await getDB();
    const cat = await db.collection('categories').findOne({ _id: new ObjectId(id) });
    if (!cat) { setFlash(session, 'error', 'Không tìm thấy danh mục.'); setSession(res, session); return redirect(res, '/categories'); }

    const flash = getFlash(session);
    setSession(res, session);
    const content = categoryEditPage(cat);
    sendHTML(res, layout(content, { title: 'Sửa danh mục', active: 'categories', user: session.user, flash }));
}

// ── Categories: Lưu sửa ──
async function handleCategoryEditSave(req, res, session, id) {
    const body = await parseBody(req);
    const name = (body.name || '').trim();
    if (!name) { setFlash(session, 'error', 'Tên không được để trống.'); setSession(res, session); return redirect(res, `/categories/edit/${id}`); }

    const db = await getDB();
    await db.collection('categories').updateOne({ _id: new ObjectId(id) }, { $set: { name } });
    setFlash(session, 'success', `Đã cập nhật danh mục "${name}".`);
    setSession(res, session);
    redirect(res, '/categories');
}

// ── Categories: Xóa ──
async function handleCategoryDelete(req, res, session, id) {
    const db  = await getDB();
    const cnt = await db.collection('products').countDocuments({ category_id: new ObjectId(id), is_active: true });
    if (cnt > 0) {
        if (isAjax(req)) return jsonRes(res, false, 'Không thể xóa danh mục đang có sản phẩm!');
        setFlash(session, 'error', 'Không thể xóa danh mục đang có sản phẩm!');
        setSession(res, session);
        return redirect(res, '/categories');
    }
    await db.collection('categories').deleteOne({ _id: new ObjectId(id) });
    if (isAjax(req)) return jsonRes(res, true, 'Đã xóa danh mục.');
    setFlash(session, 'success', 'Đã xóa danh mục.');
    setSession(res, session);
    redirect(res, '/categories');
}

// ══════════════════════════════════════════
//              MAIN ROUTER
// ══════════════════════════════════════════
const server = http.createServer(async (req, res) => {
    const urlPath = getPath(req.url);
    const method  = req.method;
    const session = getSession(req);

    // ── Static files ──
    if (urlPath.startsWith('/css/') || urlPath.startsWith('/js/') || urlPath.startsWith('/uploads/')) {
        return serveStatic(res, path.join(__dirname, 'public', urlPath));
    }

    // ── Auth routes (không cần login) ──
    if (urlPath === '/login')  return handleLogin(req, res, session);
    if (urlPath === '/logout') return handleLogout(req, res);

    // ── Kiểm tra đăng nhập ──
    if (!session.user) return redirect(res, '/login');

    try {
        // ── Dashboard ──
        if (urlPath === '/' && method === 'GET')
            return await handleDashboard(req, res, session);

        // ── Products ──
        if (urlPath === '/products' && method === 'GET')
            return await handleProductsList(req, res, session);

        if (urlPath === '/products/add' && method === 'GET')
            return await handleProductForm(req, res, session);
        if (urlPath === '/products/add' && method === 'POST')
            return await handleProductSave(req, res, session);

        const editMatch   = urlPath.match(/^\/products\/edit\/([a-f0-9]{24})$/);
        const deleteMatch = urlPath.match(/^\/products\/delete\/([a-f0-9]{24})$/);
        if (editMatch && method === 'GET')  return await handleProductForm(req, res, session, editMatch[1]);
        if (editMatch && method === 'POST') return await handleProductSave(req, res, session, editMatch[1]);
        if (deleteMatch)                    return await handleProductDelete(req, res, session, deleteMatch[1]);

        // ── Categories ──
        if (urlPath === '/categories' && method === 'GET')
            return await handleCategoriesList(req, res, session);
        if (urlPath === '/categories/add' && method === 'POST')
            return await handleCategoryAdd(req, res, session);

        const catEditMatch   = urlPath.match(/^\/categories\/edit\/([a-f0-9]{24})$/);
        const catDeleteMatch = urlPath.match(/^\/categories\/delete\/([a-f0-9]{24})$/);
        if (catEditMatch && method === 'GET')  return await handleCategoryEditForm(req, res, session, catEditMatch[1]);
        if (catEditMatch && method === 'POST') return await handleCategoryEditSave(req, res, session, catEditMatch[1]);
        if (catDeleteMatch)                    return await handleCategoryDelete(req, res, session, catDeleteMatch[1]);

        // ── 404 ──
        res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(`<h2>404 - Trang không tồn tại</h2><a href="/">← Về trang chủ</a>`);

    } catch (err) {
        console.error('❌ Server error:', err);
        res.writeHead(500, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(`<h2>500 - Lỗi server</h2><pre>${err.message}</pre>`);
    }
});

// ── Start server ──
server.listen(CONFIG.PORT, async () => {
    console.log(`\n⚡ Product Manager (Node.js + MongoDB)`);
    console.log(`🌐 http://localhost:${CONFIG.PORT}`);
    console.log(`📦 Database: ${CONFIG.DB_NAME}\n`);

    // Seed data nếu DB trống
    try {
        const db   = await getDB();
        const cnt  = await db.collection('users').countDocuments();
        if (cnt === 0) {
            const hash = await bcrypt.hash('admin123', 10);
            await db.collection('users').insertOne({ name: 'Admin', email: 'admin@gmail.com', password: hash, createdAt: new Date() });

            const catIds = await db.collection('categories').insertMany([
                { name: 'Điện thoại', createdAt: new Date() },
                { name: 'Laptop',     createdAt: new Date() },
                { name: 'Tai nghe',   createdAt: new Date() },
                { name: 'Phụ kiện',   createdAt: new Date() },
            ]);
            const ids = Object.values(catIds.insertedIds);

            await db.collection('products').insertMany([
                { name: 'iPhone 15 Pro Max', category_id: ids[0], price: 34990000, stock: 50, description: 'Chip A17 Pro, camera 48MP.', image: null, is_active: true, createdAt: new Date() },
                { name: 'Samsung Galaxy S24 Ultra', category_id: ids[0], price: 29990000, stock: 30, description: 'Snapdragon 8 Gen 3, camera 200MP.', image: null, is_active: true, createdAt: new Date() },
                { name: 'MacBook Pro 14 M3', category_id: ids[1], price: 54990000, stock: 20, description: 'Apple M3 Pro, RAM 18GB.', image: null, is_active: true, createdAt: new Date() },
                { name: 'Dell XPS 15', category_id: ids[1], price: 45990000, stock: 15, description: 'Intel i7, RAM 16GB.', image: null, is_active: true, createdAt: new Date() },
                { name: 'Sony WH-1000XM5', category_id: ids[2], price: 8990000, stock: 3, description: 'Chống ồn ANC, pin 30h.', image: null, is_active: true, createdAt: new Date() },
                { name: 'Sạc MagSafe 20W', category_id: ids[3], price: 890000, stock: 0, description: 'Sạc không dây 15W.', image: null, is_active: true, createdAt: new Date() },
            ]);

            console.log('✅ Đã tạo dữ liệu mẫu!');
            console.log('📧 admin@gmail.com / admin123\n');
        }
    } catch (e) {
        console.error('⚠️  Không thể kết nối MongoDB:', e.message);
        console.log('👉 Đảm bảo MongoDB đang chạy: mongod\n');
    }
});
