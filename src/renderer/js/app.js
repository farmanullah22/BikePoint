let currentUser = null;
let currentPage = 'dashboard';
let salesTrendChart = null;
let profitLossChart = null;
let currentSaleItems = [];
let currentPurchaseItems = [];

const pageTitles = {
    dashboard: 'Dashboard',
    products: 'Products',
    sales: 'Sales',
    purchases: 'Purchases',
    customers: 'Customers',
    suppliers: 'Suppliers',
    reports: 'Reports',
    settings: 'Settings'
};

document.addEventListener('DOMContentLoaded', () => {
    console.log('DOM loaded, initializing...');
    initTheme();
    initNavigation();
    initDateTime();
    initLogin();
    initCharts();
    initDashboard();
    initProducts();
    initSales();
    initPurchases();
    initCustomers();
    initSuppliers();
    initReports();
    initSettings();
    console.log('All modules initialized');
});

function initTheme() {
    const savedTheme = localStorage.getItem('theme') || 'light';
    document.documentElement.setAttribute('data-theme', savedTheme);
    document.getElementById('darkModeToggle').checked = savedTheme === 'dark';
    updateThemeIcon(savedTheme);
}

function toggleTheme() {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'light' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('theme', newTheme);
    document.getElementById('darkModeToggle').checked = newTheme === 'dark';
    updateThemeIcon(newTheme);
    if (salesTrendChart) salesTrendChart.destroy();
    if (profitLossChart) profitLossChart.destroy();
    initCharts();
    if (currentUser) loadDashboard();
}

function updateThemeIcon(theme) {
    document.getElementById('themeIcon').textContent = theme === 'dark' ? '☀️' : '🌙';
}

function initNavigation() {
    document.querySelectorAll('.nav-item').forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            const page = item.dataset.page;
            navigateTo(page);
        });
    });

    document.getElementById('themeToggle').addEventListener('click', toggleTheme);
    document.getElementById('darkModeToggle').addEventListener('change', toggleTheme);
}

function navigateTo(page) {
    document.querySelectorAll('.nav-item').forEach(item => {
        item.classList.toggle('active', item.dataset.page === page);
    });
    
    document.querySelectorAll('.page').forEach(p => {
        p.classList.toggle('active', p.id === page + 'Page');
    });
    
    document.getElementById('pageTitle').textContent = pageTitles[page];
    currentPage = page;
    
    switch(page) {
        case 'dashboard': loadDashboard(); break;
        case 'products': loadProducts(); break;
        case 'sales': loadSales(); loadCustomersForSelect(); break;
        case 'purchases': loadPurchases(); loadSuppliersForSelect(); break;
        case 'customers': loadCustomers(); break;
        case 'suppliers': loadSuppliers(); break;
        case 'reports': initReportsPage(); break;
    }
}

function initDateTime() {
    function updateDateTime() {
        const now = new Date();
        document.getElementById('currentDate').textContent = now.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
        document.getElementById('currentTime').textContent = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    }
    updateDateTime();
    setInterval(updateDateTime, 1000);
}

function initLogin() {
    console.log('initLogin called');
    const loginForm = document.getElementById('loginForm');
    const loginBtn = document.querySelector('.login-btn');
    
    if (loginBtn) {
        console.log('Login button found, adding click listener');
        loginBtn.addEventListener('click', async (e) => {
            e.preventDefault();
            console.log('Login button clicked');
            const username = document.getElementById('loginUsername').value.trim();
            const password = document.getElementById('loginPassword').value.trim();
            
            console.log('Login attempt:', username, password);
            
            try {
                const user = await window.api.login(username, password);
                
                console.log('User result:', user);
                
                if (user) {
                    currentUser = user;
                    document.getElementById('loginError').classList.remove('show');
                    document.getElementById('loginPage').style.display = 'none';
                    document.getElementById('appContainer').style.display = 'flex';
                    document.getElementById('userName').textContent = user.username;
                    document.getElementById('userRole').textContent = user.role.charAt(0).toUpperCase() + user.role.slice(1);
                    document.getElementById('userAvatar').textContent = user.username.charAt(0).toUpperCase();
                    loadDashboard();
                    showToast('Welcome back, ' + user.username + '!', 'success');
                } else {
                    document.getElementById('loginError').textContent = 'Invalid username or password';
                    document.getElementById('loginError').classList.add('show');
                }
            } catch (err) {
                console.error('Login error:', err);
                document.getElementById('loginError').textContent = 'Error: ' + err.message;
                document.getElementById('loginError').classList.add('show');
            }
        });
    } else {
        console.error('Login button NOT found');
    }
    
    if (loginForm) {
        loginForm.addEventListener('submit', (e) => {
            e.preventDefault();
            loginBtn.click();
        });
    }
}

function logout() {
    currentUser = null;
    document.getElementById('loginForm').reset();
    document.getElementById('appContainer').style.display = 'none';
    document.getElementById('loginPage').style.display = 'flex';
    showToast('Logged out successfully', 'info');
}

async function initCharts() {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    const gridColor = isDark ? '#334155' : '#e2e8f0';
    const textColor = isDark ? '#f1f5f9' : '#1e293b';
    
    const chartOptions = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: {
                labels: { color: textColor }
            }
        },
        scales: {
            x: {
                grid: { color: gridColor },
                ticks: { color: textColor }
            },
            y: {
                grid: { color: gridColor },
                ticks: { color: textColor }
            }
        }
    };

    const salesCtx = document.getElementById('salesTrendChart');
    if (salesCtx) {
        salesTrendChart = new Chart(salesCtx, {
            type: 'line',
            data: { labels: [], datasets: [{ label: 'Sales', data: [], borderColor: '#2563eb', backgroundColor: 'rgba(37, 99, 235, 0.1)', fill: true, tension: 0.4 }] },
            options: { ...chartOptions, plugins: { ...chartOptions.plugins, title: { display: false } } }
        });
    }

    const profitCtx = document.getElementById('profitLossChart');
    if (profitCtx) {
        profitLossChart = new Chart(profitCtx, {
            type: 'bar',
            data: { labels: ['Sales', 'Profit', 'Expenses'], datasets: [{ label: 'Amount', data: [0, 0, 0], backgroundColor: ['#2563eb', '#10b981', '#ef4444'] }] },
            options: chartOptions
        });
    }

    document.querySelectorAll('.chart-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.chart-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            loadSalesTrend(btn.dataset.period);
        });
    });
}

async function loadDashboard() {
    try {
        const stats = await window.api.getStats();
        
        document.getElementById('statsGrid').innerHTML = `
            <div class="stat-card">
                <div class="stat-header">
                    <div class="stat-icon sales">💰</div>
                </div>
                <div class="stat-label">Total Sales</div>
                <div class="stat-value">${stats.totalSales.toFixed(2)}</div>
                <div class="stat-change positive">Today: ${stats.todaySales.toFixed(2)}</div>
            </div>
            <div class="stat-card">
                <div class="stat-header">
                    <div class="stat-icon profit">📈</div>
                </div>
                <div class="stat-label">Total Profit</div>
                <div class="stat-value">${stats.totalProfit.toFixed(2)}</div>
                <div class="stat-change positive">This Month: ${stats.monthSales.toFixed(2)}</div>
            </div>
            <div class="stat-card">
                <div class="stat-header">
                    <div class="stat-icon loss">📉</div>
                </div>
                <div class="stat-label">Total Expenses</div>
                <div class="stat-value">${stats.totalLoss.toFixed(2)}</div>
                <div class="stat-change negative">Purchases</div>
            </div>
            <div class="stat-card">
                <div class="stat-header">
                    <div class="stat-icon inventory">📦</div>
                </div>
                <div class="stat-label">Inventory Value</div>
                <div class="stat-value">${stats.totalInventoryValue.toFixed(2)}</div>
                <div class="stat-change">${stats.totalInventoryItems} items</div>
            </div>
        `;

        const lowStockList = document.getElementById('lowStockList');
        if (stats.lowStockProducts && stats.lowStockProducts.length > 0) {
            lowStockList.innerHTML = stats.lowStockProducts.map(p => `
                <div class="alert-item">
                    <div>
                        <div class="alert-product">${p.name}</div>
                        <div class="alert-sku">SKU: ${p.sku}</div>
                    </div>
                    <div class="alert-qty">
                        <span class="qty-badge low">${p.quantity} left</span>
                    </div>
                </div>
            `).join('');
        } else {
            lowStockList.innerHTML = '<div class="empty-state"><p class="empty-text">No low stock items</p></div>';
        }

        const profitLossData = [stats.totalSales, stats.totalProfit, stats.totalLoss];
        if (profitLossChart) {
            profitLossChart.data.datasets[0].data = profitLossData;
            profitLossChart.update();
        }

        loadSalesTrend('weekly');
    } catch (err) {
        console.error('Dashboard load error:', err);
    }
}

async function loadSalesTrend(period) {
    try {
        const data = await window.api.getSalesTrend(period);
        
        if (salesTrendChart) {
            salesTrendChart.data.labels = data.map(d => d.date);
            salesTrendChart.data.datasets[0].data = data.map(d => d.total);
            salesTrendChart.update();
        }
    } catch (err) {
        console.error('Sales trend error:', err);
    }
}

function initDashboard() {
    document.getElementById('themeToggle').addEventListener('click', toggleTheme);
}

async function initProducts() {
    document.getElementById('addProductBtn').addEventListener('click', () => {
        document.getElementById('productModalTitle').textContent = 'Add Product';
        document.getElementById('productId').value = '';
        document.getElementById('productSku').value = '';
        document.getElementById('productName').value = '';
        document.getElementById('productCostPrice').value = '';
        document.getElementById('productSalePrice').value = '';
        document.getElementById('productQuantity').value = '0';
        document.getElementById('productReorderLevel').value = '10';
        document.getElementById('productDescription').value = '';
        document.getElementById('newCategoryName').value = '';
        loadCategoriesForSelect();
        loadSuppliersForSelect();
        openModal('productModal');
    });

    const addCategoryBtn = document.getElementById('addCategoryBtn');
    if (addCategoryBtn) {
        addCategoryBtn.addEventListener('click', addCategoryFromProductModal);
    }

    const newCategoryInput = document.getElementById('newCategoryName');
    if (newCategoryInput) {
        newCategoryInput.addEventListener('keydown', (event) => {
            if (event.key === 'Enter') {
                event.preventDefault();
                addCategoryFromProductModal();
            }
        });
    }

    document.getElementById('saveProductBtn').addEventListener('click', saveProduct);
    document.getElementById('productSearch').addEventListener('input', loadProducts);
}

async function loadCategoriesForSelect() {
    try {
        const categories = await window.api.db.all('SELECT * FROM categories ORDER BY name');
        const select = document.getElementById('productCategory');
        select.innerHTML = '<option value="">Select Category</option>' + 
            categories.map(c => `<option value="${c.id}">${c.name}</option>`).join('');
    } catch (err) {
        console.error('Load categories error:', err);
    }
}

async function addCategoryFromProductModal() {
    const nameInput = document.getElementById('newCategoryName');
    if (!nameInput) return;

    const name = nameInput.value.trim();
    if (!name) {
        showToast('Please enter a category name', 'error');
        nameInput.focus();
        return;
    }

    try {
        const existing = await window.api.db.get(
            'SELECT id, name FROM categories WHERE LOWER(name) = LOWER(?)',
            [name]
        );

        let categoryId = null;
        if (existing) {
            categoryId = existing.id;
            showToast('Category already exists. Selected it.', 'info');
        } else {
            categoryId = await window.api.db.insert(
                'INSERT INTO categories (name) VALUES (?)',
                [name]
            );
            showToast('Category added successfully', 'success');
        }

        await loadCategoriesForSelect();
        document.getElementById('productCategory').value = String(categoryId);
        nameInput.value = '';
    } catch (err) {
        console.error('Add category error:', err);
        showToast('Error adding category', 'error');
    }
}

async function loadSuppliersForSelect() {
    try {
        const suppliers = await window.api.db.all('SELECT * FROM suppliers ORDER BY company_name');
        
        const productSelect = document.getElementById('productSupplier');
        productSelect.innerHTML = '<option value="">Select Supplier</option>' + 
            suppliers.map(s => `<option value="${s.id}">${s.company_name}</option>`).join('');
        
        const purchaseSelect = document.getElementById('purchaseSupplier');
        purchaseSelect.innerHTML = '<option value="">Select Supplier</option>' + 
            suppliers.map(s => `<option value="${s.id}">${s.company_name}</option>`).join('');
    } catch (err) {
        console.error('Load suppliers error:', err);
    }
}

async function loadProducts() {
    try {
        const search = document.getElementById('productSearch').value;
        let sql = `SELECT p.*, c.name as category_name, s.company_name as supplier_name 
                   FROM products p 
                   LEFT JOIN categories c ON p.category_id = c.id 
                   LEFT JOIN suppliers s ON p.supplier_id = s.id`;
        let params = [];
        
        if (search) {
            sql += ` WHERE p.name LIKE ? OR p.sku LIKE ?`;
            params = [`%${search}%`, `%${search}%`];
        }
        
        sql += ` ORDER BY p.name`;
        
        const products = await window.api.db.all(sql, params);
        const tbody = document.getElementById('productsTable');
        
        if (products.length === 0) {
            tbody.innerHTML = `<tr><td colspan="8" style="text-align: center; padding: 40px;">
                <div class="empty-state">
                    <div class="empty-icon">📦</div>
                    <div class="empty-title">No Products Found</div>
                    <div class="empty-text">Add your first product to get started</div>
                </div>
            </td></tr>`;
            return;
        }
        
        tbody.innerHTML = products.map(p => `
            <tr>
                <td>${p.sku}</td>
                <td>${p.name}</td>
                <td>${p.category_name || 'N/A'}</td>
                <td>
                    <span class="status-badge ${p.quantity <= p.reorder_level ? 'danger' : 'success'}">${p.quantity}</span>
                </td>
                <td>${p.cost_price.toFixed(2)}</td>
                <td>${p.sale_price.toFixed(2)}</td>
                <td>${p.supplier_name || 'N/A'}</td>
                <td>
                    <div class="action-btns">
                        <button class="action-btn edit" onclick="editProduct(${p.id})">✏️</button>
                        <button class="action-btn delete" onclick="deleteProduct(${p.id})">🗑️</button>
                    </div>
                </td>
            </tr>
        `).join('');
    } catch (err) {
        console.error('Load products error:', err);
    }
}

async function editProduct(id) {
    try {
        const product = await window.api.db.get('SELECT * FROM products WHERE id = ?', [id]);
        if (product) {
            document.getElementById('productModalTitle').textContent = 'Edit Product';
            document.getElementById('productId').value = product.id;
            document.getElementById('productSku').value = product.sku;
            document.getElementById('productName').value = product.name;
            document.getElementById('productCostPrice').value = product.cost_price;
            document.getElementById('productSalePrice').value = product.sale_price;
            document.getElementById('productQuantity').value = product.quantity;
            document.getElementById('productReorderLevel').value = product.reorder_level;
            document.getElementById('productDescription').value = product.description || '';
            document.getElementById('newCategoryName').value = '';
            await loadCategoriesForSelect();
            await loadSuppliersForSelect();
            document.getElementById('productCategory').value = product.category_id || '';
            document.getElementById('productSupplier').value = product.supplier_id || '';
            openModal('productModal');
        }
    } catch (err) {
        console.error('Edit product error:', err);
    }
}

async function saveProduct() {
    const id = document.getElementById('productId').value;
    const sku = document.getElementById('productSku').value;
    const name = document.getElementById('productName').value;
    const category_id = document.getElementById('productCategory').value || null;
    const supplier_id = document.getElementById('productSupplier').value || null;
    const cost_price = parseFloat(document.getElementById('productCostPrice').value);
    const sale_price = parseFloat(document.getElementById('productSalePrice').value);
    const quantity = parseInt(document.getElementById('productQuantity').value) || 0;
    const reorder_level = parseInt(document.getElementById('productReorderLevel').value) || 10;
    const description = document.getElementById('productDescription').value;
    
    if (!sku || !name || !cost_price || !sale_price) {
        showToast('Please fill in all required fields', 'error');
        return;
    }
    
    try {
        if (id) {
            await window.api.db.run(
                `UPDATE products SET sku = ?, name = ?, category_id = ?, supplier_id = ?, 
                 cost_price = ?, sale_price = ?, quantity = ?, reorder_level = ?, 
                 description = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
                [sku, name, category_id, supplier_id, cost_price, sale_price, quantity, reorder_level, description, id]
            );
            showToast('Product updated successfully', 'success');
        } else {
            await window.api.db.run(
                `INSERT INTO products (sku, name, category_id, supplier_id, cost_price, sale_price, quantity, reorder_level, description) 
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [sku, name, category_id, supplier_id, cost_price, sale_price, quantity, reorder_level, description]
            );
            showToast('Product added successfully', 'success');
        }
        closeModal('productModal');
        loadProducts();
    } catch (err) {
        console.error('Save product error:', err);
        showToast('Error saving product', 'error');
    }
}

async function deleteProduct(id) {
    if (confirm('Are you sure you want to delete this product?')) {
        try {
            await window.api.db.run('DELETE FROM products WHERE id = ?', [id]);
            showToast('Product deleted successfully', 'success');
            loadProducts();
        } catch (err) {
            console.error('Delete product error:', err);
            showToast('Error deleting product', 'error');
        }
    }
}

async function initSales() {
    document.getElementById('addSaleBtn').addEventListener('click', openSaleModal);
    document.getElementById('addSaleModalItemBtn').addEventListener('click', addSaleModalItemRow);
    document.getElementById('completeSaleBtn').addEventListener('click', completeSaleModal);
}

async function openSaleModal() {
    currentSaleItems = [];
    document.getElementById('saleModalItemsList').innerHTML = '';
    document.getElementById('saleModalSubtotal').textContent = 'PKR 0.00';
    document.getElementById('saleModalProfit').textContent = 'PKR 0.00';
    document.getElementById('saleModalTotal').textContent = 'PKR 0.00';
    
    try {
        const customers = await window.api.db.all('SELECT * FROM customers ORDER BY name');
        const select = document.getElementById('saleCustomerModal');
        select.innerHTML = '<option value="">Walk-in Customer</option>' + 
            customers.map(c => `<option value="${c.id}">${c.name}</option>`).join('');
        
        openModal('saleModal');
    } catch (err) {
        console.error('Load customers error:', err);
        showToast('Error loading customers', 'error');
    }
}

async function addSaleModalItemRow() {
    const list = document.getElementById('saleModalItemsList');
    const index = currentSaleItems.length;
    currentSaleItems.push({ product_id: null, quantity: 1, product: null });
    
    const row = document.createElement('div');
    row.className = 'sale-item-row';
    row.id = `sale-modal-item-${index}`;
    row.innerHTML = `
        <select class="form-select sale-modal-product-select" data-index="${index}">
            <option value="">Select Product</option>
        </select>
        <input type="number" class="form-input sale-modal-quantity" data-index="${index}" value="1" min="1" placeholder="Qty">
        <input type="text" class="form-input sale-modal-price" data-index="${index}" placeholder="Price" readonly>
        <input type="text" class="form-input sale-modal-subtotal" data-index="${index}" placeholder="Subtotal" readonly>
        <button type="button" class="btn btn-danger btn-sm" onclick="removeSaleModalItem(${index})">×</button>
    `;
    list.appendChild(row);
    
    loadProductsForSaleModalSelect(index);
    
    row.querySelector('.sale-modal-product-select').addEventListener('change', (e) => updateSaleModalItem(index, e.target.value));
    row.querySelector('.sale-modal-quantity').addEventListener('input', (e) => updateSaleModalItemQuantity(index, e.target.value));
}

async function loadProductsForSaleModalSelect(index) {
    try {
        const products = await window.api.db.all('SELECT * FROM products WHERE quantity > 0 ORDER BY name');
        const select = document.querySelector(`#sale-modal-item-${index} .sale-modal-product-select`);
        select.innerHTML = '<option value="">Select Product</option>' + 
            products.map(p => `<option value="${p.id}">${p.name} (PKR ${p.sale_price})</option>`).join('');
    } catch (err) {
        console.error('Load products error:', err);
    }
}

async function updateSaleModalItem(index, productId) {
    if (productId) {
        try {
            const product = await window.api.db.get('SELECT * FROM products WHERE id = ?', [productId]);
            if (product) {
                currentSaleItems[index].product_id = productId;
                currentSaleItems[index].product = product;
                
                const priceInput = document.querySelector(`#sale-modal-item-${index} .sale-modal-price`);
                priceInput.value = 'PKR ' + product.sale_price.toFixed(2);
                
                updateSaleModalItemSubtotal(index);
            }
        } catch (err) {
            console.error('Update item error:', err);
        }
    } else {
        currentSaleItems[index] = { product_id: null, quantity: 1, product: null };
        document.querySelector(`#sale-modal-item-${index} .sale-modal-price`).value = '';
        updateSaleModalTotals();
    }
}

function updateSaleModalItemQuantity(index, quantity) {
    currentSaleItems[index].quantity = parseInt(quantity) || 1;
    updateSaleModalItemSubtotal(index);
}

function updateSaleModalItemSubtotal(index) {
    const item = currentSaleItems[index];
    if (item.product) {
        const subtotal = item.product.sale_price * item.quantity;
        document.querySelector(`#sale-modal-item-${index} .sale-modal-subtotal`).value = 'PKR ' + subtotal.toFixed(2);
    }
    updateSaleModalTotals();
}

function updateSaleModalTotals() {
    let subtotal = 0;
    let profit = 0;
    
    currentSaleItems.forEach(item => {
        if (item.product) {
            subtotal += item.product.sale_price * item.quantity;
            profit += (item.product.sale_price - item.product.cost_price) * item.quantity;
        }
    });
    
    document.getElementById('saleModalSubtotal').textContent = 'PKR ' + subtotal.toFixed(2);
    document.getElementById('saleModalProfit').textContent = 'PKR ' + profit.toFixed(2);
    document.getElementById('saleModalTotal').textContent = 'PKR ' + subtotal.toFixed(2);
}

function removeSaleModalItem(index) {
    const row = document.getElementById(`sale-modal-item-${index}`);
    if (row) row.remove();
    currentSaleItems[index] = { product_id: null, quantity: 0, product: null };
    updateSaleModalTotals();
}

// Legacy functions for compatibility
async function loadCustomersForSelect() {
    try {
        const customers = await window.api.db.all('SELECT * FROM customers ORDER BY name');
        const select = document.getElementById('saleCustomer');
        if (select) {
            select.innerHTML = '<option value="">Walk-in Customer</option>' + 
                customers.map(c => `<option value="${c.id}">${c.name}</option>`).join('');
        }
    } catch (err) {
        console.error('Load customers error:', err);
    }
}

function addSaleItemRow() {
    addSaleModalItemRow();
}

async function loadProductsForSelect(index) {
    loadProductsForSaleModalSelect(index);
}

async function updateSaleItem(index, productId) {
    updateSaleModalItem(index, productId);
}

function updateSaleItemQuantity(index, quantity) {
    updateSaleModalItemQuantity(index, quantity);
}

function updateSaleItemSubtotal(index) {
    updateSaleModalItemSubtotal(index);
}

function updateSaleTotals() {
    updateSaleModalTotals();
}

function removeSaleItem(index) {
    removeSaleModalItem(index);
}

async function completeSaleModal() {
    const validItems = currentSaleItems.filter(item => item.product && item.quantity > 0);
    if (validItems.length === 0) {
        showToast('Please add at least one product', 'error');
        return;
    }
    
    const customer_id = document.getElementById('saleCustomerModal').value || null;
    let totalAmount = 0;
    let totalProfit = 0;
    
    for (const item of validItems) {
        if (item.quantity > item.product.quantity) {
            showToast(`Insufficient stock for ${item.product.name}`, 'error');
            return;
        }
        totalAmount += item.product.sale_price * item.quantity;
        totalProfit += (item.product.sale_price - item.product.cost_price) * item.quantity;
    }
    
    try {
        const saleId = await window.api.db.insert(
            'INSERT INTO sales (customer_id, total_amount, profit, created_by) VALUES (?, ?, ?, ?)',
            [customer_id, totalAmount, totalProfit, currentUser.id]
        );
        
        for (const item of validItems) {
            await window.api.db.run(
                'INSERT INTO sale_items (sale_id, product_id, quantity, unit_price, cost_price, subtotal) VALUES (?, ?, ?, ?, ?, ?)',
                [saleId, item.product_id, item.quantity, item.product.sale_price, item.product.cost_price, item.product.sale_price * item.quantity]
            );
            
            await window.api.db.run(
                'UPDATE products SET quantity = quantity - ? WHERE id = ?',
                [item.quantity, item.product_id]
            );
        }
        
        showToast('Sale completed successfully!', 'success');
        closeModal('saleModal');
        
        loadSales();
        loadProducts();
    } catch (err) {
        console.error('Complete sale error:', err);
        showToast('Error completing sale', 'error');
    }
}

// Legacy function for compatibility
async function completeSale() {
    completeSaleModal();
}

async function loadSales() {
    try {
        const sales = await window.api.db.all(`
            SELECT s.*, c.name as customer_name 
            FROM sales s 
            LEFT JOIN customers c ON s.customer_id = c.id 
            ORDER BY s.sale_date DESC 
            LIMIT 50
        `);
        
        const tbody = document.getElementById('salesTable');
        
        if (sales.length === 0) {
            tbody.innerHTML = `<tr><td colspan="6" style="text-align: center; padding: 40px;">
                <div class="empty-state">
                    <div class="empty-icon">💰</div>
                    <div class="empty-title">No Sales Yet</div>
                    <div class="empty-text">Complete your first sale to see it here</div>
                </div>
            </td></tr>`;
            return;
        }
        
        tbody.innerHTML = sales.map(s => `
            <tr>
                <td>#${s.id}</td>
                <td>${new Date(s.sale_date).toLocaleDateString()}</td>
                <td>${s.customer_name || 'Walk-in'}</td>
                <td class="status-badge info">PKR ${s.total_amount.toFixed(2)}</td>
                <td class="status-badge success">PKR ${s.profit.toFixed(2)}</td>
                <td>
                    <div class="action-btns">
                        <button class="action-btn" onclick="viewSaleDetails(${s.id})">👁️</button>
                    </div>
                </td>
            </tr>
        `).join('');
    } catch (err) {
        console.error('Load sales error:', err);
    }
}

async function viewSaleDetails(saleId) {
    try {
        const sale = await window.api.db.get('SELECT * FROM sales WHERE id = ?', [saleId]);
        const items = await window.api.db.all(`
            SELECT si.*, p.name as product_name 
            FROM sale_items si 
            JOIN products p ON si.product_id = p.id 
            WHERE si.sale_id = ?
        `, [saleId]);
        
        const content = document.getElementById('saleDetailsContent');
        content.innerHTML = `
            <div style="margin-bottom: 20px;">
                <p><strong>Sale ID:</strong> #${sale.id}</p>
                <p><strong>Date:</strong> ${new Date(sale.sale_date).toLocaleString()}</p>
                <p><strong>Total:</strong> ${sale.total_amount.toFixed(2)}</p>
                <p><strong>Profit:</strong> ${sale.profit.toFixed(2)}</p>
            </div>
            <table class="table-container" style="border: none;">
                <thead><tr><th>Product</th><th>Qty</th><th>Price</th><th>Subtotal</th></tr></thead>
                <tbody>
                    ${items.map(i => `
                        <tr>
                            <td>${i.product_name}</td>
                            <td>${i.quantity}</td>
                            <td>${i.unit_price.toFixed(2)}</td>
                            <td>${i.subtotal.toFixed(2)}</td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        `;
        openModal('saleDetailsModal');
    } catch (err) {
        console.error('View sale details error:', err);
    }
}

async function initPurchases() {
    document.getElementById('addPurchaseBtn').addEventListener('click', openPurchaseModal);
    document.getElementById('addPurchaseModalItemBtn').addEventListener('click', addPurchaseModalItemRow);
    document.getElementById('completePurchaseBtn').addEventListener('click', completePurchaseModal);
}

async function openPurchaseModal() {
    currentPurchaseItems = [];
    document.getElementById('purchaseModalItemsList').innerHTML = '';
    document.getElementById('purchaseNotesModal').value = '';
    document.getElementById('purchaseModalTotal').textContent = 'PKR 0.00';
    
    try {
        const suppliers = await window.api.db.all('SELECT * FROM suppliers ORDER BY company_name');
        const select = document.getElementById('purchaseSupplierModal');
        select.innerHTML = '<option value="">Select Supplier</option>' + 
            suppliers.map(s => `<option value="${s.id}">${s.company_name}</option>`).join('');
        
        openModal('purchaseModal');
    } catch (err) {
        console.error('Load suppliers error:', err);
        showToast('Error loading suppliers', 'error');
    }
}

async function addPurchaseModalItemRow() {
    const list = document.getElementById('purchaseModalItemsList');
    const index = currentPurchaseItems.length;
    currentPurchaseItems.push({ product_id: null, quantity: 1, cost: 0 });
    
    const row = document.createElement('div');
    row.className = 'sale-item-row';
    row.id = `purchase-modal-item-${index}`;
    row.innerHTML = `
        <select class="form-select purchase-modal-product-select" data-index="${index}">
            <option value="">Select Product</option>
        </select>
        <input type="number" class="form-input purchase-modal-quantity" data-index="${index}" value="1" min="1" placeholder="Qty">
        <input type="number" step="0.01" class="form-input purchase-modal-cost" data-index="${index}" placeholder="Cost" oninput="updatePurchaseModalItemCost(${index})">
        <input type="text" class="form-input purchase-modal-subtotal" data-index="${index}" placeholder="Subtotal" readonly>
        <button type="button" class="btn btn-danger btn-sm" onclick="removePurchaseModalItem(${index})">×</button>
    `;
    list.appendChild(row);
    
    loadProductsForPurchaseModalSelect(index);
    
    row.querySelector('.purchase-modal-product-select').addEventListener('change', (e) => updatePurchaseModalItem(index, e.target.value));
    row.querySelector('.purchase-modal-quantity').addEventListener('input', (e) => updatePurchaseModalItemQuantity(index, e.target.value));
}

async function loadProductsForPurchaseModalSelect(index) {
    try {
        const products = await window.api.db.all('SELECT * FROM products ORDER BY name');
        const select = document.querySelector(`#purchase-modal-item-${index} .purchase-modal-product-select`);
        select.innerHTML = '<option value="">Select Product</option>' + 
            products.map(p => `<option value="${p.id}">${p.name}</option>`).join('');
    } catch (err) {
        console.error('Load products error:', err);
    }
}

async function updatePurchaseModalItem(index, productId) {
    if (productId) {
        try {
            const product = await window.api.db.get('SELECT * FROM products WHERE id = ?', [productId]);
            if (product) {
                currentPurchaseItems[index].product_id = productId;
                currentPurchaseItems[index].cost = product.cost_price;
                document.querySelector(`#purchase-modal-item-${index} .purchase-modal-cost`).value = product.cost_price.toFixed(2);
                updatePurchaseModalItemSubtotal(index);
            }
        } catch (err) {
            console.error('Update purchase item error:', err);
        }
    } else {
        currentPurchaseItems[index] = { product_id: null, quantity: 1, cost: 0 };
        document.querySelector(`#purchase-modal-item-${index} .purchase-modal-cost`).value = '';
        updatePurchaseModalTotals();
    }
}

function updatePurchaseModalItemQuantity(index, quantity) {
    currentPurchaseItems[index].quantity = parseInt(quantity) || 1;
    updatePurchaseModalItemSubtotal(index);
}

function updatePurchaseModalItemCost(index) {
    const cost = parseFloat(document.querySelector(`#purchase-modal-item-${index} .purchase-modal-cost`).value) || 0;
    currentPurchaseItems[index].cost = cost;
    updatePurchaseModalItemSubtotal(index);
}

function updatePurchaseModalItemSubtotal(index) {
    const item = currentPurchaseItems[index];
    const subtotal = item.cost * item.quantity;
    document.querySelector(`#purchase-modal-item-${index} .purchase-modal-subtotal`).value = 'PKR ' + subtotal.toFixed(2);
    updatePurchaseModalTotals();
}

function updatePurchaseModalTotals() {
    let total = 0;
    
    currentPurchaseItems.forEach(item => {
        if (item.product_id && item.cost > 0) {
            total += item.cost * item.quantity;
        }
    });
    
    document.getElementById('purchaseModalTotal').textContent = 'PKR ' + total.toFixed(2);
}

function removePurchaseModalItem(index) {
    const row = document.getElementById(`purchase-modal-item-${index}`);
    if (row) row.remove();
    currentPurchaseItems[index] = { product_id: null, quantity: 0, cost: 0 };
    updatePurchaseModalTotals();
}

async function completePurchaseModal() {
    const supplier_id = document.getElementById('purchaseSupplierModal').value;
    if (!supplier_id) {
        showToast('Please select a supplier', 'error');
        return;
    }
    
    const validItems = currentPurchaseItems.filter(item => item.product_id && item.cost > 0 && item.quantity > 0);
    if (validItems.length === 0) {
        showToast('Please add at least one product', 'error');
        return;
    }
    
    let totalAmount = 0;
    for (const item of validItems) {
        totalAmount += item.cost * item.quantity;
    }
    
    const notes = document.getElementById('purchaseNotesModal').value;
    
    try {
        const purchaseId = await window.api.db.insert(
            'INSERT INTO purchases (supplier_id, total_amount, notes) VALUES (?, ?, ?)',
            [supplier_id, totalAmount, notes]
        );
        
        for (const item of validItems) {
            await window.api.db.run(
                'INSERT INTO purchase_items (purchase_id, product_id, quantity, unit_cost, subtotal) VALUES (?, ?, ?, ?, ?)',
                [purchaseId, item.product_id, item.quantity, item.cost, item.cost * item.quantity]
            );
            
            await window.api.db.run(
                'UPDATE products SET quantity = quantity + ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
                [item.quantity, item.product_id]
            );
        }
        
        showToast('Purchase completed successfully!', 'success');
        closeModal('purchaseModal');
        loadPurchases();
        loadProducts();
    } catch (err) {
        console.error('Complete purchase error:', err);
        showToast('Error completing purchase', 'error');
    }
}

// Legacy functions for compatibility
function addPurchaseItemRow() {
    addPurchaseModalItemRow();
}

async function loadProductsForPurchaseSelect(index) {
    loadProductsForPurchaseModalSelect(index);
}

async function updatePurchaseItem(index, productId) {
    updatePurchaseModalItem(index, productId);
}

function updatePurchaseItemQuantity(index, quantity) {
    updatePurchaseModalItemQuantity(index, quantity);
}

function updatePurchaseItemCost(index) {
    updatePurchaseModalItemCost(index);
}

function updatePurchaseItemSubtotal(index) {
    updatePurchaseModalItemSubtotal(index);
}

function updatePurchaseTotals() {
    updatePurchaseModalTotals();
}

function removePurchaseItem(index) {
    removePurchaseModalItem(index);
}

async function loadPurchases() {
    try {
        const purchases = await window.api.db.all(`
            SELECT p.*, s.company_name as supplier_name 
            FROM purchases p 
            LEFT JOIN suppliers s ON p.supplier_id = s.id 
            ORDER BY p.purchase_date DESC 
            LIMIT 50
        `);
        
        const tbody = document.getElementById('purchasesTable');
        
        if (purchases.length === 0) {
            tbody.innerHTML = `<tr><td colspan="5" style="text-align: center; padding: 40px;">
                <div class="empty-state">
                    <div class="empty-icon">🛒</div>
                    <div class="empty-title">No Purchases Yet</div>
                    <div class="empty-text">Record your first purchase to see it here</div>
                </div>
            </td></tr>`;
            return;
        }
        
        tbody.innerHTML = purchases.map(p => `
            <tr>
                <td>#${p.id}</td>
                <td>${new Date(p.purchase_date).toLocaleDateString()}</td>
                <td>${p.supplier_name || 'N/A'}</td>
                <td class="status-badge danger">PKR ${p.total_amount.toFixed(2)}</td>
                <td>
                    <div class="action-btns">
                        <button class="action-btn" onclick="viewPurchaseDetails(${p.id})">👁️</button>
                    </div>
                </td>
            </tr>
        `).join('');
    } catch (err) {
        console.error('Load purchases error:', err);
    }
}

async function viewPurchaseDetails(purchaseId) {
    try {
        const purchase = await window.api.db.get('SELECT * FROM purchases WHERE id = ?', [purchaseId]);
        const items = await window.api.db.all(`
            SELECT pi.*, p.name as product_name, p.sku 
            FROM purchase_items pi 
            JOIN products p ON pi.product_id = p.id 
            WHERE pi.purchase_id = ?
        `, [purchaseId]);
        
        const content = document.getElementById('purchaseDetailsContent');
        content.innerHTML = `
            <div style="margin-bottom: 20px;">
                <p><strong>Purchase ID:</strong> #${purchase.id}</p>
                <p><strong>Date:</strong> ${new Date(purchase.purchase_date).toLocaleString()}</p>
                <p><strong>Total:</strong> PKR ${purchase.total_amount.toFixed(2)}</p>
                ${purchase.notes ? `<p><strong>Notes:</strong> ${purchase.notes}</p>` : ''}
            </div>
            <table class="table-container" style="border: none;">
                <thead><tr><th>Product</th><th>SKU</th><th>Qty</th><th>Cost</th><th>Subtotal</th></tr></thead>
                <tbody>
                    ${items.map(i => `
                        <tr>
                            <td>${i.product_name}</td>
                            <td>${i.sku}</td>
                            <td>${i.quantity}</td>
                            <td>PKR ${i.unit_cost.toFixed(2)}</td>
                            <td>PKR ${i.subtotal.toFixed(2)}</td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        `;
        openModal('purchaseDetailsModal');
    } catch (err) {
        console.error('View purchase details error:', err);
    }
}

async function initCustomers() {
    document.getElementById('addCustomerBtn').addEventListener('click', () => {
        document.getElementById('customerModalTitle').textContent = 'Add Customer';
        document.getElementById('customerId').value = '';
        document.getElementById('customerName').value = '';
        document.getElementById('customerEmail').value = '';
        document.getElementById('customerPhone').value = '';
        document.getElementById('customerAddress').value = '';
        document.getElementById('customerNotes').value = '';
        openModal('customerModal');
    });
    
    document.getElementById('saveCustomerBtn').addEventListener('click', saveCustomer);
    document.getElementById('customerSearch').addEventListener('input', loadCustomers);
}

async function loadCustomers() {
    try {
        const search = document.getElementById('customerSearch').value;
        let sql = `SELECT c.*, COUNT(s.id) as purchase_count, COALESCE(SUM(s.total_amount), 0) as total_spent 
                   FROM customers c 
                   LEFT JOIN sales s ON c.id = s.customer_id`;
        let params = [];
        
        if (search) {
            sql += ` WHERE c.name LIKE ? OR c.email LIKE ? OR c.phone LIKE ?`;
            params = [`%${search}%`, `%${search}%`, `%${search}%`];
        }
        
        sql += ` GROUP BY c.id ORDER BY c.name`;
        
        const customers = await window.api.db.all(sql, params);
        const tbody = document.getElementById('customersTable');
        
        if (customers.length === 0) {
            tbody.innerHTML = `<tr><td colspan="6" style="text-align: center; padding: 40px;">
                <div class="empty-state">
                    <div class="empty-icon">👥</div>
                    <div class="empty-title">No Customers Found</div>
                    <div class="empty-text">Add your first customer to get started</div>
                </div>
            </td></tr>`;
            return;
        }
        
        tbody.innerHTML = customers.map(c => `
            <tr>
                <td>${c.name}</td>
                <td>${c.email || 'N/A'}</td>
                <td>${c.phone || 'N/A'}</td>
                <td>${c.address || 'N/A'}</td>
                <td>${c.purchase_count} (${c.total_spent.toFixed(2)})</td>
                <td>
                    <div class="action-btns">
                        <button class="action-btn edit" onclick="editCustomer(${c.id})">✏️</button>
                        <button class="action-btn delete" onclick="deleteCustomer(${c.id})">🗑️</button>
                    </div>
                </td>
            </tr>
        `).join('');
    } catch (err) {
        console.error('Load customers error:', err);
    }
}

async function editCustomer(id) {
    try {
        const customer = await window.api.db.get('SELECT * FROM customers WHERE id = ?', [id]);
        if (customer) {
            document.getElementById('customerModalTitle').textContent = 'Edit Customer';
            document.getElementById('customerId').value = customer.id;
            document.getElementById('customerName').value = customer.name;
            document.getElementById('customerEmail').value = customer.email || '';
            document.getElementById('customerPhone').value = customer.phone || '';
            document.getElementById('customerAddress').value = customer.address || '';
            document.getElementById('customerNotes').value = customer.notes || '';
            openModal('customerModal');
        }
    } catch (err) {
        console.error('Edit customer error:', err);
    }
}

async function saveCustomer() {
    const id = document.getElementById('customerId').value;
    const name = document.getElementById('customerName').value;
    const email = document.getElementById('customerEmail').value;
    const phone = document.getElementById('customerPhone').value;
    const address = document.getElementById('customerAddress').value;
    const notes = document.getElementById('customerNotes').value;
    
    if (!name) {
        showToast('Please enter customer name', 'error');
        return;
    }
    
    try {
        if (id) {
            await window.api.db.run(
                'UPDATE customers SET name = ?, email = ?, phone = ?, address = ?, notes = ? WHERE id = ?',
                [name, email, phone, address, notes, id]
            );
            showToast('Customer updated successfully', 'success');
        } else {
            await window.api.db.run(
                'INSERT INTO customers (name, email, phone, address, notes) VALUES (?, ?, ?, ?, ?)',
                [name, email, phone, address, notes]
            );
            showToast('Customer added successfully', 'success');
        }
        closeModal('customerModal');
        loadCustomers();
    } catch (err) {
        console.error('Save customer error:', err);
        showToast('Error saving customer', 'error');
    }
}

async function deleteCustomer(id) {
    if (confirm('Are you sure you want to delete this customer?')) {
        try {
            await window.api.db.run('DELETE FROM customers WHERE id = ?', [id]);
            showToast('Customer deleted successfully', 'success');
            loadCustomers();
        } catch (err) {
            console.error('Delete customer error:', err);
            showToast('Error deleting customer', 'error');
        }
    }
}

async function initSuppliers() {
    document.getElementById('addSupplierBtn').addEventListener('click', () => {
        document.getElementById('supplierModalTitle').textContent = 'Add Supplier';
        document.getElementById('supplierId').value = '';
        document.getElementById('supplierCompany').value = '';
        document.getElementById('supplierContact').value = '';
        document.getElementById('supplierEmail').value = '';
        document.getElementById('supplierPhone').value = '';
        document.getElementById('supplierAddress').value = '';
        document.getElementById('supplierNotes').value = '';
        openModal('supplierModal');
    });
    
    document.getElementById('saveSupplierBtn').addEventListener('click', saveSupplier);
    document.getElementById('supplierSearch').addEventListener('input', loadSuppliers);
}

async function loadSuppliers() {
    try {
        const search = document.getElementById('supplierSearch').value;
        let sql = `SELECT s.*, COUNT(p.id) as product_count 
                   FROM suppliers s 
                   LEFT JOIN products p ON s.id = p.supplier_id`;
        let params = [];
        
        if (search) {
            sql += ` WHERE s.company_name LIKE ? OR s.contact_person LIKE ?`;
            params = [`%${search}%`, `%${search}%`];
        }
        
        sql += ` GROUP BY s.id ORDER BY s.company_name`;
        
        const suppliers = await window.api.db.all(sql, params);
        const tbody = document.getElementById('suppliersTable');
        
        if (suppliers.length === 0) {
            tbody.innerHTML = `<tr><td colspan="6" style="text-align: center; padding: 40px;">
                <div class="empty-state">
                    <div class="empty-icon">🏭</div>
                    <div class="empty-title">No Suppliers Found</div>
                    <div class="empty-text">Add your first supplier to get started</div>
                </div>
            </td></tr>`;
            return;
        }
        
        tbody.innerHTML = suppliers.map(s => `
            <tr>
                <td>${s.company_name}</td>
                <td>${s.contact_person || 'N/A'}</td>
                <td>${s.email || 'N/A'}</td>
                <td>${s.phone || 'N/A'}</td>
                <td>${s.product_count}</td>
                <td>
                    <div class="action-btns">
                        <button class="action-btn edit" onclick="editSupplier(${s.id})">✏️</button>
                        <button class="action-btn delete" onclick="deleteSupplier(${s.id})">🗑️</button>
                    </div>
                </td>
            </tr>
        `).join('');
    } catch (err) {
        console.error('Load suppliers error:', err);
    }
}

async function editSupplier(id) {
    try {
        const supplier = await window.api.db.get('SELECT * FROM suppliers WHERE id = ?', [id]);
        if (supplier) {
            document.getElementById('supplierModalTitle').textContent = 'Edit Supplier';
            document.getElementById('supplierId').value = supplier.id;
            document.getElementById('supplierCompany').value = supplier.company_name;
            document.getElementById('supplierContact').value = supplier.contact_person || '';
            document.getElementById('supplierEmail').value = supplier.email || '';
            document.getElementById('supplierPhone').value = supplier.phone || '';
            document.getElementById('supplierAddress').value = supplier.address || '';
            document.getElementById('supplierNotes').value = supplier.notes || '';
            openModal('supplierModal');
        }
    } catch (err) {
        console.error('Edit supplier error:', err);
    }
}

async function saveSupplier() {
    const id = document.getElementById('supplierId').value;
    const company_name = document.getElementById('supplierCompany').value;
    const contact_person = document.getElementById('supplierContact').value;
    const email = document.getElementById('supplierEmail').value;
    const phone = document.getElementById('supplierPhone').value;
    const address = document.getElementById('supplierAddress').value;
    const notes = document.getElementById('supplierNotes').value;
    
    if (!company_name) {
        showToast('Please enter company name', 'error');
        return;
    }
    
    try {
        if (id) {
            await window.api.db.run(
                'UPDATE suppliers SET company_name = ?, contact_person = ?, email = ?, phone = ?, address = ?, notes = ? WHERE id = ?',
                [company_name, contact_person, email, phone, address, notes, id]
            );
            showToast('Supplier updated successfully', 'success');
        } else {
            await window.api.db.run(
                'INSERT INTO suppliers (company_name, contact_person, email, phone, address, notes) VALUES (?, ?, ?, ?, ?, ?)',
                [company_name, contact_person, email, phone, address, notes]
            );
            showToast('Supplier added successfully', 'success');
        }
        closeModal('supplierModal');
        loadSuppliers();
    } catch (err) {
        console.error('Save supplier error:', err);
        showToast('Error saving supplier', 'error');
    }
}

async function deleteSupplier(id) {
    if (confirm('Are you sure you want to delete this supplier?')) {
        try {
            await window.api.db.run('DELETE FROM suppliers WHERE id = ?', [id]);
            showToast('Supplier deleted successfully', 'success');
            loadSuppliers();
        } catch (err) {
            console.error('Delete supplier error:', err);
            showToast('Error deleting supplier', 'error');
        }
    }
}

function initReports() {
    document.getElementById('generateReportBtn').addEventListener('click', generateReport);
    document.getElementById('exportPdfBtn').addEventListener('click', exportPDF);
    document.getElementById('exportExcelBtn').addEventListener('click', exportExcel);
}

function initReportsPage() {
    const today = new Date();
    const firstDay = new Date(today.getFullYear(), today.getMonth(), 1);
    
    document.getElementById('reportStartDate').value = firstDay.toISOString().split('T')[0];
    document.getElementById('reportEndDate').value = today.toISOString().split('T')[0];
    
    generateReport();
}

async function generateReport() {
    const type = document.getElementById('reportType').value;
    const startDate = document.getElementById('reportStartDate').value;
    const endDate = document.getElementById('reportEndDate').value;
    
    const titleMap = {
        'sales': 'Sales Report',
        'profit-loss': 'Profit & Loss Report',
        'inventory': 'Inventory Report',
        'customers': 'Customer Report',
        'suppliers': 'Supplier Report',
        'purchases': 'Purchase Report'
    };
    
    document.getElementById('reportTitle').textContent = titleMap[type] || 'Report';
    
    try {
        let data = [];
        let tableHTML = '';
        
        switch (type) {
            case 'sales':
                data = await window.api.db.all(`
                    SELECT s.*, c.name as customer_name 
                    FROM sales s 
                    LEFT JOIN customers c ON s.customer_id = c.id 
                    WHERE s.sale_date BETWEEN ? AND ?
                    ORDER BY s.sale_date DESC
                `, [startDate + ' 00:00:00', endDate + ' 23:59:59']);
                
                tableHTML = `
                    <table>
                        <thead><tr><th>ID</th><th>Date</th><th>Customer</th><th>Total</th><th>Profit</th></tr></thead>
                        <tbody>
                            ${data.map(s => `
                                <tr>
                                    <td>#${s.id}</td>
                                    <td>${new Date(s.sale_date).toLocaleDateString()}</td>
                                    <td>${s.customer_name || 'Walk-in'}</td>
                                    <td>${s.total_amount.toFixed(2)}</td>
                                    <td>${s.profit.toFixed(2)}</td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>`;
                break;
                
            case 'profit-loss':
                const salesData = await window.api.db.get(`SELECT COALESCE(SUM(total_amount), 0) as total, COALESCE(SUM(profit), 0) as profit FROM sales WHERE sale_date BETWEEN ? AND ?`, [startDate + ' 00:00:00', endDate + ' 23:59:59']);
                const purchasesData = await window.api.db.get(`SELECT COALESCE(SUM(total_amount), 0) as total FROM purchases WHERE purchase_date BETWEEN ? AND ?`, [startDate + ' 00:00:00', endDate + ' 23:59:59']);
                
                const netProfit = (salesData?.profit || 0) - (purchasesData?.total || 0);
                
                tableHTML = `
                    <table>
                        <tbody>
                            <tr><td><strong>Total Sales Revenue</strong></td><td>${(salesData?.total || 0).toFixed(2)}</td></tr>
                            <tr><td><strong>Gross Profit</strong></td><td>${(salesData?.profit || 0).toFixed(2)}</td></tr>
                            <tr><td><strong>Total Purchases/Expenses</strong></td><td>${(purchasesData?.total || 0).toFixed(2)}</td></tr>
                            <tr><td><strong style="color: var(--primary); font-size: 18px;">Net ${netProfit >= 0 ? 'Profit' : 'Loss'}</strong></td><td><strong style="color: ${netProfit >= 0 ? 'var(--success)' : 'var(--danger)'}; font-size: 18px;">${Math.abs(netProfit).toFixed(2)}</strong></td></tr>
                        </tbody>
                    </table>`;
                break;
                
            case 'inventory':
                data = await window.api.db.all(`SELECT p.*, c.name as category_name FROM products p LEFT JOIN categories c ON p.category_id = c.id ORDER BY p.name`);
                
                const totalValue = data.reduce((sum, p) => sum + (p.quantity * p.cost_price), 0);
                
                tableHTML = `
                    <table>
                        <thead><tr><th>SKU</th><th>Name</th><th>Category</th><th>Qty</th><th>Cost</th><th>Price</th><th>Value</th><th>Status</th></tr></thead>
                        <tbody>
                            ${data.map(p => `
                                <tr>
                                    <td>${p.sku}</td>
                                    <td>${p.name}</td>
                                    <td>${p.category_name || 'N/A'}</td>
                                    <td>${p.quantity}</td>
                                    <td>${p.cost_price.toFixed(2)}</td>
                                    <td>${p.sale_price.toFixed(2)}</td>
                                    <td>${(p.quantity * p.cost_price).toFixed(2)}</td>
                                    <td><span class="status-badge ${p.quantity <= p.reorder_level ? 'danger' : 'success'}">${p.quantity <= p.reorder_level ? 'Low Stock' : 'OK'}</span></td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                    <div style="padding: 16px; text-align: right; font-weight: 600;">
                        Total Products: ${data.length} | Total Inventory Value: ${totalValue.toFixed(2)}
                    </div>`;
                break;
                
            case 'customers':
                data = await window.api.db.all(`
                    SELECT c.*, COUNT(s.id) as purchase_count, COALESCE(SUM(s.total_amount), 0) as total_spent 
                    FROM customers c 
                    LEFT JOIN sales s ON c.id = s.customer_id 
                    GROUP BY c.id 
                    ORDER BY total_spent DESC
                `);
                
                tableHTML = `
                    <table>
                        <thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Purchases</th><th>Total Spent</th></tr></thead>
                        <tbody>
                            ${data.map(c => `
                                <tr>
                                    <td>${c.name}</td>
                                    <td>${c.email || 'N/A'}</td>
                                    <td>${c.phone || 'N/A'}</td>
                                    <td>${c.purchase_count}</td>
                                    <td>${c.total_spent.toFixed(2)}</td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>`;
                break;
                
            case 'suppliers':
                data = await window.api.db.all(`
                    SELECT s.*, COUNT(p.id) as product_count, COALESCE(SUM(pu.total_amount), 0) as total_purchases 
                    FROM suppliers s 
                    LEFT JOIN products p ON s.id = p.supplier_id 
                    LEFT JOIN purchases pu ON s.id = pu.supplier_id 
                    GROUP BY s.id 
                    ORDER BY total_purchases DESC
                `);
                
                tableHTML = `
                    <table>
                        <thead><tr><th>Company</th><th>Contact</th><th>Phone</th><th>Email</th><th>Products</th><th>Total Purchases</th></tr></thead>
                        <tbody>
                            ${data.map(s => `
                                <tr>
                                    <td>${s.company_name}</td>
                                    <td>${s.contact_person || 'N/A'}</td>
                                    <td>${s.phone || 'N/A'}</td>
                                    <td>${s.email || 'N/A'}</td>
                                    <td>${s.product_count}</td>
                                    <td>${s.total_purchases.toFixed(2)}</td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>`;
                break;
                
            case 'purchases':
                data = await window.api.db.all(`
                    SELECT pu.*, s.company_name as supplier_name 
                    FROM purchases pu 
                    LEFT JOIN suppliers s ON pu.supplier_id = s.id 
                    WHERE pu.purchase_date BETWEEN ? AND ?
                    ORDER BY pu.purchase_date DESC
                `, [startDate + ' 00:00:00', endDate + ' 23:59:59']);
                
                tableHTML = `
                    <table>
                        <thead><tr><th>ID</th><th>Date</th><th>Supplier</th><th>Total</th><th>Notes</th></tr></thead>
                        <tbody>
                            ${data.map(p => `
                                <tr>
                                    <td>#${p.id}</td>
                                    <td>${new Date(p.purchase_date).toLocaleDateString()}</td>
                                    <td>${p.supplier_name || 'N/A'}</td>
                                    <td>${p.total_amount.toFixed(2)}</td>
                                    <td>${p.notes || ''}</td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>`;
                break;
        }
        
        document.getElementById('reportTable').innerHTML = tableHTML || '<div class="empty-state"><p class="empty-text">No data found for the selected criteria</p></div>';
    } catch (err) {
        console.error('Generate report error:', err);
        showToast('Error generating report', 'error');
    }
}

async function exportPDF() {
    const type = document.getElementById('reportType').value;
    const startDate = document.getElementById('reportStartDate').value;
    const endDate = document.getElementById('reportEndDate').value;
    
    try {
        showToast('Generating PDF...', 'info');
        const filePath = await window.api.exportPDF(type, null, { start: startDate, end: endDate });
        
        if (filePath) {
            showToast('PDF exported successfully!', 'success');
        }
    } catch (err) {
        console.error('Export PDF error:', err);
        showToast('Error exporting PDF', 'error');
    }
}

async function exportExcel() {
    const type = document.getElementById('reportType').value;
    const startDate = document.getElementById('reportStartDate').value;
    const endDate = document.getElementById('reportEndDate').value;
    
    try {
        showToast('Generating Excel...', 'info');
        const filePath = await window.api.exportExcel(type, null, { start: startDate, end: endDate });
        
        if (filePath) {
            showToast('Excel exported successfully!', 'success');
        }
    } catch (err) {
        console.error('Export Excel error:', err);
        showToast('Error exporting Excel', 'error');
    }
}

function initSettings() {
    document.getElementById('backupBtn').addEventListener('click', backupDatabase);
    document.getElementById('changePasswordBtn').addEventListener('click', () => openModal('passwordModal'));
    document.getElementById('savePasswordBtn').addEventListener('click', changePassword);
    document.getElementById('logoutBtn').addEventListener('click', logout);
}

async function backupDatabase() {
    try {
        showToast('Creating backup...', 'info');
        const filePath = await window.api.backup();
        if (filePath) {
            showToast('Database backed up successfully!', 'success');
        }
    } catch (err) {
        console.error('Backup error:', err);
        showToast('Error creating backup', 'error');
    }
}

async function changePassword() {
    const currentPassword = document.getElementById('currentPassword').value;
    const newPassword = document.getElementById('newPassword').value;
    const confirmPassword = document.getElementById('confirmPassword').value;
    
    if (!currentPassword || !newPassword || !confirmPassword) {
        showToast('Please fill in all fields', 'error');
        return;
    }
    
    if (newPassword !== confirmPassword) {
        showToast('New passwords do not match', 'error');
        return;
    }
    
    try {
        const user = await window.api.db.get('SELECT * FROM users WHERE id = ?', [currentUser.id]);
        if (user.password !== currentPassword) {
            showToast('Current password is incorrect', 'error');
            return;
        }
        
        await window.api.db.run('UPDATE users SET password = ? WHERE id = ?', [newPassword, currentUser.id]);
        showToast('Password changed successfully', 'success');
        closeModal('passwordModal');
        document.getElementById('currentPassword').value = '';
        document.getElementById('newPassword').value = '';
        document.getElementById('confirmPassword').value = '';
    } catch (err) {
        console.error('Change password error:', err);
        showToast('Error changing password', 'error');
    }
}

function openModal(modalId) {
    document.getElementById(modalId).classList.add('active');
}

function closeModal(modalId) {
    document.getElementById(modalId).classList.remove('active');
}

function showToast(message, type = 'info') {
    const container = document.getElementById('toastContainer');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    
    const icons = {
        success: '✓',
        error: '✕',
        warning: '⚠',
        info: 'ℹ'
    };
    
    toast.innerHTML = `
        <span class="toast-icon">${icons[type]}</span>
        <span class="toast-message">${message}</span>
    `;
    
    container.appendChild(toast);
    
    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateX(100%)';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

document.addEventListener('click', (e) => {
    if (e.target.classList.contains('modal-overlay')) {
        e.target.classList.remove('active');
    }
});

