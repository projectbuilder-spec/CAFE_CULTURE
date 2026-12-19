import express from 'express';
import cors from 'cors';
import multer from 'multer';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { db, initSchema } from './db.js';
import { seedIfEmpty } from './seed.js';
import {
  requireAuth,
  requireRole,
  signToken,
  verifyPassword,
  type AuthRequest,
} from './auth.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const UPLOADS_DIR = path.join(__dirname, '..', 'uploads');
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

initSchema();
seedIfEmpty();

const app = express();
const PORT = Number(process.env.PORT || 4000);

app.use(cors());
app.use(express.json({ limit: '5mb' }));
app.use('/uploads', express.static(UPLOADS_DIR));

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOADS_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname) || '.jpg';
    const safeBase = path
      .basename(file.originalname, ext)
      .replace(/[^a-zA-Z0-9_-]/g, '')
      .slice(0, 32);
    cb(null, `${Date.now()}-${safeBase || 'food'}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'));
    }
  },
});

function parseSizes(raw: string): Array<{ label_en: string; label_kn: string; price: number }> {
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function generateCode(prefix: string): string {
  const num = Math.floor(1000 + Math.random() * 9000);
  const ts = Date.now().toString().slice(-4);
  return `${prefix}-${ts}${num}`;
}

function isValidPhone(phone: string): boolean {
  const digits = phone.replace(/\D/g, '');
  return digits.length >= 10 && digits.length <= 13;
}

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'cafe-culture-api' });
});

// Public settings
app.get('/api/settings', (_req, res) => {
  const rows = db.prepare('SELECT key, value FROM settings').all() as Array<{ key: string; value: string }>;
  const settings: Record<string, string> = {};
  for (const r of rows) settings[r.key] = r.value;
  res.json(settings);
});

// Public menu (categories + items)
app.get('/api/menu', (_req, res) => {
  const categories = db
    .prepare('SELECT * FROM categories WHERE is_active = 1 ORDER BY sort_order ASC, id ASC')
    .all() as Array<Record<string, unknown>>;

  const items = db
    .prepare('SELECT * FROM menu_items WHERE is_available = 1 ORDER BY sort_order ASC, id ASC')
    .all() as Array<Record<string, unknown>>;

  const formattedItems = items.map((item) => ({
    ...item,
    sizes: parseSizes(String(item.sizes_json || '[]')),
    is_veg: Boolean(item.is_veg),
    is_bestseller: Boolean(item.is_bestseller),
    is_special: Boolean(item.is_special),
    is_available: Boolean(item.is_available),
  }));

  res.json({ categories, items: formattedItems });
});

// Public active combos & banners
app.get('/api/promotions', (_req, res) => {
  const combos = db
    .prepare('SELECT * FROM combos WHERE is_active = 1 ORDER BY id DESC')
    .all();
  const banners = db
    .prepare('SELECT * FROM banners WHERE is_active = 1 ORDER BY id DESC')
    .all();
  res.json({ combos, banners });
});

// Public approved reviews + submit genuine review
app.get('/api/reviews', (_req, res) => {
  const reviews = db
    .prepare('SELECT id, customer_name, rating, comment, created_at FROM reviews WHERE is_approved = 1 ORDER BY id DESC LIMIT 20')
    .all();
  res.json({ reviews });
});

app.post('/api/reviews', (req, res) => {
  const { customer_name, rating, comment } = req.body ?? {};
  if (!customer_name || typeof customer_name !== 'string' || customer_name.trim().length < 2) {
    res.status(400).json({ error: 'Please enter your name (at least 2 characters).' });
    return;
  }
  const numRating = Number(rating);
  if (!Number.isInteger(numRating) || numRating < 1 || numRating > 5) {
    res.status(400).json({ error: 'Rating must be between 1 and 5.' });
    return;
  }
  if (!comment || typeof comment !== 'string' || comment.trim().length < 5) {
    res.status(400).json({ error: 'Please write a short review (at least 5 characters).' });
    return;
  }
  const result = db
    .prepare('INSERT INTO reviews (customer_name, rating, comment, is_approved) VALUES (?, ?, ?, 0)')
    .run(customer_name.trim(), numRating, comment.trim());
  res.status(201).json({
    id: result.lastInsertRowid,
    message: 'Thank you! Your review has been submitted for cafe approval.',
  });
});

// Create Order
app.post('/api/orders', (req, res) => {
  const { customer_name, customer_phone, order_type, delivery_address, notes, items } = req.body ?? {};
  if (!customer_name || typeof customer_name !== 'string' || customer_name.trim().length < 2) {
    res.status(400).json({ error: 'Valid customer name is required.' });
    return;
  }
  if (!customer_phone || !isValidPhone(String(customer_phone))) {
    res.status(400).json({ error: 'Valid 10-digit phone number is required.' });
    return;
  }
  if (!['dine_in', 'takeaway', 'delivery'].includes(String(order_type))) {
    res.status(400).json({ error: 'Invalid order type.' });
    return;
  }
  if (order_type === 'delivery' && (!delivery_address || String(delivery_address).trim().length < 5)) {
    res.status(400).json({ error: 'Delivery address is required for delivery orders.' });
    return;
  }
  if (!Array.isArray(items) || items.length === 0) {
    res.status(400).json({ error: 'Order must contain at least one item.' });
    return;
  }

  let computedSubtotal = 0;
  const sanitizedItems: Array<{
    id: number;
    name_en: string;
    name_kn: string;
    size_label?: string;
    unit_price: number;
    quantity: number;
    line_total: number;
  }> = [];

  const getItem = db.prepare('SELECT * FROM menu_items WHERE id = ? AND is_available = 1');

  for (const entry of items) {
    const itemId = Number(entry.id);
    const qty = Number(entry.quantity);
    if (!Number.isInteger(itemId) || !Number.isInteger(qty) || qty < 1 || qty > 50) {
      res.status(400).json({ error: 'Invalid item or quantity in order.' });
      return;
    }
    const dbItem = getItem.get(itemId) as Record<string, unknown> | undefined;
    if (!dbItem) {
      res.status(400).json({ error: `Item #${itemId} is not available.` });
      return;
    }
    const sizes = parseSizes(String(dbItem.sizes_json || '[]'));
    let unitPrice = Number(dbItem.price_min);
    let sizeLabel: string | undefined;

    if (sizes.length > 0 && entry.size_label) {
      const matched = sizes.find((s) => s.label_en === entry.size_label || s.label_kn === entry.size_label);
      if (matched) {
        unitPrice = matched.price;
        sizeLabel = matched.label_en;
      }
    }

    const lineTotal = unitPrice * qty;
    computedSubtotal += lineTotal;
    sanitizedItems.push({
      id: itemId,
      name_en: String(dbItem.name_en),
      name_kn: String(dbItem.name_kn),
      size_label: sizeLabel,
      unit_price: unitPrice,
      quantity: qty,
      line_total: lineTotal,
    });
  }

  const orderCode = generateCode('CC');
  const result = db
    .prepare(
      `INSERT INTO orders (order_code, customer_name, customer_phone, order_type, delivery_address, notes, items_json, subtotal, total, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending_whatsapp')`
    )
    .run(
      orderCode,
      customer_name.trim(),
      String(customer_phone).trim(),
      String(order_type),
      String(delivery_address || '').trim(),
      String(notes || '').trim(),
      JSON.stringify(sanitizedItems),
      computedSubtotal,
      computedSubtotal
    );

  res.status(201).json({
    id: result.lastInsertRowid,
    order_code: orderCode,
    status: 'pending_whatsapp',
    subtotal: computedSubtotal,
    total: computedSubtotal,
    items: sanitizedItems,
  });
});

// Create Reservation
app.post('/api/reservations', (req, res) => {
  const { customer_name, customer_phone, reservation_date, reservation_time, guests, special_requests } = req.body ?? {};
  if (!customer_name || typeof customer_name !== 'string' || customer_name.trim().length < 2) {
    res.status(400).json({ error: 'Valid name is required.' });
    return;
  }
  if (!customer_phone || !isValidPhone(String(customer_phone))) {
    res.status(400).json({ error: 'Valid phone number is required.' });
    return;
  }
  if (!reservation_date || !reservation_time) {
    res.status(400).json({ error: 'Date and time are required.' });
    return;
  }
  const guestCount = Number(guests);
  if (!Number.isInteger(guestCount) || guestCount < 1 || guestCount > 40) {
    res.status(400).json({ error: 'Number of guests must be between 1 and 40.' });
    return;
  }

  const refCode = generateCode('RES');
  const result = db
    .prepare(
      `INSERT INTO reservations (ref_code, customer_name, customer_phone, reservation_date, reservation_time, guests, special_requests, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'pending')`
    )
    .run(
      refCode,
      customer_name.trim(),
      String(customer_phone).trim(),
      String(reservation_date),
      String(reservation_time),
      guestCount,
      String(special_requests || '').trim()
    );

  res.status(201).json({
    id: result.lastInsertRowid,
    ref_code: refCode,
    status: 'pending',
  });
});

// Create Event / General Enquiry
app.post('/api/enquiries', (req, res) => {
  const { enquiry_type, customer_name, customer_phone, event_date, guests, message } = req.body ?? {};
  if (!customer_name || typeof customer_name !== 'string' || customer_name.trim().length < 2) {
    res.status(400).json({ error: 'Valid name is required.' });
    return;
  }
  if (!customer_phone || !isValidPhone(String(customer_phone))) {
    res.status(400).json({ error: 'Valid phone number is required.' });
    return;
  }
  const result = db
    .prepare(
      `INSERT INTO enquiries (enquiry_type, customer_name, customer_phone, event_date, guests, message, status)
       VALUES (?, ?, ?, ?, ?, ?, 'new')`
    )
    .run(
      String(enquiry_type || 'event'),
      customer_name.trim(),
      String(customer_phone).trim(),
      String(event_date || ''),
      Number(guests || 0),
      String(message || '').trim()
    );

  res.status(201).json({ id: result.lastInsertRowid, status: 'new' });
});

// ==================== ADMIN AUTH ====================
app.post('/api/auth/login', (req, res) => {
  const { username, password } = req.body ?? {};
  if (!username || !password) {
    res.status(400).json({ error: 'Username and password are required.' });
    return;
  }
  const user = db
    .prepare('SELECT * FROM users WHERE username = ?')
    .get(String(username).trim()) as
    | { id: number; username: string; password_hash: string; role: 'admin' | 'staff'; display_name: string }
    | undefined;

  if (!user || !verifyPassword(String(password), user.password_hash)) {
    res.status(401).json({ error: 'Invalid credentials.' });
    return;
  }

  const token = signToken({
    id: user.id,
    username: user.username,
    role: user.role,
    displayName: user.display_name,
  });

  res.json({
    token,
    user: {
      id: user.id,
      username: user.username,
      role: user.role,
      displayName: user.display_name,
    },
  });
});

app.get('/api/auth/me', requireAuth, (req: AuthRequest, res) => {
  res.json({ user: req.user });
});

// ==================== ADMIN PROTECTED ROUTES ====================

// Upload food image
app.post('/api/admin/upload', requireAuth, requireRole(['admin']), upload.single('image'), (req, res) => {
  if (!req.file) {
    res.status(400).json({ error: 'No image file uploaded.' });
    return;
  }
  res.json({ url: `/uploads/${req.file.filename}` });
});

// Admin full menu (including unavailable/inactive)
app.get('/api/admin/menu', requireAuth, (_req, res) => {
  const categories = db.prepare('SELECT * FROM categories ORDER BY sort_order ASC, id ASC').all();
  const items = (db.prepare('SELECT * FROM menu_items ORDER BY sort_order ASC, id ASC').all() as Array<Record<string, unknown>>).map(
    (item) => ({
      ...item,
      sizes: parseSizes(String(item.sizes_json || '[]')),
      is_veg: Boolean(item.is_veg),
      is_bestseller: Boolean(item.is_bestseller),
      is_special: Boolean(item.is_special),
      is_available: Boolean(item.is_available),
    })
  );
  res.json({ categories, items });
});

// Categories CRUD (admin only)
app.post('/api/admin/categories', requireAuth, requireRole(['admin']), (req, res) => {
  const { slug, name_en, name_kn, description_en, description_kn, image_url, sort_order } = req.body ?? {};
  if (!name_en || !name_kn) {
    res.status(400).json({ error: 'English and Kannada category names are required.' });
    return;
  }
  const finalSlug = (slug || name_en).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
  const result = db
    .prepare(
      `INSERT INTO categories (slug, name_en, name_kn, description_en, description_kn, image_url, sort_order)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      finalSlug,
      String(name_en).trim(),
      String(name_kn).trim(),
      String(description_en || '').trim(),
      String(description_kn || '').trim(),
      String(image_url || '/images/hero-feast.jpg'),
      Number(sort_order || 99)
    );
  res.status(201).json({ id: result.lastInsertRowid });
});

app.put('/api/admin/categories/:id', requireAuth, requireRole(['admin']), (req, res) => {
  const { name_en, name_kn, description_en, description_kn, image_url, sort_order, is_active } = req.body ?? {};
  db.prepare(
    `UPDATE categories
     SET name_en = COALESCE(?, name_en),
         name_kn = COALESCE(?, name_kn),
         description_en = COALESCE(?, description_en),
         description_kn = COALESCE(?, description_kn),
         image_url = COALESCE(?, image_url),
         sort_order = COALESCE(?, sort_order),
         is_active = COALESCE(?, is_active)
     WHERE id = ?`
  ).run(
    name_en ?? null,
    name_kn ?? null,
    description_en ?? null,
    description_kn ?? null,
    image_url ?? null,
    sort_order ?? null,
    is_active !== undefined ? (is_active ? 1 : 0) : null,
    Number(req.params.id)
  );
  res.json({ ok: true });
});

app.delete('/api/admin/categories/:id', requireAuth, requireRole(['admin']), (req, res) => {
  db.prepare('DELETE FROM categories WHERE id = ?').run(Number(req.params.id));
  res.json({ ok: true });
});

// Menu Items CRUD (admin only)
app.post('/api/admin/menu-items', requireAuth, requireRole(['admin']), (req, res) => {
  const {
    category_id,
    name_en,
    name_kn,
    description_en,
    description_kn,
    price_min,
    price_max,
    sizes,
    image_url,
    is_bestseller,
    is_special,
    is_available,
  } = req.body ?? {};

  if (!category_id || !name_en || !price_min) {
    res.status(400).json({ error: 'Category, English name, and price are required.' });
    return;
  }

  const result = db
    .prepare(
      `INSERT INTO menu_items (
        category_id, name_en, name_kn, description_en, description_kn,
        price_min, price_max, sizes_json, image_url, is_veg, is_bestseller, is_special, is_available
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?)`
    )
    .run(
      Number(category_id),
      String(name_en).trim(),
      String(name_kn || name_en).trim(),
      String(description_en || '').trim(),
      String(description_kn || '').trim(),
      Number(price_min),
      price_max ? Number(price_max) : null,
      JSON.stringify(Array.isArray(sizes) ? sizes : []),
      String(image_url || '/images/hero-feast.jpg'),
      is_bestseller ? 1 : 0,
      is_special ? 1 : 0,
      is_available !== false ? 1 : 0
    );

  res.status(201).json({ id: result.lastInsertRowid });
});

app.put('/api/admin/menu-items/:id', requireAuth, requireRole(['admin']), (req, res) => {
  const {
    category_id,
    name_en,
    name_kn,
    description_en,
    description_kn,
    price_min,
    price_max,
    sizes,
    image_url,
    is_bestseller,
    is_special,
    is_available,
  } = req.body ?? {};

  db.prepare(
    `UPDATE menu_items
     SET category_id = COALESCE(?, category_id),
         name_en = COALESCE(?, name_en),
         name_kn = COALESCE(?, name_kn),
         description_en = COALESCE(?, description_en),
         description_kn = COALESCE(?, description_kn),
         price_min = COALESCE(?, price_min),
         price_max = ?,
         sizes_json = COALESCE(?, sizes_json),
         image_url = COALESCE(?, image_url),
         is_bestseller = COALESCE(?, is_bestseller),
         is_special = COALESCE(?, is_special),
         is_available = COALESCE(?, is_available)
     WHERE id = ?`
  ).run(
    category_id ?? null,
    name_en ?? null,
    name_kn ?? null,
    description_en ?? null,
    description_kn ?? null,
    price_min ?? null,
    price_max !== undefined && price_max !== null && price_max !== '' ? Number(price_max) : null,
    Array.isArray(sizes) ? JSON.stringify(sizes) : null,
    image_url ?? null,
    is_bestseller !== undefined ? (is_bestseller ? 1 : 0) : null,
    is_special !== undefined ? (is_special ? 1 : 0) : null,
    is_available !== undefined ? (is_available ? 1 : 0) : null,
    Number(req.params.id)
  );
  res.json({ ok: true });
});

app.delete('/api/admin/menu-items/:id', requireAuth, requireRole(['admin']), (req, res) => {
  db.prepare('DELETE FROM menu_items WHERE id = ?').run(Number(req.params.id));
  res.json({ ok: true });
});

// Orders management (admin & staff)
app.get('/api/admin/orders', requireAuth, (req, res) => {
  const status = req.query.status ? String(req.query.status) : null;
  const rows = status
    ? db.prepare('SELECT * FROM orders WHERE status = ? ORDER BY id DESC LIMIT 200').all(status)
    : db.prepare('SELECT * FROM orders ORDER BY id DESC LIMIT 200').all();
  res.json({
    orders: (rows as Array<Record<string, unknown>>).map((o) => ({
      ...o,
      items: JSON.parse(String(o.items_json || '[]')),
    })),
  });
});

app.patch('/api/admin/orders/:id/status', requireAuth, (req, res) => {
  const { status } = req.body ?? {};
  const allowed = ['pending_whatsapp', 'confirmed', 'preparing', 'ready', 'completed', 'cancelled'];
  if (!allowed.includes(String(status))) {
    res.status(400).json({ error: 'Invalid order status.' });
    return;
  }
  db.prepare('UPDATE orders SET status = ? WHERE id = ?').run(String(status), Number(req.params.id));
  res.json({ ok: true });
});

// Reservations management (admin & staff)
app.get('/api/admin/reservations', requireAuth, (_req, res) => {
  const reservations = db.prepare('SELECT * FROM reservations ORDER BY reservation_date DESC, id DESC LIMIT 200').all();
  res.json({ reservations });
});

app.patch('/api/admin/reservations/:id/status', requireAuth, (req, res) => {
  const { status } = req.body ?? {};
  const allowed = ['pending', 'confirmed', 'seated', 'cancelled'];
  if (!allowed.includes(String(status))) {
    res.status(400).json({ error: 'Invalid reservation status.' });
    return;
  }
  db.prepare('UPDATE reservations SET status = ? WHERE id = ?').run(String(status), Number(req.params.id));
  res.json({ ok: true });
});

// Enquiries management (admin & staff)
app.get('/api/admin/enquiries', requireAuth, (_req, res) => {
  const enquiries = db.prepare('SELECT * FROM enquiries ORDER BY id DESC LIMIT 200').all();
  res.json({ enquiries });
});

app.patch('/api/admin/enquiries/:id/status', requireAuth, (req, res) => {
  const { status } = req.body ?? {};
  db.prepare('UPDATE enquiries SET status = ? WHERE id = ?').run(String(status || 'contacted'), Number(req.params.id));
  res.json({ ok: true });
});

// Reviews moderation (admin)
app.get('/api/admin/reviews', requireAuth, requireRole(['admin']), (_req, res) => {
  const reviews = db.prepare('SELECT * FROM reviews ORDER BY id DESC').all();
  res.json({ reviews });
});

app.patch('/api/admin/reviews/:id', requireAuth, requireRole(['admin']), (req, res) => {
  const { is_approved } = req.body ?? {};
  db.prepare('UPDATE reviews SET is_approved = ? WHERE id = ?').run(is_approved ? 1 : 0, Number(req.params.id));
  res.json({ ok: true });
});

app.delete('/api/admin/reviews/:id', requireAuth, requireRole(['admin']), (req, res) => {
  db.prepare('DELETE FROM reviews WHERE id = ?').run(Number(req.params.id));
  res.json({ ok: true });
});

// Combos & Banners CRUD (admin)
app.get('/api/admin/promotions', requireAuth, requireRole(['admin']), (_req, res) => {
  const combos = db.prepare('SELECT * FROM combos ORDER BY id DESC').all();
  const banners = db.prepare('SELECT * FROM banners ORDER BY id DESC').all();
  res.json({ combos, banners });
});

app.post('/api/admin/combos', requireAuth, requireRole(['admin']), (req, res) => {
  const { title_en, title_kn, description_en, description_kn, items_text_en, items_text_kn, price, image_url } = req.body ?? {};
  if (!title_en || !price) {
    res.status(400).json({ error: 'Title and price are required.' });
    return;
  }
  const result = db
    .prepare(
      `INSERT INTO combos (title_en, title_kn, description_en, description_kn, items_text_en, items_text_kn, price, image_url)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      String(title_en).trim(),
      String(title_kn || title_en).trim(),
      String(description_en || '').trim(),
      String(description_kn || '').trim(),
      String(items_text_en || '').trim(),
      String(items_text_kn || '').trim(),
      Number(price),
      String(image_url || '/images/hero-feast.jpg')
    );
  res.status(201).json({ id: result.lastInsertRowid });
});

app.patch('/api/admin/combos/:id', requireAuth, requireRole(['admin']), (req, res) => {
  const { is_active } = req.body ?? {};
  db.prepare('UPDATE combos SET is_active = ? WHERE id = ?').run(is_active ? 1 : 0, Number(req.params.id));
  res.json({ ok: true });
});

app.delete('/api/admin/combos/:id', requireAuth, requireRole(['admin']), (req, res) => {
  db.prepare('DELETE FROM combos WHERE id = ?').run(Number(req.params.id));
  res.json({ ok: true });
});

app.post('/api/admin/banners', requireAuth, requireRole(['admin']), (req, res) => {
  const { title_en, title_kn, subtitle_en, subtitle_kn, badge_en, badge_kn, cta_text_en, cta_text_kn, cta_link } = req.body ?? {};
  if (!title_en) {
    res.status(400).json({ error: 'Banner title is required.' });
    return;
  }
  const result = db
    .prepare(
      `INSERT INTO banners (title_en, title_kn, subtitle_en, subtitle_kn, badge_en, badge_kn, cta_text_en, cta_text_kn, cta_link)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      String(title_en).trim(),
      String(title_kn || title_en).trim(),
      String(subtitle_en || '').trim(),
      String(subtitle_kn || '').trim(),
      String(badge_en || '').trim(),
      String(badge_kn || '').trim(),
      String(cta_text_en || 'Explore Menu').trim(),
      String(cta_text_kn || 'ಮೆನು ನೋಡಿ').trim(),
      String(cta_link || '#menu').trim()
    );
  res.status(201).json({ id: result.lastInsertRowid });
});

app.patch('/api/admin/banners/:id', requireAuth, requireRole(['admin']), (req, res) => {
  const { is_active } = req.body ?? {};
  db.prepare('UPDATE banners SET is_active = ? WHERE id = ?').run(is_active ? 1 : 0, Number(req.params.id));
  res.json({ ok: true });
});

app.delete('/api/admin/banners/:id', requireAuth, requireRole(['admin']), (req, res) => {
  db.prepare('DELETE FROM banners WHERE id = ?').run(Number(req.params.id));
  res.json({ ok: true });
});

// Settings update (admin)
app.put('/api/admin/settings', requireAuth, requireRole(['admin']), (req, res) => {
  const updates = req.body ?? {};
  const stmt = db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)');
  for (const [k, v] of Object.entries(updates)) {
    stmt.run(k, String(v));
  }
  res.json({ ok: true });
});

// Real Sales Analytics (calculated directly from orders & reservations tables)
app.get('/api/admin/analytics', requireAuth, (req, res) => {
  const fromDate = req.query.from ? String(req.query.from) : null;
  const toDate = req.query.to ? String(req.query.to) : null;

  let dateClause = "status != 'cancelled'";
  const params: string[] = [];
  if (fromDate) {
    dateClause += ' AND date(created_at) >= date(?)';
    params.push(fromDate);
  }
  if (toDate) {
    dateClause += ' AND date(created_at) <= date(?)';
    params.push(toDate);
  }

  const allOrders = db
    .prepare(`SELECT id, total, items_json, created_at, status FROM orders WHERE ${dateClause}`)
    .all(...params) as Array<{ id: number; total: number; items_json: string; created_at: string; status: string }>;

  const totalOrders = allOrders.length;
  const totalRevenue = allOrders.reduce((acc, o) => acc + Number(o.total || 0), 0);
  const avgOrderValue = totalOrders > 0 ? Math.round(totalRevenue / totalOrders) : 0;

  const dailyRow = db
    .prepare("SELECT COALESCE(SUM(total), 0) as rev FROM orders WHERE status != 'cancelled' AND date(created_at) = date('now', 'localtime')")
    .get() as { rev: number };
  const weeklyRow = db
    .prepare("SELECT COALESCE(SUM(total), 0) as rev FROM orders WHERE status != 'cancelled' AND date(created_at) >= date('now', '-7 days', 'localtime')")
    .get() as { rev: number };
  const monthlyRow = db
    .prepare("SELECT COALESCE(SUM(total), 0) as rev FROM orders WHERE status != 'cancelled' AND date(created_at) >= date('now', '-30 days', 'localtime')")
    .get() as { rev: number };

  const reservationRow = db.prepare("SELECT COUNT(*) as cnt FROM reservations WHERE status != 'cancelled'").get() as { cnt: number };

  // Aggregate bestselling items & popular categories from real orders
  const itemCounts = new Map<string, { name: string; qty: number; revenue: number; id: number }>();
  const itemCategoryMap = new Map<number, string>();
  const menuCats = db
    .prepare('SELECT m.id, c.name_en as cat_name FROM menu_items m JOIN categories c ON m.category_id = c.id')
    .all() as Array<{ id: number; cat_name: string }>;
  for (const mc of menuCats) itemCategoryMap.set(mc.id, mc.cat_name);

  const categoryCounts = new Map<string, { category: string; qty: number; revenue: number }>();

  // Daily series for last 7 days
  const dailySeriesMap = new Map<string, { date: string; revenue: number; orders: number }>();
  for (const o of allOrders) {
    const day = String(o.created_at).slice(0, 10);
    const existingDay = dailySeriesMap.get(day) || { date: day, revenue: 0, orders: 0 };
    existingDay.revenue += Number(o.total || 0);
    existingDay.orders += 1;
    dailySeriesMap.set(day, existingDay);

    try {
      const items = JSON.parse(o.items_json) as Array<{ id: number; name_en: string; quantity: number; line_total: number }>;
      for (const it of items) {
        const prev = itemCounts.get(it.name_en) || { name: it.name_en, qty: 0, revenue: 0, id: it.id };
        prev.qty += it.quantity;
        prev.revenue += it.line_total;
        itemCounts.set(it.name_en, prev);

        const catName = itemCategoryMap.get(it.id) || 'Other';
        const prevCat = categoryCounts.get(catName) || { category: catName, qty: 0, revenue: 0 };
        prevCat.qty += it.quantity;
        prevCat.revenue += it.line_total;
        categoryCounts.set(catName, prevCat);
      }
    } catch {
      // ignore malformed
    }
  }

  const topProducts = Array.from(itemCounts.values()).sort((a, b) => b.qty - a.qty).slice(0, 6);
  const topCategories = Array.from(categoryCounts.values()).sort((a, b) => b.qty - a.qty).slice(0, 6);
  const dailySeries = Array.from(dailySeriesMap.values()).sort((a, b) => a.date.localeCompare(b.date)).slice(-14);

  res.json({
    totalOrders,
    totalRevenue,
    dailyRevenue: dailyRow.rev,
    weeklyRevenue: weeklyRow.rev,
    monthlyRevenue: monthlyRow.rev,
    avgOrderValue,
    reservationCount: reservationRow.cnt,
    topProducts,
    topCategories,
    dailySeries,
  });
});

// Serve built frontend if present (useful for single-container Docker / Render deployment)
const CLIENT_DIST = path.join(__dirname, '..', '..', 'client', 'dist');
if (fs.existsSync(CLIENT_DIST)) {
  app.use(express.static(CLIENT_DIST));
  app.get('/{*splat}', (_req, res) => {
    res.sendFile(path.join(CLIENT_DIST, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`Cafe Culture API running on http://localhost:${PORT}`);
});
