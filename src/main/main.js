const { app, BrowserWindow, ipcMain, dialog, Notification, Menu } = require('electron');
const path = require('path');
const log = require('electron-log');
const Database = require('./database');
const ReportGenerator = require('./reports');

log.transports.file.level = 'info';
log.transports.console.level = 'debug';
log.info('Application starting...');

let mainWindow;
let db;

process.on('uncaughtException', (error) => {
    log.error('Uncaught Exception:', error);
    app.quit();
});

process.on('unhandledRejection', (reason, promise) => {
    log.error('Unhandled Rejection at:', promise, 'reason:', reason);
});

function createWindow() {
    mainWindow = new BrowserWindow({
        width: 1400,
        height: 900,
        minWidth: 1200,
        minHeight: 800,
        webPreferences: {
            nodeIntegration: false,
            contextIsolation: true,
            preload: path.join(__dirname, 'preload.js')
        },
        show: false,
        backgroundColor: '#f8fafc'
    });

    mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'));

    mainWindow.once('ready-to-show', () => {
        mainWindow.show();
        log.info('Main window displayed');
    });

    mainWindow.on('closed', () => {
        mainWindow = null;
    });

    createMenu();
}

function createMenu() {
    const template = [
        {
            label: 'File',
            submenu: [
                {
                    label: 'Backup Database',
                    click: async () => {
                        const result = await dialog.showSaveDialog(mainWindow, {
                            title: 'Backup Database',
                            defaultPath: `bikepoint-backup-${new Date().toISOString().split('T')[0]}.db`,
                            filters: [{ name: 'SQLite Database', extensions: ['db'] }]
                        });
                        if (!result.canceled && result.filePath) {
                            try {
                                await db.backup(result.filePath);
                                mainWindow.webContents.send('notification', {
                                    type: 'success',
                                    message: 'Database backup created successfully!'
                                });
                            } catch (err) {
                                log.error('Backup error:', err);
                                mainWindow.webContents.send('notification', {
                                    type: 'error',
                                    message: 'Failed to create backup'
                                });
                            }
                        }
                    }
                },
                { type: 'separator' },
                { role: 'quit' }
            ]
        },
        {
            label: 'Edit',
            submenu: [
                { role: 'undo' },
                { role: 'redo' },
                { type: 'separator' },
                { role: 'cut' },
                { role: 'copy' },
                { role: 'paste' },
                { role: 'selectAll' }
            ]
        },
        {
            label: 'View',
            submenu: [
                { role: 'reload' },
                { role: 'forceReload' },
                { role: 'toggleDevTools' },
                { type: 'separator' },
                { role: 'resetZoom' },
                { role: 'zoomIn' },
                { role: 'zoomOut' },
                { type: 'separator' },
                { role: 'togglefullscreen' }
            ]
        },
        {
            label: 'Window',
            submenu: [
                { role: 'minimize' },
                { role: 'close' }
            ]
        },
        {
            label: 'Help',
            submenu: [
                {
                    label: 'About BikePoint',
                    click: () => {
                        dialog.showMessageBox(mainWindow, {
                            type: 'info',
                            title: 'About BikePoint',
                            message: 'BikePoint v1.0.0',
                            detail: 'Bike Accessories Shop Management System\n\nA comprehensive solution for managing your bike shop inventory, sales, and customer relations.'
                        });
                    }
                }
            ]
        }
    ];

    const menu = Menu.buildFromTemplate(template);
    Menu.setApplicationMenu(menu);
}

app.whenReady().then(async () => {
    log.info('App ready, initializing database...');
    db = new Database();
    await db.init();
    createWindow();

    app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) {
            createWindow();
        }
    });
});

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        app.quit();
    }
});

app.on('before-quit', () => {
    if (db) {
        db.close();
    }
});

ipcMain.handle('auth:login', async (event, { username, password }) => {
    try {
        const result = db.authenticate(username, password);
        log.info('Login attempt for:', username, 'success:', Boolean(result));
        return result;
    } catch (err) {
        log.error('Login error:', err);
        throw err;
    }
});

ipcMain.handle('auth:change-password', async (event, { userId, currentPassword, newPassword }) => {
    try {
        return db.changePassword(userId, currentPassword, newPassword);
    } catch (err) {
        log.error('Change password error:', err);
        throw err;
    }
});

ipcMain.handle('app:seed-demo', async () => {
    try {
        return db.seedDemoData();
    } catch (err) {
        log.error('Seed demo error:', err);
        throw err;
    }
});

ipcMain.handle('db:get', async (event, { sql, params }) => {
    try {
        log.info('DB GET:', sql, 'Params:', params);
        const result = db.get(sql, params);
        log.info('DB GET Result:', result);
        return result;
    } catch (err) {
        log.error('DB get error:', err);
        throw err;
    }
});

ipcMain.handle('db:all', async (event, { sql, params }) => {
    try {
        return db.all(sql, params);
    } catch (err) {
        log.error('DB all error:', err);
        throw err;
    }
});

ipcMain.handle('db:run', async (event, { sql, params }) => {
    try {
        return db.run(sql, params);
    } catch (err) {
        log.error('DB run error:', err);
        throw err;
    }
});

ipcMain.handle('db:insert', async (event, { sql, params }) => {
    try {
        return db.insert(sql, params);
    } catch (err) {
        log.error('DB insert error:', err);
        throw err;
    }
});

ipcMain.handle('app:backup', async () => {
    const result = await dialog.showSaveDialog(mainWindow, {
        title: 'Backup Database',
        defaultPath: `bikepoint-backup-${new Date().toISOString().split('T')[0]}.db`,
        filters: [{ name: 'SQLite Database', extensions: ['db'] }]
    });
    if (!result.canceled && result.filePath) {
        await db.backup(result.filePath);
        return result.filePath;
    }
    return null;
});

ipcMain.handle('app:export-pdf', async (event, { type, data, dateRange }) => {
    try {
        const pdfBuffer = await ReportGenerator.generatePDF(type, data, dateRange, db);
        
        const result = await dialog.showSaveDialog(mainWindow, {
            title: 'Save PDF Report',
            defaultPath: `${type}-report-${new Date().toISOString().split('T')[0]}.pdf`,
            filters: [{ name: 'PDF Files', extensions: ['pdf'] }]
        });
        
        if (!result.canceled && result.filePath) {
            const fs = require('fs');
            fs.writeFileSync(result.filePath, Buffer.from(pdfBuffer));
            return result.filePath;
        }
        return null;
    } catch (err) {
        log.error('PDF export error:', err);
        throw err;
    }
});

ipcMain.handle('app:export-excel', async (event, { type, data, dateRange }) => {
    try {
        const excelBuffer = await ReportGenerator.generateExcel(type, data, dateRange, db);
        
        const result = await dialog.showSaveDialog(mainWindow, {
            title: 'Save Excel Report',
            defaultPath: `${type}-report-${new Date().toISOString().split('T')[0]}.xlsx`,
            filters: [{ name: 'Excel Files', extensions: ['xlsx'] }]
        });
        
        if (!result.canceled && result.filePath) {
            const fs = require('fs');
            fs.writeFileSync(result.filePath, Buffer.from(excelBuffer));
            return result.filePath;
        }
        return null;
    } catch (err) {
        log.error('Excel export error:', err);
        throw err;
    }
});

ipcMain.handle('dialog:save', async (event, options) => {
    const result = await dialog.showSaveDialog(mainWindow, options);
    return result;
});

ipcMain.handle('notification:show', async (event, { title, body }) => {
    if (Notification.isSupported()) {
        new Notification({ title, body }).show();
    }
});

ipcMain.handle('get:stats', async () => {
    try {
        const stats = {};
        
        const totalSales = db.get("SELECT COALESCE(SUM(total_amount), 0) as total FROM sales");
        stats.totalSales = totalSales ? totalSales.total : 0;
        
        const totalProfit = db.get("SELECT COALESCE(SUM(profit), 0) as total FROM sales");
        stats.totalProfit = totalProfit ? totalProfit.total : 0;
        
        const totalLoss = db.get("SELECT COALESCE(SUM(total_amount), 0) as total FROM purchases");
        stats.totalLoss = totalLoss ? totalLoss.total : 0;
        
        const totalInventory = db.get("SELECT COALESCE(SUM(quantity), 0) as total FROM products");
        stats.totalInventoryItems = totalInventory ? totalInventory.total : 0;
        
        const inventoryValue = db.get("SELECT COALESCE(SUM(quantity * cost_price), 0) as total FROM products");
        stats.totalInventoryValue = inventoryValue ? inventoryValue.total : 0;
        
        const totalCustomers = db.get("SELECT COUNT(*) as total FROM customers");
        stats.totalCustomers = totalCustomers ? totalCustomers.total : 0;
        
        const lowStockProducts = db.all("SELECT * FROM products WHERE quantity <= reorder_level");
        stats.lowStockProducts = lowStockProducts;
        stats.lowStockCount = lowStockProducts ? lowStockProducts.length : 0;
        
        const todaySales = db.get(`SELECT COALESCE(SUM(total_amount), 0) as total FROM sales WHERE date(sale_date) = date('now')`);
        stats.todaySales = todaySales ? todaySales.total : 0;
        
        const weekSales = db.get(`SELECT COALESCE(SUM(total_amount), 0) as total FROM sales WHERE sale_date >= datetime('now', '-7 days')`);
        stats.weekSales = weekSales ? weekSales.total : 0;
        
        const monthSales = db.get(`SELECT COALESCE(SUM(total_amount), 0) as total FROM sales WHERE sale_date >= datetime('now', '-30 days')`);
        stats.monthSales = monthSales ? monthSales.total : 0;

        const totalProducts = db.get("SELECT COUNT(*) as total FROM products");
        stats.totalProducts = totalProducts ? totalProducts.total : 0;

        const totalSalesCount = db.get("SELECT COUNT(*) as total FROM sales");
        stats.totalSalesCount = totalSalesCount ? totalSalesCount.total : 0;

        stats.recentSales = db.all(`
            SELECT s.id, s.total_amount, s.profit, s.sale_date, c.name as customer_name
            FROM sales s
            LEFT JOIN customers c ON s.customer_id = c.id
            ORDER BY s.sale_date DESC, s.id DESC
            LIMIT 6
        `);

        stats.topProducts = db.all(`
            SELECT p.id, p.name, p.sku, COALESCE(SUM(si.quantity), 0) as units_sold, COALESCE(SUM(si.subtotal), 0) as revenue
            FROM sale_items si
            JOIN products p ON si.product_id = p.id
            GROUP BY p.id
            ORDER BY units_sold DESC
            LIMIT 5
        `);

        stats.categoryBreakdown = db.all(`
            SELECT COALESCE(c.name, 'Uncategorized') as name, COUNT(p.id) as product_count, COALESCE(SUM(p.quantity * p.cost_price), 0) as value
            FROM products p
            LEFT JOIN categories c ON p.category_id = c.id
            GROUP BY c.id
            ORDER BY value DESC
        `);

        return stats;
    } catch (err) {
        log.error('Stats error:', err);
        throw err;
    }
});

ipcMain.handle('get:sales-trend', async (event, { period }) => {
    try {
        let sql, params = [];
        
        if (period === 'daily') {
            sql = `SELECT date(sale_date) as date, SUM(total_amount) as total, SUM(profit) as profit
                   FROM sales
                   WHERE sale_date >= datetime('now', '-30 days')
                   GROUP BY date(sale_date)
                   ORDER BY date(sale_date)`;
        } else if (period === 'weekly') {
            sql = `SELECT strftime('%Y-W%W', sale_date) as date, SUM(total_amount) as total, SUM(profit) as profit
                   FROM sales
                   WHERE sale_date >= datetime('now', '-84 days')
                   GROUP BY strftime('%Y-W%W', sale_date)
                   ORDER BY date`;
        } else {
            sql = `SELECT strftime('%Y-%m', sale_date) as date, SUM(total_amount) as total, SUM(profit) as profit
                   FROM sales
                   WHERE sale_date >= datetime('now', '-12 months')
                   GROUP BY strftime('%Y-%m', sale_date)
                   ORDER BY date`;
        }
        
        return db.all(sql, params);
    } catch (err) {
        log.error('Sales trend error:', err);
        throw err;
    }
});

ipcMain.handle('get:inventory-status', async () => {
    try {
        const lowStock = db.get("SELECT COUNT(*) as total FROM products WHERE quantity <= reorder_level");
        const adequateStock = db.get("SELECT COUNT(*) as total FROM products WHERE quantity > reorder_level");
        
        return {
            lowStock: lowStock ? lowStock.total : 0,
            adequateStock: adequateStock ? adequateStock.total : 0
        };
    } catch (err) {
        log.error('Inventory status error:', err);
        throw err;
    }
});
