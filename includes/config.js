// includes/config.js
const { MongoClient, ObjectId } = require('mongodb');

const CONFIG = {
    MONGO_URI: 'mongodb+srv://hvd:At$452012@cluster0.bgjsvpm.mongodb.net/?appName=Cluster0',
    DB_NAME:   'product_manager',
    PORT:      3000,
    SITE_URL:  'http://localhost:3000',
    SITE_NAME: 'Quản Lý Sản Phẩm',
    SESSION_SECRET: 'product_manager_secret_key',
    ITEMS_PER_PAGE: 8,
};

// ── Singleton MongoDB connection ──
let _db = null;
async function getDB() {
    if (!_db) {
        const client = new MongoClient(CONFIG.MONGO_URI);
        await client.connect();
        _db = client.db(CONFIG.DB_NAME);
    }
    return _db;
}

// ── Format tiền VNĐ ──
function formatPrice(price) {
    return new Intl.NumberFormat('vi-VN').format(price) + 'đ';
}

// ── Escape HTML chống XSS ──
function e(str) {
    if (str === null || str === undefined) return '';
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#x27;');
}

// ── Parse body từ POST request ──
function parseBody(req) {
    return new Promise((resolve, reject) => {
        let body = '';
        req.on('data', chunk => body += chunk.toString());
        req.on('end', () => {
            try {
                const params = new URLSearchParams(body);
                const obj = {};
                for (const [k, v] of params.entries()) obj[k] = v;
                resolve(obj);
            } catch {
                resolve({});
            }
        });
        req.on('error', reject);
    });
}

// ── Parse query string từ URL ──
function parseQuery(url) {
    const idx = url.indexOf('?');
    if (idx === -1) return {};
    const params = new URLSearchParams(url.slice(idx + 1));
    const obj = {};
    for (const [k, v] of params.entries()) obj[k] = v;
    return obj;
}

// ── Lấy pathname từ URL ──
function getPath(url) {
    return url.split('?')[0];
}

// ── Send JSON response ──
function jsonRes(res, success, message, data = {}) {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ success, message, ...data }));
}

// ── Redirect ──
function redirect(res, url) {
    res.writeHead(302, { Location: url });
    res.end();
}

// ── Parse session từ cookie ──
function getSession(req) {
    const cookieHeader = req.headers.cookie || '';
    const cookies = {};
    cookieHeader.split(';').forEach(c => {
        const [k, v] = c.trim().split('=');
        if (k && v) cookies[k.trim()] = decodeURIComponent(v.trim());
    });

    try {
        const raw = cookies['session'];
        if (!raw) return {};
        return JSON.parse(Buffer.from(raw, 'base64').toString('utf8'));
    } catch {
        return {};
    }
}

// ── Set session vào cookie ──
function setSession(res, session, existingCookies = '') {
    const encoded = Buffer.from(JSON.stringify(session)).toString('base64');
    res.setHeader('Set-Cookie', `session=${encoded}; Path=/; HttpOnly`);
}

// ── Clear session ──
function clearSession(res) {
    res.setHeader('Set-Cookie', 'session=; Path=/; HttpOnly; Max-Age=0');
}

// ── Kiểm tra AJAX request ──
function isAjax(req) {
    return req.headers['x-requested-with'] === 'XMLHttpRequest';
}

module.exports = {
    CONFIG, getDB, ObjectId,
    formatPrice, e, parseBody, parseQuery, getPath,
    jsonRes, redirect, getSession, setSession, clearSession, isAjax
};
