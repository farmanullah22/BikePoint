const initSqlJs = require('sql.js');
const path = require('path');
const fs = require('fs');
const { app } = require('electron');
const log = require('electron-log');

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
                ['admin', 'admin123', 'admin']);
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

        this.save();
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
        this.save();
        const result = this.db.exec("SELECT last_insert_rowid() as id");
        return result[0].values[0][0];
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
