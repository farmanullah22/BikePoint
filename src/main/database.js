const initSqlJs = require('sql.js');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const { app } = require('electron');
const log = require('electron-log');

function hashPassword(password) {
    const salt = crypto.randomBytes(16).toString('hex');
    const derived = crypto.scryptSync(String(password), salt, 64).toString('hex');
    return `scrypt:${salt}:${derived}`;
}

function verifyPassword(password, stored) {
    if (!stored) return false;
    if (stored.startsWith('scrypt:')) {
        const parts = stored.split(':');
        if (parts.length !== 3) return false;
        const salt = parts[1];
        const expected = Buffer.from(parts[2], 'hex');
        const actual = crypto.scryptSync(String(password), salt, 64);
        return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
    }
    return String(password) === String(stored);
}

class BikePointDatabase {
    constructor() {
        this.db = null;
        this.dbPath = null;
        this.ready = false;
    }

    async init() {
        if (this.ready) return;
        
        const userDataPath = app.getPath('userData');
        this.dbPath = path.join(userDataPath, 'bikepoint.db');
        
        log.info('Database path:', this.dbPath);
        
        const SQL = await initSqlJs();
        
        if (fs.existsSync(this.dbPath)) {
            const fileBuffer = fs.readFileSync(this.dbPath);
            this.db = new SQL.Database(fileBuffer);
            log.info('Loaded existing database');
        } else {
            this.db = new SQL.Database();
            log.info('Created new database');
        }
        
        this.createTables();
        this.ready = true;
        log.info('Database initialized successfully');
    }

    createTables() {
        this.db.run(`
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                username TEXT UNIQUE NOT NULL,
                password TEXT NOT NULL,
                role TEXT CHECK(role IN ('admin', 'cashier')) DEFAULT 'cashier',
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        `);

        this.db.run(`
            CREATE TABLE IF NOT EXISTS categories (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT UNIQUE NOT NULL,
                description TEXT
            )
        `);

        this.db.run(`
            CREATE TABLE IF NOT EXISTS suppliers (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                company_name TEXT NOT NULL,
                contact_person TEXT,
                email TEXT,
                phone TEXT,
                address TEXT,
                notes TEXT,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        `);

        this.db.run(`
            CREATE TABLE IF NOT EXISTS products (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                sku TEXT UNIQUE NOT NULL,
                name TEXT NOT NULL,
                category_id INTEGER REFERENCES categories(id),
                quantity INTEGER DEFAULT 0,
                cost_price REAL NOT NULL,
                sale_price REAL NOT NULL,
                reorder_level INTEGER DEFAULT 10,
                supplier_id INTEGER REFERENCES suppliers(id),
                description TEXT,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        `);

        this.db.run(`
            CREATE TABLE IF NOT EXISTS customers (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                email TEXT,
                phone TEXT,
                address TEXT,
                notes TEXT,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        `);

        this.db.run(`
            CREATE TABLE IF NOT EXISTS sales (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                customer_id INTEGER REFERENCES customers(id),
                total_amount REAL NOT NULL,
                profit REAL NOT NULL,
                sale_date DATETIME DEFAULT CURRENT_TIMESTAMP,
                created_by INTEGER REFERENCES users(id)
            )
        `);

        this.db.run(`
            CREATE TABLE IF NOT EXISTS sale_items (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                sale_id INTEGER REFERENCES sales(id) ON DELETE CASCADE,
                product_id INTEGER REFERENCES products(id),
                quantity INTEGER NOT NULL,
                unit_price REAL NOT NULL,
                cost_price REAL NOT NULL,
                subtotal REAL NOT NULL
            )
        `);

        this.db.run(`
            CREATE TABLE IF NOT EXISTS purchases (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                supplier_id INTEGER REFERENCES suppliers(id),
                total_amount REAL NOT NULL,
                purchase_date DATETIME DEFAULT CURRENT_TIMESTAMP,
                notes TEXT
            )
        `);

        this.db.run(`
            CREATE TABLE IF NOT EXISTS purchase_items (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                purchase_id INTEGER REFERENCES purchases(id) ON DELETE CASCADE,
                product_id INTEGER REFERENCES products(id),
                quantity INTEGER NOT NULL,
                unit_cost REAL NOT NULL,
                subtotal REAL NOT NULL
            )
        `);

        this.db.run(`
            CREATE TABLE IF NOT EXISTS settings (
                key TEXT PRIMARY KEY,
                value TEXT
            )
        `);

        const adminUser = this.db.exec("SELECT * FROM users WHERE username = 'admin'");
        if (adminUser.length === 0 || adminUser[0].values.length === 0) {
            this.db.run("INSERT INTO users (username, password, role) VALUES (?, ?, ?)", 
                ['admin', hashPassword('admin123'), 'admin']);
            log.info('Default admin user created');
        } else {
            log.info('Admin user already exists');
        }
        
        const checkAdmin = this.db.exec("SELECT id, username FROM users");
        log.info('Users in database:', checkAdmin);

        const defaultCategories = [
            { name: 'Helmets', description: 'Bike helmets for all ages' },
            { name: 'Lights', description: 'Bike lights and reflectors' },
            { name: 'Locks', description: 'Bike locks and security' },
            { name: 'Tires', description: 'Bike tires and tubes' },
            { name: 'Components', description: 'Bike parts and components' },
            { name: 'Accessories', description: 'Various bike accessories' },
            { name: 'Clothing', description: 'Bike clothing and gear' },
            { name: 'Tools', description: 'Bike maintenance tools' }
        ];

        const existingCategories = this.db.exec("SELECT name FROM categories");
        const existingNames = existingCategories.length > 0 ? existingCategories[0].values.map(r => r[0]) : [];
        
        for (const cat of defaultCategories) {
            if (!existingNames.includes(cat.name)) {
                this.db.run("INSERT INTO categories (name, description) VALUES (?, ?)", 
                    [cat.name, cat.description]);
            }
        }

        const defaultSettings = {
            shop_name: 'BikePoint Atelier',
            shop_tagline: 'Precision Bike Accessories & Workshop',
            shop_phone: '+92 300 555 0199',
            shop_address: 'Suite 12, Cycle Boulevard, Lahore',
            currency: 'PKR'
        };
        for (const [key, value] of Object.entries(defaultSettings)) {
            this.db.run("INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)", [key, value]);
        }

        this.save();
    }

    authenticate(username, password) {
        const user = this.get("SELECT * FROM users WHERE username = ?", [username]);
        if (!user || !verifyPassword(password, user.password)) {
            return null;
        }
        if (!String(user.password).startsWith('scrypt:')) {
            this.run("UPDATE users SET password = ? WHERE id = ?", [hashPassword(password), user.id]);
        }
        return { id: user.id, username: user.username, role: user.role, created_at: user.created_at };
    }

    changePassword(userId, currentPassword, newPassword) {
        const user = this.get("SELECT * FROM users WHERE id = ?", [userId]);
        if (!user || !verifyPassword(currentPassword, user.password)) {
            return { ok: false, error: 'Current password is incorrect' };
        }
        this.run("UPDATE users SET password = ? WHERE id = ?", [hashPassword(newPassword), userId]);
        return { ok: true };
    }

    seedDemoData() {
        const existingProducts = this.get("SELECT COUNT(*) as count FROM products");
        if (existingProducts && existingProducts.count > 0) {
            return { seeded: false, message: 'Database already contains products' };
        }

        const suppliers = [
            ['Shimano Pro Distribution', 'Tariq Mahmood', 'orders@shimanopro.pk', '+92 321 4100221', 'Industrial Estate, Sialkot', 'Official drivetrain & brake components'],
            ['VeloGuard International', 'Sarah Khan', 'sales@veloguard.io', '+92 333 9801122', 'Clifton Block 4, Karachi', 'MIPS helmets, locks & LED lighting'],
            ['Continental Tyres Co.', 'Bilal Ahmed', 'supply@contibike.pk', '+92 301 7745510', 'Gulberg III, Lahore', 'Road & MTB tires, butyl & TPU tubes']
        ];
        const supplierIds = suppliers.map(s =>
            this.insert("INSERT INTO suppliers (company_name, contact_person, email, phone, address, notes) VALUES (?, ?, ?, ?, ?, ?)", s)
        );

        const cats = this.all("SELECT id, name FROM categories");
        const catMap = Object.fromEntries(cats.map(c => [c.name, c.id]));

        const products = [
            ['BP-HLM-001', 'AeroPro Carbon MIPS Helmet', catMap['Helmets'], 18, 8500, 13900, 8, supplierIds[1], 'Ultralight ventilated road helmet with MIPS impact protection'],
            ['BP-HLM-002', 'TrailBlaze Enduro Helmet', catMap['Helmets'], 5, 6200, 9800, 6, supplierIds[1], 'Extended coverage trail helmet with magnetic visor'],
            ['BP-LGT-101', 'LumenX 1200lm Headlight', catMap['Lights'], 24, 2900, 4800, 8, supplierIds[1], 'USB-C rechargeable CNC aluminum commuter headlight'],
            ['BP-LGT-102', 'PulseRadar Smart Tail Light', catMap['Lights'], 4, 1800, 3200, 8, supplierIds[1], 'Brake-sensing rear LED beacon with 36h battery'],
            ['BP-LCK-201', 'Krypton Forged U-Lock Pro', catMap['Locks'], 14, 3400, 5600, 6, supplierIds[1], '14mm hardened shackle with double deadbolt cylinder'],
            ['BP-TIR-301', 'GrandPrix 5000 700x28c Tire', catMap['Tires'], 22, 5400, 8600, 10, supplierIds[2], 'Vectran puncture breaker folding clincher tire'],
            ['BP-TIR-302', 'UltraLight TPU Inner Tube', catMap['Tires'], 7, 1100, 2100, 12, supplierIds[2], 'Compact 36g thermoplastic tube with 60mm valve'],
            ['BP-CMP-401', 'Deore XT 12-Speed Cassette', catMap['Components'], 9, 12500, 18500, 5, supplierIds[0], '10-51T Hyperglide+ wide-range MTB cassette'],
            ['BP-CMP-402', 'Hydraulic Disc Brake Pad Set', catMap['Components'], 32, 950, 1850, 10, supplierIds[0], 'Resin finned cooling pads for crisp modulation'],
            ['BP-ACC-501', 'CarbonSide Bottle Cage', catMap['Accessories'], 28, 1200, 2400, 8, supplierIds[0], 'Side-entry matte carbon composite bottle cage'],
            ['BP-CLG-601', 'Thermal Gel Cycling Gloves', catMap['Clothing'], 3, 1450, 2750, 6, supplierIds[1], 'Windproof touchscreen gloves with shock-absorbing palm'],
            ['BP-TLS-701', 'ProTorque 2-14Nm Wrench Kit', catMap['Tools'], 11, 4600, 7900, 5, supplierIds[0], 'Calibrated micro-click torque wrench with S2 steel bits']
        ];
        const productIds = products.map(p =>
            this.insert("INSERT INTO products (sku, name, category_id, quantity, cost_price, sale_price, reorder_level, supplier_id, description) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)", p)
        );

        const customers = [
            ['Zainab Raza', 'zainab.raza@example.com', '+92 300 4412398', 'DHA Phase 5, Lahore', 'Weekend endurance road cyclist'],
            ['Hamza Qureshi', 'hamza.q@example.com', '+92 321 8891204', 'F-7/2, Islamabad', 'Trail & gravel club member'],
            ['Usman Farooq', 'usman.f@example.com', '+92 334 5509182', 'Model Town, Lahore', 'Daily commuter e-bike rider'],
            ['Ayesha Siddiqui', 'ayesha.s@example.com', '+92 345 7123045', 'Bahria Town, Rawalpindi', 'Triathlon group buyer']
        ];
        const customerIds = customers.map(c =>
            this.insert("INSERT INTO customers (name, email, phone, address, notes) VALUES (?, ?, ?, ?, ?)", c)
        );

        // Seed recent purchases
        const p1 = this.insert("INSERT INTO purchases (supplier_id, total_amount, purchase_date, notes) VALUES (?, ?, datetime('now', '-18 days'), ?)", [supplierIds[1], 118500, 'Monthly helmet & lighting restock']);
        this.db.run("INSERT INTO purchase_items (purchase_id, product_id, quantity, unit_cost, subtotal) VALUES (?, ?, ?, ?, ?)", [p1, productIds[0], 10, 8500, 85000]);
        this.db.run("INSERT INTO purchase_items (purchase_id, product_id, quantity, unit_cost, subtotal) VALUES (?, ?, ?, ?, ?)", [p1, productIds[2], 10, 2900, 29000]);
        this.db.run("INSERT INTO purchase_items (purchase_id, product_id, quantity, unit_cost, subtotal) VALUES (?, ?, ?, ?, ?)", [p1, productIds[3], 2, 2250, 4500]);

        const p2 = this.insert("INSERT INTO purchases (supplier_id, total_amount, purchase_date, notes) VALUES (?, ?, datetime('now', '-7 days'), ?)", [supplierIds[0], 91500, 'Shimano workshop stock order']);
        this.db.run("INSERT INTO purchase_items (purchase_id, product_id, quantity, unit_cost, subtotal) VALUES (?, ?, ?, ?, ?)", [p2, productIds[7], 5, 12500, 62500]);
        this.db.run("INSERT INTO purchase_items (purchase_id, product_id, quantity, unit_cost, subtotal) VALUES (?, ?, ?, ?, ?)", [p2, productIds[8], 20, 950, 19000]);
        this.db.run("INSERT INTO purchase_items (purchase_id, product_id, quantity, unit_cost, subtotal) VALUES (?, ?, ?, ?, ?)", [p2, productIds[11], 2, 5000, 10000]);

        // Seed sales over the last 21 days so charts look alive immediately
        const salesSpecs = [
            { daysAgo: 20, cust: customerIds[0], items: [[0, 1], [5, 2]] },
            { daysAgo: 15, cust: customerIds[1], items: [[7, 1], [8, 2]] },
            { daysAgo: 11, cust: customerIds[2], items: [[2, 2], [4, 1]] },
            { daysAgo: 8, cust: null, items: [[9, 2], [6, 3]] },
            { daysAgo: 5, cust: customerIds[3], items: [[0, 2], [3, 2], [10, 1]] },
            { daysAgo: 2, cust: customerIds[0], items: [[11, 1], [5, 2]] },
            { daysAgo: 0, cust: customerIds[1], items: [[1, 1], [2, 1], [8, 2]] }
        ];
        for (const spec of salesSpecs) {
            let total = 0;
            let profit = 0;
            for (const [pIdx, qty] of spec.items) {
                const prod = products[pIdx];
                total += prod[5] * qty;
                profit += (prod[5] - prod[4]) * qty;
            }
            const saleId = this.insert(
                `INSERT INTO sales (customer_id, total_amount, profit, sale_date, created_by) VALUES (?, ?, ?, datetime('now', ?), 1)`,
                [spec.cust, total, profit, `-${spec.daysAgo} days`]
            );
            for (const [pIdx, qty] of spec.items) {
                const prod = products[pIdx];
                this.db.run(
                    "INSERT INTO sale_items (sale_id, product_id, quantity, unit_price, cost_price, subtotal) VALUES (?, ?, ?, ?, ?, ?)",
                    [saleId, productIds[pIdx], qty, prod[5], prod[4], prod[5] * qty]
                );
            }
        }

        this.save();
        return { seeded: true };
    }

    save() {
        const data = this.db.export();
        const buffer = Buffer.from(data);
        fs.writeFileSync(this.dbPath, buffer);
    }

    get(sql, params = []) {
        try {
            if (params && params.length > 0) {
                const allResults = [];
                const stmt = this.db.prepare(sql);
                stmt.bind(params);
                while (stmt.step()) {
                    allResults.push(stmt.getAsObject());
                }
                stmt.free();
                return allResults.length > 0 ? allResults[0] : null;
            }
            
            const stmt = this.db.prepare(sql);
            if (stmt.step()) {
                var row = stmt.getAsObject();
                stmt.free();
                return row;
            }
            stmt.free();
            return null;
        } catch (err) {
            log.error('Database get error:', err, 'SQL:', sql, 'Params:', params);
            throw err;
        }
    }

    all(sql, params = []) {
        try {
            if (params && params.length > 0) {
                const execResult = this.db.exec(sql, params);
                if (execResult.length === 0) return [];
                
                const columns = execResult[0].columns;
                return execResult[0].values.map(values => {
                    const row = {};
                    columns.forEach((col, i) => row[col] = values[i]);
                    return row;
                });
            }
            
            const results = [];
            const stmt = this.db.prepare(sql);
            while (stmt.step()) {
                results.push(stmt.getAsObject());
            }
            stmt.free();
            return results;
        } catch (err) {
            log.error('Database all error:', err);
            throw err;
        }
    }

    run(sql, params = []) {
        this.db.run(sql, params);
        this.save();
        return { changes: this.db.getRowsModified() };
    }

    insert(sql, params = []) {
        this.db.run(sql, params);
        const result = this.db.exec("SELECT last_insert_rowid() as id");
        const insertedId = result[0].values[0][0];
        this.save();
        return insertedId;
    }

    close() {
        if (this.db) {
            this.save();
            this.db.close();
            log.info('Database connection closed');
        }
    }

    async backup(destPath) {
        this.save();
        fs.copyFileSync(this.dbPath, destPath);
        log.info('Database backed up to:', destPath);
    }
}

module.exports = BikePointDatabase;
