const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const initSqlJs = require('sql.js');

const PAYMENT_LABELS = {
  cash: 'نقدي',
  bankk: 'بنك الخرطوم',
  fwary: 'فوري',
};

const SHIFT_LABELS = {
  morning: 'صباحي',
  evening: 'مسائي',
  full: 'دوام كامل',
};

const DEFAULT_SETTINGS = {
  restaurant_name: 'لون المقهى',
  restaurant_address: 'الخرطوم',
  delivery_phone: '0912300000',
  receipt_footer: 'شكراً لزيارتكم',
  restaurant_logo: '',
  printer_name: '',
};

const DEFAULT_PRINTER_SETTINGS = {
  receipt_printer_name: '',
  printer_profile: 'auto',
  last_connected_printer: '',
  auto_detect_enabled: 1,
};

let db;
let dbPath;
let sqlDb;
let transactionDepth = 0;

function persistDatabase() {
  if (!db || !dbPath) return;
  fs.writeFileSync(dbPath, Buffer.from(db.export()));
}

function normalizeParams(params) {
  return params.length === 1 && Array.isArray(params[0]) ? params[0] : params;
}

function prepare(sql) {
  return {
    all: (...params) => {
      const statement = sqlDb.prepare(sql);
      const rows = [];
      try {
        statement.bind(normalizeParams(params));
        while (statement.step()) rows.push(statement.getAsObject());
        return rows;
      } finally {
        statement.free();
      }
    },
    get: (...params) => {
      const statement = sqlDb.prepare(sql);
      try {
        statement.bind(normalizeParams(params));
        return statement.step() ? statement.getAsObject() : undefined;
      } finally {
        statement.free();
      }
    },
    run: (...params) => {
      sqlDb.run(sql, normalizeParams(params));
      const result = sqlDb.exec('SELECT last_insert_rowid() AS lastInsertRowid, changes() AS changes');
      if (transactionDepth === 0) persistDatabase();
      return result[0].values[0].reduce((summary, value, index) => {
        summary[result[0].columns[index]] = value;
        return summary;
      }, {});
    },
  };
}

function exec(sql) {
  sqlDb.run(sql);
  if (transactionDepth === 0) persistDatabase();
}

function runTransaction(callback) {
  return (...args) => {
    sqlDb.run('BEGIN');
    transactionDepth += 1;
    try {
      const result = callback(...args);
      sqlDb.run('COMMIT');
      transactionDepth -= 1;
      persistDatabase();
      return result;
    } catch (error) {
      sqlDb.run('ROLLBACK');
      transactionDepth -= 1;
      throw error;
    }
  };
}

function createDatabaseFacade(database) {
  sqlDb = database;
  db = {
    exec,
    prepare,
    pragma: (sql) => sqlDb.run(`PRAGMA ${sql}`),
    transaction: runTransaction,
    export: () => sqlDb.export(),
    run: (...args) => sqlDb.run(...args),
  };
}

function hashPassword(password) {
  return crypto.createHash('sha256').update(`restaurant-pos:${password}`).digest('hex');
}

function nowIso() {
  return new Date().toISOString();
}

function mapOrder(row) {
  return {
    ...row,
    payment_label: PAYMENT_LABELS[row.payment_method] || row.payment_method,
  };
}

async function initDatabase(userDataPath) {
  dbPath = path.join(userDataPath, 'restaurant-pos.sqlite');
  const SQL = await initSqlJs({
    locateFile: (file) => require.resolve(`sql.js/dist/${file}`),
  });
  const fileBuffer = fs.existsSync(dbPath) ? fs.readFileSync(dbPath) : undefined;
  createDatabaseFacade(new SQL.Database(fileBuffer));
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      username TEXT NOT NULL UNIQUE,
      password TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('admin', 'cashier')),
      shift TEXT NOT NULL DEFAULT 'full' CHECK(shift IN ('morning', 'evening', 'full'))
    );

    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE
    );

    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      price REAL NOT NULL CHECK(price >= 0),
      category_id INTEGER NOT NULL,
      FOREIGN KEY (category_id) REFERENCES categories(id)
    );

    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      cashier_id INTEGER NOT NULL,
      total_amount REAL NOT NULL,
      payment_method TEXT NOT NULL CHECK(payment_method IN ('cash', 'bankk', 'fwary')),
      shift TEXT NOT NULL DEFAULT 'full' CHECK(shift IN ('morning', 'evening', 'full')),
      notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      FOREIGN KEY (cashier_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL,
      product_id INTEGER NOT NULL,
      quantity INTEGER NOT NULL CHECK(quantity > 0),
      price REAL NOT NULL,
      FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
      FOREIGN KEY (product_id) REFERENCES products(id)
    );

    CREATE TABLE IF NOT EXISTS settings (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      restaurant_name TEXT NOT NULL DEFAULT 'لون المقهى',
      restaurant_address TEXT NOT NULL DEFAULT 'الخرطوم',
      delivery_phone TEXT NOT NULL DEFAULT '0912300000',
      receipt_footer TEXT NOT NULL DEFAULT 'شكراً لزيارتكم',
      restaurant_logo TEXT NOT NULL DEFAULT '',
      printer_name TEXT NOT NULL DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS printer_settings (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      receipt_printer_name TEXT NOT NULL DEFAULT '',
      printer_profile TEXT NOT NULL DEFAULT 'auto',
      last_connected_printer TEXT NOT NULL DEFAULT '',
      auto_detect_enabled INTEGER NOT NULL DEFAULT 1
    );
  `);

  migrateDatabase();
  seedDatabase();
  return db;
}

function hasColumn(table, column) {
  return db.prepare(`PRAGMA table_info(${table})`).all().some((field) => field.name === column);
}

function normalizeSettingsRow(row = {}) {
  const normalized = {
    restaurant_name: row.restaurant_name || DEFAULT_SETTINGS.restaurant_name,
    restaurant_address: row.restaurant_address || DEFAULT_SETTINGS.restaurant_address,
    delivery_phone: row.delivery_phone || DEFAULT_SETTINGS.delivery_phone,
    receipt_footer: row.receipt_footer || DEFAULT_SETTINGS.receipt_footer,
    restaurant_logo: row.restaurant_logo || DEFAULT_SETTINGS.restaurant_logo,
    printer_name: row.printer_name || DEFAULT_SETTINGS.printer_name,
  };

  return {
    ...normalized,
    restaurantName: normalized.restaurant_name,
    restaurantAddress: normalized.restaurant_address,
    deliveryPhone: normalized.delivery_phone,
    receiptFooter: normalized.receipt_footer,
    restaurantLogo: normalized.restaurant_logo,
    printerName: normalized.printer_name,
  };
}

function normalizePrinterSettingsRow(row = {}) {
  const normalized = {
    receipt_printer_name: row.receipt_printer_name || DEFAULT_PRINTER_SETTINGS.receipt_printer_name,
    printer_profile: row.printer_profile || DEFAULT_PRINTER_SETTINGS.printer_profile,
    last_connected_printer: row.last_connected_printer || DEFAULT_PRINTER_SETTINGS.last_connected_printer,
    auto_detect_enabled: Number(row.auto_detect_enabled ?? DEFAULT_PRINTER_SETTINGS.auto_detect_enabled) ? 1 : 0,
  };
  return {
    ...normalized,
    receiptPrinterName: normalized.receipt_printer_name,
    printerProfile: normalized.printer_profile,
    lastConnectedPrinter: normalized.last_connected_printer,
    autoDetectEnabled: Boolean(normalized.auto_detect_enabled),
  };
}

function createSettingsTable() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS settings (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      restaurant_name TEXT NOT NULL DEFAULT 'لون المقهى',
      restaurant_address TEXT NOT NULL DEFAULT 'الخرطوم',
      delivery_phone TEXT NOT NULL DEFAULT '0912300000',
      receipt_footer TEXT NOT NULL DEFAULT 'شكراً لزيارتكم',
      restaurant_logo TEXT NOT NULL DEFAULT '',
      printer_name TEXT NOT NULL DEFAULT ''
    );
  `);
}

function createPrinterSettingsTable() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS printer_settings (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      receipt_printer_name TEXT NOT NULL DEFAULT '',
      printer_profile TEXT NOT NULL DEFAULT 'auto',
      last_connected_printer TEXT NOT NULL DEFAULT '',
      auto_detect_enabled INTEGER NOT NULL DEFAULT 1
    );
  `);
}

function migrateDatabase() {
  if (!hasColumn('orders', 'shift')) {
    db.prepare("ALTER TABLE orders ADD COLUMN shift TEXT NOT NULL DEFAULT 'full'").run();
  }
  if (!hasColumn('orders', 'notes')) {
    db.prepare("ALTER TABLE orders ADD COLUMN notes TEXT NOT NULL DEFAULT ''").run();
  }
  if (!hasColumn('users', 'shift')) {
    db.prepare("ALTER TABLE users ADD COLUMN shift TEXT NOT NULL DEFAULT 'full'").run();
  }

  if (hasColumn('settings', 'key')) {
    const legacy = db.prepare('SELECT key, value FROM settings').all().reduce((settings, row) => {
      settings[row.key] = row.value;
      return settings;
    }, {});
    db.exec('DROP TABLE settings');
    createSettingsTable();
    db.prepare(
      `INSERT INTO settings (id, restaurant_name, restaurant_address, delivery_phone, restaurant_logo, printer_name)
       VALUES (1, ?, ?, ?, ?, ?)`
    ).run(
      legacy.restaurantName || DEFAULT_SETTINGS.restaurant_name,
      legacy.restaurant_address || legacy.restaurantAddress || legacy.restaurantLocation || DEFAULT_SETTINGS.restaurant_address,
      legacy.delivery_phone || legacy.deliveryPhone || DEFAULT_SETTINGS.delivery_phone,
      legacy.restaurantLogo || DEFAULT_SETTINGS.restaurant_logo,
      legacy.printerName || DEFAULT_SETTINGS.printer_name
    );
    return;
  }

  [
    ['restaurant_name', "TEXT NOT NULL DEFAULT 'لون المقهى'"],
    ['restaurant_address', "TEXT NOT NULL DEFAULT 'الخرطوم'"],
    ['delivery_phone', "TEXT NOT NULL DEFAULT '0912300000'"],
    ['receipt_footer', "TEXT NOT NULL DEFAULT 'شكراً لزيارتكم'"],
    ['restaurant_logo', "TEXT NOT NULL DEFAULT ''"],
    ['printer_name', "TEXT NOT NULL DEFAULT ''"],
  ].forEach(([column, definition]) => {
    if (!hasColumn('settings', column)) {
      db.prepare(`ALTER TABLE settings ADD COLUMN ${column} ${definition}`).run();
    }
  });

  createPrinterSettingsTable();
  const settingsRow = db.prepare('SELECT printer_name FROM settings WHERE id = 1').get();
  db.prepare(
    `INSERT OR IGNORE INTO printer_settings (id, receipt_printer_name, printer_profile, last_connected_printer, auto_detect_enabled)
     VALUES (1, ?, 'auto', '', 1)`
  ).run(settingsRow?.printer_name || '');
}

function seedDatabase() {
  const userCount = db.prepare('SELECT COUNT(*) AS count FROM users').get().count;
  if (userCount === 0) {
    const insertUser = db.prepare("INSERT INTO users (name, username, password, role, shift) VALUES (?, ?, ?, ?, 'full')");
    insertUser.run('مدير النظام', 'admin', hashPassword('admin123'), 'admin');
    insertUser.run('كاشير رئيسي', 'cashier', hashPassword('cashier123'), 'cashier');
  }

  const categoryCount = db.prepare('SELECT COUNT(*) AS count FROM categories').get().count;
  if (categoryCount === 0) {
    const insertCategory = db.prepare('INSERT INTO categories (name) VALUES (?)');
    ['مشروبات', 'وجبات', 'حلويات', 'إضافات'].forEach((name) => insertCategory.run(name));

    const categories = db.prepare('SELECT id, name FROM categories').all();
    const categoryId = Object.fromEntries(categories.map((category) => [category.name, category.id]));
    const insertProduct = db.prepare('INSERT INTO products (name, price, category_id) VALUES (?, ?, ?)');
    [
      ['قهوة سودانية', 900, 'مشروبات'],
      ['شاي لبن', 700, 'مشروبات'],
      ['عصير مانجو', 1200, 'مشروبات'],
      ['برجر لحم', 3200, 'وجبات'],
      ['شاورما دجاج', 2600, 'وجبات'],
      ['بيتزا صغيرة', 3900, 'وجبات'],
      ['كيك شوكولاتة', 1500, 'حلويات'],
      ['كنافة', 1800, 'حلويات'],
      ['بطاطس', 1000, 'إضافات'],
      ['صلصة خاصة', 350, 'إضافات'],
    ].forEach(([name, price, category]) => insertProduct.run(name, price, categoryId[category]));
  }

  db.prepare(
    `INSERT OR IGNORE INTO settings (id, restaurant_name, restaurant_address, delivery_phone, receipt_footer, restaurant_logo, printer_name)
     VALUES (1, ?, ?, ?, ?, ?, ?)`
  ).run(
    DEFAULT_SETTINGS.restaurant_name,
    DEFAULT_SETTINGS.restaurant_address,
    DEFAULT_SETTINGS.delivery_phone,
    DEFAULT_SETTINGS.receipt_footer,
    DEFAULT_SETTINGS.restaurant_logo,
    DEFAULT_SETTINGS.printer_name
  );

  db.prepare(
    `INSERT OR IGNORE INTO printer_settings (id, receipt_printer_name, printer_profile, last_connected_printer, auto_detect_enabled)
     VALUES (1, ?, ?, ?, ?)`
  ).run('', DEFAULT_PRINTER_SETTINGS.printer_profile, '', DEFAULT_PRINTER_SETTINGS.auto_detect_enabled);
}

function getSettings() {
  const row = db.prepare('SELECT * FROM settings WHERE id = 1').get();
  if (row) return normalizeSettingsRow(row);
  seedDatabase();
  return normalizeSettingsRow(db.prepare('SELECT * FROM settings WHERE id = 1').get());
}

function updateSettings(settings) {
  const current = getSettings();
  const restaurantName = String(settings.restaurant_name ?? settings.restaurantName ?? current.restaurant_name).trim();
  const restaurantAddress = String(settings.restaurant_address ?? settings.restaurantAddress ?? current.restaurant_address).trim();
  const deliveryPhone = String(settings.delivery_phone ?? settings.deliveryPhone ?? current.delivery_phone).trim();
  const restaurantLogo = String(settings.restaurant_logo ?? settings.restaurantLogo ?? current.restaurant_logo ?? '').trim();
  const receiptFooter = String(settings.receipt_footer ?? settings.receiptFooter ?? current.receipt_footer ?? DEFAULT_SETTINGS.receipt_footer).trim();
  const printerName = String(settings.printer_name ?? settings.printerName ?? current.printer_name ?? '').trim();

  if (!restaurantAddress) throw new Error('عنوان المطعم مطلوب');
  if (restaurantAddress.length > 255) throw new Error('عنوان المطعم يجب ألا يتجاوز 255 حرفاً');
  if (!/^\d{9,15}$/.test(deliveryPhone)) throw new Error('رقم التوصيل يجب أن يحتوي على أرقام فقط من 9 إلى 15 رقماً');

  db.prepare(
    `INSERT INTO settings (id, restaurant_name, restaurant_address, delivery_phone, receipt_footer, restaurant_logo, printer_name)
     VALUES (1, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       restaurant_name = excluded.restaurant_name,
       restaurant_address = excluded.restaurant_address,
       delivery_phone = excluded.delivery_phone,
       receipt_footer = excluded.receipt_footer,
       restaurant_logo = excluded.restaurant_logo,
       printer_name = excluded.printer_name`
  ).run(restaurantName || DEFAULT_SETTINGS.restaurant_name, restaurantAddress, deliveryPhone, receiptFooter, restaurantLogo, printerName);
  return getSettings();
}

function getPrinterSettings() {
  createPrinterSettingsTable();
  const row = db.prepare('SELECT * FROM printer_settings WHERE id = 1').get();
  if (row) return normalizePrinterSettingsRow(row);
  db.prepare(
    `INSERT OR IGNORE INTO printer_settings (id, receipt_printer_name, printer_profile, last_connected_printer, auto_detect_enabled)
     VALUES (1, ?, ?, ?, ?)`
  ).run('', DEFAULT_PRINTER_SETTINGS.printer_profile, '', DEFAULT_PRINTER_SETTINGS.auto_detect_enabled);
  return normalizePrinterSettingsRow(db.prepare('SELECT * FROM printer_settings WHERE id = 1').get());
}

function updatePrinterSettings(settings = {}) {
  const current = getPrinterSettings();
  const receiptPrinterName = String(
    settings.receipt_printer_name ?? settings.receiptPrinterName ?? current.receipt_printer_name ?? ''
  ).trim();
  const printerProfile = String(settings.printer_profile ?? settings.printerProfile ?? current.printer_profile ?? 'auto').trim() || 'auto';
  const lastConnectedPrinter = String(
    settings.last_connected_printer ?? settings.lastConnectedPrinter ?? current.last_connected_printer ?? ''
  ).trim();
  const autoDetectEnabled = settings.auto_detect_enabled ?? settings.autoDetectEnabled ?? current.auto_detect_enabled;
  db.prepare(
    `INSERT INTO printer_settings (id, receipt_printer_name, printer_profile, last_connected_printer, auto_detect_enabled)
     VALUES (1, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       receipt_printer_name = excluded.receipt_printer_name,
       printer_profile = excluded.printer_profile,
       last_connected_printer = excluded.last_connected_printer,
       auto_detect_enabled = excluded.auto_detect_enabled`
  ).run(receiptPrinterName, printerProfile, lastConnectedPrinter, autoDetectEnabled ? 1 : 0);
  return getPrinterSettings();
}

function updateLastConnectedPrinter(printerName = '') {
  const current = getPrinterSettings();
  return updatePrinterSettings({
    ...current,
    lastConnectedPrinter: String(printerName || '').trim(),
  });
}

function authenticate(username, password) {
  const user = db
    .prepare('SELECT id, name, username, role FROM users WHERE username = ? AND password = ?')
    .get(username.trim(), hashPassword(password));
  if (!user) {
    throw new Error('اسم المستخدم أو كلمة المرور غير صحيحة');
  }
  return user;
}

function getCatalog() {
  const categories = db.prepare('SELECT id, name FROM categories ORDER BY id').all();
  const products = db
    .prepare(
      `SELECT products.id, products.name, products.price, products.category_id, categories.name AS category_name
       FROM products
       JOIN categories ON categories.id = products.category_id
       ORDER BY products.id`
    )
    .all();
  return { categories, products };
}

function listCashiers() {
  return db.prepare("SELECT id, name, username, role, shift FROM users WHERE role = 'cashier' ORDER BY name").all();
}

function listUsers() {
  return db.prepare('SELECT id, name, username, role, shift FROM users ORDER BY role, name').all();
}

function normalizeUserShift(role, shift) {
  if (role !== 'cashier') return 'full';
  return SHIFT_LABELS[shift] ? shift : 'full';
}

function createUser({ name, username, password, role, shift = 'full' }) {
  if (!name?.trim() || !username?.trim() || !password || !['admin', 'cashier'].includes(role)) {
    throw new Error('User data is incomplete');
  }
  const result = db
    .prepare('INSERT INTO users (name, username, password, role, shift) VALUES (?, ?, ?, ?, ?)')
    .run(name.trim(), username.trim(), hashPassword(password), role, normalizeUserShift(role, shift));
  return db.prepare('SELECT id, name, username, role, shift FROM users WHERE id = ?').get(result.lastInsertRowid);
}

function updateUser(id, { name, username, password, role, shift = 'full' }) {
  const existing = db.prepare('SELECT id, role FROM users WHERE id = ?').get(id);
  if (!existing) throw new Error('User was not found');
  if (!name?.trim() || !username?.trim() || !['admin', 'cashier'].includes(role)) {
    throw new Error('User data is incomplete');
  }

  if (existing.role === 'admin' && role !== 'admin') {
    const adminCount = db.prepare("SELECT COUNT(*) AS count FROM users WHERE role = 'admin'").get().count;
    if (adminCount <= 1) throw new Error('At least one admin user is required');
  }

  if (password) {
    db.prepare('UPDATE users SET name = ?, username = ?, password = ?, role = ?, shift = ? WHERE id = ?').run(
      name.trim(),
      username.trim(),
      hashPassword(password),
      role,
      normalizeUserShift(role, shift),
      id
    );
  } else {
    db.prepare('UPDATE users SET name = ?, username = ?, role = ?, shift = ? WHERE id = ?').run(
      name.trim(),
      username.trim(),
      role,
      normalizeUserShift(role, shift),
      id
    );
  }
  return db.prepare('SELECT id, name, username, role, shift FROM users WHERE id = ?').get(id);
}

function deleteUser(id) {
  const existing = db.prepare('SELECT id, role FROM users WHERE id = ?').get(id);
  if (!existing) throw new Error('User was not found');
  if (existing.role === 'admin') {
    const adminCount = db.prepare("SELECT COUNT(*) AS count FROM users WHERE role = 'admin'").get().count;
    if (adminCount <= 1) throw new Error('At least one admin user is required');
  }
  const orderCount = db.prepare('SELECT COUNT(*) AS count FROM orders WHERE cashier_id = ?').get(id).count;
  if (orderCount > 0) throw new Error('Cannot delete a user with saved orders');
  db.prepare('DELETE FROM users WHERE id = ?').run(id);
  return true;
}

function createCategory({ name }) {
  if (!name?.trim()) throw new Error('Category name is required');
  const result = db.prepare('INSERT INTO categories (name) VALUES (?)').run(name.trim());
  return db.prepare('SELECT id, name FROM categories WHERE id = ?').get(result.lastInsertRowid);
}

function updateCategory(id, { name }) {
  if (!name?.trim()) throw new Error('Category name is required');
  db.prepare('UPDATE categories SET name = ? WHERE id = ?').run(name.trim(), id);
  return db.prepare('SELECT id, name FROM categories WHERE id = ?').get(id);
}

function deleteCategory(id) {
  const productCount = db.prepare('SELECT COUNT(*) AS count FROM products WHERE category_id = ?').get(id).count;
  if (productCount > 0) throw new Error('Move or delete category products first');
  db.prepare('DELETE FROM categories WHERE id = ?').run(id);
  return true;
}

function createProduct({ name, price, categoryId }) {
  const normalizedPrice = Number(price);
  if (!name?.trim() || !Number.isFinite(normalizedPrice) || normalizedPrice < 0 || !categoryId) {
    throw new Error('Product data is incomplete');
  }
  const result = db
    .prepare('INSERT INTO products (name, price, category_id) VALUES (?, ?, ?)')
    .run(name.trim(), normalizedPrice, categoryId);
  return getCatalog().products.find((product) => product.id === Number(result.lastInsertRowid));
}

function updateProduct(id, { name, price, categoryId }) {
  const normalizedPrice = Number(price);
  if (!name?.trim() || !Number.isFinite(normalizedPrice) || normalizedPrice < 0 || !categoryId) {
    throw new Error('Product data is incomplete');
  }
  db.prepare('UPDATE products SET name = ?, price = ?, category_id = ? WHERE id = ?').run(
    name.trim(),
    normalizedPrice,
    categoryId,
    id
  );
  return getCatalog().products.find((product) => product.id === Number(id));
}

function deleteProduct(id) {
  const orderItemCount = db.prepare('SELECT COUNT(*) AS count FROM order_items WHERE product_id = ?').get(id).count;
  if (orderItemCount > 0) throw new Error('Cannot delete a product used in saved orders');
  db.prepare('DELETE FROM products WHERE id = ?').run(id);
  return true;
}

function createOrder({ cashierId, paymentMethod, notes = '', items }) {
  if (!cashierId || !items?.length) {
    throw new Error('لا يمكن إنشاء طلب فارغ');
  }

  const products = db
    .prepare(`SELECT id, name, price FROM products WHERE id IN (${items.map(() => '?').join(',')})`)
    .all(...items.map((item) => item.productId));
  const productMap = new Map(products.map((product) => [product.id, product]));
  const normalizedItems = items.map((item) => {
    const product = productMap.get(item.productId);
    if (!product) throw new Error('منتج غير موجود');
    return {
      productId: product.id,
      name: product.name,
      quantity: Number(item.quantity),
      price: Number(product.price),
    };
  });
  const totalAmount = normalizedItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const cashier = db.prepare("SELECT id, shift FROM users WHERE id = ? AND role = 'cashier'").get(cashierId);
  if (!cashier) throw new Error('Cashier was not found');
  const shift = SHIFT_LABELS[cashier.shift] ? cashier.shift : 'full';

  const transaction = db.transaction(() => {
    const order = db
      .prepare('INSERT INTO orders (cashier_id, total_amount, payment_method, shift, notes, created_at) VALUES (?, ?, ?, ?, ?, ?)')
      .run(cashierId, totalAmount, paymentMethod, shift, String(notes || '').trim(), nowIso());

    const insertItem = db.prepare(
      'INSERT INTO order_items (order_id, product_id, quantity, price) VALUES (?, ?, ?, ?)'
    );
    normalizedItems.forEach((item) => insertItem.run(order.lastInsertRowid, item.productId, item.quantity, item.price));
    return getOrder(order.lastInsertRowid);
  });

  return transaction();
}

function getOrder(orderId) {
  const order = db
    .prepare(
      `SELECT orders.*, users.name AS cashier_name
       FROM orders
       JOIN users ON users.id = orders.cashier_id
       WHERE orders.id = ?`
    )
    .get(orderId);
  if (!order) return null;
  const items = db
    .prepare(
      `SELECT order_items.*, products.name AS product_name
       FROM order_items
       JOIN products ON products.id = order_items.product_id
       WHERE order_items.order_id = ?
       ORDER BY order_items.id`
    )
    .all(orderId);
  return { ...mapOrder(order), shift_label: SHIFT_LABELS[order.shift] || order.shift, settings: getSettings(), items };
}

function listOrders({ role, userId, search = '', date = '', cashierId = '', shift = '' }) {
  const filters = [];
  const params = [];

  if (role === 'cashier') {
    filters.push('orders.cashier_id = ?');
    params.push(userId);
  }
  if (search) {
    filters.push('(orders.id LIKE ? OR users.name LIKE ?)');
    params.push(`%${search}%`, `%${search}%`);
  }
  if (date) {
    filters.push("date(orders.created_at) = date(?)");
    params.push(date);
  }
  if (cashierId) {
    filters.push('orders.cashier_id = ?');
    params.push(cashierId);
  }
  if (shift) {
    filters.push('orders.shift = ?');
    params.push(shift);
  }

  const where = filters.length ? `WHERE ${filters.join(' AND ')}` : '';
  return db
    .prepare(
      `SELECT orders.*, users.name AS cashier_name
       FROM orders
       JOIN users ON users.id = orders.cashier_id
       ${where}
       ORDER BY orders.created_at DESC
       LIMIT 300`
    )
    .all(...params)
    .map(mapOrder);
}

function listDailySales({ role, userId, date = '', cashierId = '', shift = '' }) {
  const filters = [];
  const params = [];

  if (role === 'cashier') {
    filters.push('orders.cashier_id = ?');
    params.push(userId);
  } else if (cashierId) {
    filters.push('orders.cashier_id = ?');
    params.push(cashierId);
  }
  if (date) {
    filters.push("date(orders.created_at) = date(?)");
    params.push(date);
  }
  if (shift) {
    filters.push('orders.shift = ?');
    params.push(shift);
  }

  const where = filters.length ? `WHERE ${filters.join(' AND ')}` : '';
  return db
    .prepare(
      `SELECT
        users.id AS cashier_id,
        users.name AS cashier_name,
        date(orders.created_at) AS sale_date,
        orders.shift,
        COUNT(orders.id) AS orders_count,
        SUM(orders.total_amount) AS total_amount,
        SUM(CASE WHEN orders.payment_method = 'cash' THEN orders.total_amount ELSE 0 END) AS cash_total,
        SUM(CASE WHEN orders.payment_method = 'bankk' THEN orders.total_amount ELSE 0 END) AS bankk_total,
        SUM(CASE WHEN orders.payment_method = 'fwary' THEN orders.total_amount ELSE 0 END) AS fwary_total
       FROM orders
       JOIN users ON users.id = orders.cashier_id
       ${where}
       GROUP BY users.id, date(orders.created_at), orders.shift
       ORDER BY sale_date DESC, users.name`
    )
    .all(...params)
    .map((row) => ({ ...row, shift_label: SHIFT_LABELS[row.shift] || row.shift }));
}

function getDailySalesDetail({ role, userId, cashierId, date, shift }) {
  const resolvedCashierId = role === 'cashier' ? userId : cashierId;
  if (!resolvedCashierId || !date || !shift) throw new Error('Daily sales filters are incomplete');
  const orders = listOrders({ role: 'admin', cashierId: resolvedCashierId, date, shift });
  const cashier = db.prepare('SELECT id, name FROM users WHERE id = ?').get(resolvedCashierId);
  const items = db
    .prepare(
      `SELECT products.name AS name, SUM(order_items.quantity) AS quantity, SUM(order_items.quantity * order_items.price) AS total
       FROM order_items
       JOIN orders ON orders.id = order_items.order_id
       JOIN products ON products.id = order_items.product_id
       WHERE orders.cashier_id = ? AND date(orders.created_at) = date(?) AND orders.shift = ?
       GROUP BY products.id
       ORDER BY quantity DESC, total DESC`
    )
    .all(resolvedCashierId, date, shift);
  return {
    cashier,
    date,
    shift,
    shift_label: SHIFT_LABELS[shift] || shift,
    settings: getSettings(),
    orders,
    items,
    totals: orders.reduce(
      (summary, order) => {
        summary.total_amount += order.total_amount;
        summary.orders_count += 1;
        summary[`${order.payment_method}_total`] += order.total_amount;
        return summary;
      },
      { total_amount: 0, orders_count: 0, cash_total: 0, bankk_total: 0, fwary_total: 0 }
    ),
  };
}

function deleteDailySales({ role, userId, cashierId, date, shift }) {
  const resolvedCashierId = role === 'cashier' ? userId : cashierId;
  if (!resolvedCashierId || !date || !shift) throw new Error('Daily sales filters are incomplete');
  const transaction = db.transaction(() => {
    const orders = db
      .prepare('SELECT id FROM orders WHERE cashier_id = ? AND date(created_at) = date(?) AND shift = ?')
      .all(resolvedCashierId, date, shift);
    orders.forEach((order) => db.prepare('DELETE FROM orders WHERE id = ?').run(order.id));
    return orders.length;
  });
  return { deletedOrders: transaction() };
}

function getDashboardStats() {
  const today = db.prepare("SELECT COALESCE(SUM(total_amount), 0) AS total FROM orders WHERE date(created_at) = date('now')").get();
  const month = db.prepare("SELECT COALESCE(SUM(total_amount), 0) AS total FROM orders WHERE strftime('%Y-%m', created_at) = strftime('%Y-%m', 'now')").get();
  const year = db.prepare("SELECT COALESCE(SUM(total_amount), 0) AS total FROM orders WHERE strftime('%Y', created_at) = strftime('%Y', 'now')").get();
  const orderCount = db.prepare('SELECT COUNT(*) AS count FROM orders').get();
  const recentOrders = listOrders({ role: 'admin' }).slice(0, 8);
  return {
    cards: {
      dailySales: today.total,
      monthlySales: month.total,
      yearlySales: year.total,
      totalOrders: orderCount.count,
    },
    recentOrders,
    ...getReports(),
  };
}

function getReports() {
  return {
    settings: getSettings(),
    salesOverTime: db
      .prepare(
        `SELECT date(created_at) AS label, SUM(total_amount) AS total
         FROM orders
         GROUP BY date(created_at)
         ORDER BY label DESC
         LIMIT 14`
      )
      .all()
      .reverse(),
    paymentBreakdown: db
      .prepare(
        `SELECT payment_method AS method, SUM(total_amount) AS total, COUNT(*) AS count
         FROM orders
         GROUP BY payment_method`
      )
      .all()
      .map((row) => ({ ...row, label: PAYMENT_LABELS[row.method] })),
    topProducts: db
      .prepare(
        `SELECT products.name AS name, SUM(order_items.quantity) AS quantity, SUM(order_items.quantity * order_items.price) AS total
         FROM order_items
         JOIN products ON products.id = order_items.product_id
         GROUP BY products.id
         ORDER BY quantity DESC, total DESC
         LIMIT 10`
      )
      .all(),
    itemSales: db
      .prepare(
        `SELECT products.name AS name, categories.name AS category_name, SUM(order_items.quantity) AS quantity, SUM(order_items.quantity * order_items.price) AS total
         FROM order_items
         JOIN products ON products.id = order_items.product_id
         JOIN categories ON categories.id = products.category_id
         GROUP BY products.id
         ORDER BY quantity DESC, total DESC`
      )
      .all(),
    cashierPerformance: db
      .prepare(
        `SELECT users.name AS name, COUNT(orders.id) AS orders, COALESCE(SUM(orders.total_amount), 0) AS total
         FROM users
         LEFT JOIN orders ON orders.cashier_id = users.id
         WHERE users.role = 'cashier'
         GROUP BY users.id
         ORDER BY total DESC`
      )
      .all(),
  };
}

function summarizeOrders(whereClause = '', params = []) {
  const totals = db
    .prepare(
      `SELECT
         COUNT(*) AS orders_count,
         COALESCE(SUM(total_amount), 0) AS total_amount,
         COALESCE(SUM(CASE WHEN payment_method = 'cash' THEN total_amount ELSE 0 END), 0) AS cash_total,
         COALESCE(SUM(CASE WHEN payment_method = 'bankk' THEN total_amount ELSE 0 END), 0) AS bankk_total,
         COALESCE(SUM(CASE WHEN payment_method = 'fwary' THEN total_amount ELSE 0 END), 0) AS fwary_total
       FROM orders
       ${whereClause}`
    )
    .get(...params);
  const topProducts = db
    .prepare(
      `SELECT products.name AS name, SUM(order_items.quantity) AS quantity, SUM(order_items.quantity * order_items.price) AS total
       FROM order_items
       JOIN orders ON orders.id = order_items.order_id
       JOIN products ON products.id = order_items.product_id
       ${whereClause ? whereClause.replace(/\bcreated_at\b/g, 'orders.created_at').replace(/\bcashier_id\b/g, 'orders.cashier_id') : ''}
       GROUP BY products.id
       ORDER BY quantity DESC, total DESC
       LIMIT 20`
    )
    .all(...params);
  return { totals, topProducts };
}

function getMonthlyReport({ month = '' } = {}) {
  const targetMonth = month || new Date().toISOString().slice(0, 7);
  const { totals, topProducts } = summarizeOrders("WHERE strftime('%Y-%m', created_at) = ?", [targetMonth]);
  return {
    settings: getSettings(),
    month: targetMonth,
    periodLabel: targetMonth,
    totals,
    topProducts,
  };
}

function getYearlyReport({ year = '' } = {}) {
  const targetYear = year || new Date().getFullYear().toString();
  const { totals, topProducts } = summarizeOrders("WHERE strftime('%Y', created_at) = ?", [targetYear]);
  return {
    settings: getSettings(),
    year: targetYear,
    periodLabel: targetYear,
    totals,
    topProducts,
  };
}

function getCashierReport({ cashierId = '' } = {}) {
  if (!cashierId) throw new Error('معرف الكاشير مطلوب');
  const cashier = db.prepare('SELECT id, name FROM users WHERE id = ?').get(cashierId);
  const { totals } = summarizeOrders('WHERE cashier_id = ?', [cashierId]);
  const paymentBreakdown = db
    .prepare(
      `SELECT payment_method AS method, SUM(total_amount) AS total, COUNT(*) AS count
       FROM orders
       WHERE cashier_id = ?
       GROUP BY payment_method`
    )
    .all(cashierId)
    .map((row) => ({ ...row, label: PAYMENT_LABELS[row.method] }));
  return {
    settings: getSettings(),
    cashier,
    periodLabel: 'كل الفترات',
    totals,
    paymentBreakdown,
  };
}

module.exports = {
  PAYMENT_LABELS,
  SHIFT_LABELS,
  authenticate,
  createCategory,
  createOrder,
  createProduct,
  createUser,
  deleteCategory,
  deleteDailySales,
  deleteProduct,
  deleteUser,
  getDailySalesDetail,
  getCashierReport,
  getCatalog,
  getDashboardStats,
  getMonthlyReport,
  getOrder,
  getPrinterSettings,
  getReports,
  getSettings,
  getYearlyReport,
  initDatabase,
  listCashiers,
  listDailySales,
  listOrders,
  listUsers,
  updateCategory,
  updateLastConnectedPrinter,
  updatePrinterSettings,
  updateProduct,
  updateSettings,
  updateUser,
};
