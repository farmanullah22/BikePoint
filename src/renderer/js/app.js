let currentUser = null;
let currentPage = 'dashboard';
let salesTrendChart = null;
let profitLossChart = null;
let currentSaleItems = [];
let currentPurchaseItems = [];
let allProductsCache = [];
let productsCurrentPage = 1;
const PRODUCTS_PAGE_SIZE = 10;
let posSelectedCategory = '';
let storeSettings = {
    shop_name: 'BikePoint Atelier',
    shop_tagline: 'Precision Bike Accessories & Workshop',
    shop_phone: '+92 300 555 0199',
    shop_address: 'Suite 12, Cycle Boulevard, Lahore',
    currency: 'PKR'
};
let confirmResolver = null;

const pageMeta = {
    dashboard: { title: 'Dashboard', breadcrumb: 'Overview' },
    products: { title: 'Products Inventory', breadcrumb: 'Overview / Products' },
    sales: { title: 'Sales & POS', breadcrumb: 'Commerce / Sales' },
    purchases: { title: 'Procurement & Purchases', breadcrumb: 'Commerce / Purchases' },
    customers: { title: 'Customers', breadcrumb: 'Relations / Customers' },
    suppliers: { title: 'Suppliers', breadcrumb: 'Relations / Suppliers' },
    reports: { title: 'Executive Reports', breadcrumb: 'Intelligence / Reports' },
    settings: { title: 'Workspace Settings', breadcrumb: 'Intelligence / Settings' }
};

const ICONS = {
    sun: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>',
    moon: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>',
    edit: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg>',
    trash: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>',
    eye: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>',
    restock: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>',
    box: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m7.5 4.27 9 5.15"/><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/></svg>',
    dollar: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>',
    trendUp: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/></svg>',
    truck: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/><path d="M15 18H9"/><path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/></svg>'
};

function escapeHtml(value) {
    if (value === null || value === undefined) return '';
    return String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function formatMoney(amount) {
    const num = Number(amount || 0);
    const code = storeSettings.currency || 'PKR';
    return `${code} ${num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function getInitials(name) {
    const clean = String(name || 'U').trim();
    const parts = clean.split(/\s+/);
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return clean.slice(0, 2).toUpperCase();
}

document.addEventListener('DOMContentLoaded', () => {
    initTheme();
    initSidebarState();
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
    initCommandPalette();
    initConfirmDialog();
    initGlobalShortcuts();
});

/* =========================================================
   THEME & SIDEBAR
   ========================================================= */
function initTheme() {
    const savedTheme = localStorage.getItem('theme') || 'light';
    document.documentElement.setAttribute('data-theme', savedTheme);
    const darkToggle = document.getElementById('darkModeToggle');
    if (darkToggle) darkToggle.checked = savedTheme === 'dark';
    updateThemeIcon(savedTheme);
}

function toggleTheme() {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'light' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('theme', newTheme);
    const darkToggle = document.getElementById('darkModeToggle');
    if (darkToggle) darkToggle.checked = newTheme === 'dark';
    updateThemeIcon(newTheme);
    if (salesTrendChart) salesTrendChart.destroy();
    if (profitLossChart) profitLossChart.destroy();
    initCharts();
    if (currentUser) loadDashboard();
}

function updateThemeIcon(theme) {
    const el = document.getElementById('themeIcon');
    if (el) el.innerHTML = theme === 'dark' ? ICONS.sun : ICONS.moon;
}

function initSidebarState() {
    const collapsed = localStorage.getItem('sidebarCollapsed') === 'true';
    document.body.classList.toggle('sidebar-collapsed', collapsed);
    const toggle = document.getElementById('compactSidebarToggle');
    if (toggle) toggle.checked = collapsed;
}

function toggleSidebar(forceState) {
    const next = typeof forceState === 'boolean'
        ? forceState
        : !document.body.classList.contains('sidebar-collapsed');
    document.body.classList.toggle('sidebar-collapsed', next);
    localStorage.setItem('sidebarCollapsed', String(next));
    const toggle = document.getElementById('compactSidebarToggle');
    if (toggle) toggle.checked = next;
}

/* =========================================================
   NAVIGATION & DATE/TIME
   ========================================================= */
function initNavigation() {
    document.querySelectorAll('.nav-item').forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            navigateTo(item.dataset.page);
        });
    });

    document.getElementById('themeToggle').addEventListener('click', toggleTheme);
    document.getElementById('darkModeToggle').addEventListener('change', toggleTheme);
    document.getElementById('sidebarToggle').addEventListener('click', () => toggleSidebar());
    document.getElementById('compactSidebarToggle').addEventListener('change', (e) => toggleSidebar(e.target.checked));
    document.getElementById('sidebarQuickSaleBtn').addEventListener('click', openSaleModal);
    document.getElementById('topUserProfileBtn').addEventListener('click', () => navigateTo('settings'));
    document.getElementById('sidebarLogoutBtn').addEventListener('click', logout);
}

function navigateTo(page) {
    if (!pageMeta[page]) return;
    document.querySelectorAll('.nav-item').forEach(item => {
        item.classList.toggle('active', item.dataset.page === page);
    });

    document.querySelectorAll('.page').forEach(p => {
        p.classList.toggle('active', p.id === page + 'Page');
    });

    document.getElementById('pageTitle').textContent = pageMeta[page].title;
    document.getElementById('pageBreadcrumb').textContent = pageMeta[page].breadcrumb;
    currentPage = page;

    switch (page) {
        case 'dashboard': loadDashboard(); break;
        case 'products': loadProducts(); break;
        case 'sales': loadSales(); break;
        case 'purchases': loadPurchases(); break;
        case 'customers': loadCustomers(); break;
        case 'suppliers': loadSuppliers(); break;
        case 'reports': initReportsPage(); break;
        case 'settings': loadStoreSettingsForm(); break;
    }
}

function initDateTime() {
    function updateDateTime() {
        const now = new Date();
        document.getElementById('currentDate').textContent = now.toLocaleDateString('en-US', {
            weekday: 'short', year: 'numeric', month: 'short', day: 'numeric'
        });
        document.getElementById('currentTime').textContent = now.toLocaleTimeString('en-US', {
            hour: '2-digit', minute: '2-digit', second: '2-digit'
        });
    }
    updateDateTime();
    setInterval(updateDateTime, 1000);
}

/* =========================================================
   AUTHENTICATION & STORE SETTINGS
   ========================================================= */
function initLogin() {
    const loginForm = document.getElementById('loginForm');
    const toggleVis = document.getElementById('togglePasswordVisibility');
    const fillDemo = document.getElementById('fillDemoCredsBtn');

    if (toggleVis) {
        toggleVis.addEventListener('click', () => {
            const input = document.getElementById('loginPassword');
            input.type = input.type === 'password' ? 'text' : 'password';
        });
    }

    if (fillDemo) {
        fillDemo.addEventListener('click', () => {
            document.getElementById('loginUsername').value = 'admin';
            document.getElementById('loginPassword').value = 'admin123';
            document.getElementById('loginUsername').focus();
        });
    }

    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const username = document.getElementById('loginUsername').value.trim();
        const password = document.getElementById('loginPassword').value;

        try {
            const user = await window.api.login(username, password);
            if (user) {
                currentUser = user;
                document.getElementById('loginError').classList.remove('show');
                document.getElementById('loginPage').style.display = 'none';
                document.getElementById('appContainer').style.display = 'flex';

                const roleLabel = user.role.charAt(0).toUpperCase() + user.role.slice(1);
                const initials = getInitials(user.username);
                document.getElementById('userName').textContent = user.username;
                document.getElementById('userRole').textContent = roleLabel;
                document.getElementById('userAvatar').textContent = initials;
                document.getElementById('sidebarUserName').textContent = user.username;
                document.getElementById('sidebarUserRole').textContent = roleLabel;
                document.getElementById('sidebarUserAvatar').textContent = initials;

                await loadStoreSettings();
                await loadDashboard();
                showToast(`Welcome back, ${user.username}`, 'success');
            } else {
                document.getElementById('loginError').textContent = 'Invalid username or password';
                document.getElementById('loginError').classList.add('show');
            }
        } catch (err) {
            console.error('Login error:', err);
            document.getElementById('loginError').textContent = 'Sign in failed: ' + err.message;
            document.getElementById('loginError').classList.add('show');
        }
    });
}

function logout() {
    currentUser = null;
    document.getElementById('loginPage').style.display = 'flex';
    document.getElementById('appContainer').style.display = 'none';
    document.getElementById('loginUsername').value = '';
    document.getElementById('loginPassword').value = '';
    showToast('Signed out cleanly', 'info');
}

async function loadStoreSettings() {
    try {
        const rows = await window.api.db.all('SELECT key, value FROM settings');
        rows.forEach(r => {
            if (r.key && r.value !== null && r.value !== undefined) {
                storeSettings[r.key] = r.value;
            }
        });
        applyStoreBranding();
    } catch (err) {
        console.error('Load store settings error:', err);
    }
}

function applyStoreBranding() {
    const nameEl = document.getElementById('sidebarShopName');
    const subEl = document.getElementById('sidebarShopSubtitle');
    if (nameEl) nameEl.textContent = storeSettings.shop_name || 'BikePoint';
    if (subEl) subEl.textContent = storeSettings.shop_tagline || 'Atelier Suite';
}

function loadStoreSettingsForm() {
    document.getElementById('settingShopName').value = storeSettings.shop_name || '';
    document.getElementById('settingShopTagline').value = storeSettings.shop_tagline || '';
    document.getElementById('settingShopPhone').value = storeSettings.shop_phone || '';
    document.getElementById('settingShopAddress').value = storeSettings.shop_address || '';
    document.getElementById('settingCurrency').value = storeSettings.currency || 'PKR';
}

/* =========================================================
   CHARTS & DASHBOARD
   ========================================================= */
async function initCharts() {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    const gridColor = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.06)';
    const textColor = isDark ? '#94a3b8' : '#64748b';

    const commonOptions = {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
            legend: {
                labels: {
                    color: textColor,
                    usePointStyle: true,
                    boxWidth: 8,
                    padding: 16,
                    font: { size: 12, weight: '600' }
                }
            },
            tooltip: {
                backgroundColor: isDark ? '#0f172a' : '#0b1120',
                titleColor: '#f8fafc',
                bodyColor: '#e2e8f0',
                padding: 12,
                cornerRadius: 10,
                displayColors: true,
                callbacks: {
                    label: (ctx) => `${ctx.dataset.label}: ${formatMoney(ctx.parsed.y)}`
                }
            }
        },
        scales: {
            x: {
                grid: { display: false },
                ticks: { color: textColor, font: { size: 11 } }
            },
            y: {
                beginAtZero: true,
                grid: { color: gridColor },
                border: { display: false },
                ticks: {
                    color: textColor,
                    font: { size: 11 },
                    callback: (val) => `${storeSettings.currency} ${Number(val).toLocaleString()}`
                }
            }
        }
    };

    const salesCtx = document.getElementById('salesTrendChart');
    if (salesCtx) {
        const ctx2d = salesCtx.getContext('2d');
        const salesGrad = ctx2d.createLinearGradient(0, 0, 0, 260);
        salesGrad.addColorStop(0, 'rgba(79, 70, 229, 0.28)');
        salesGrad.addColorStop(1, 'rgba(79, 70, 229, 0.0)');

        const profitGrad = ctx2d.createLinearGradient(0, 0, 0, 260);
        profitGrad.addColorStop(0, 'rgba(16, 185, 129, 0.22)');
        profitGrad.addColorStop(1, 'rgba(16, 185, 129, 0.0)');

        salesTrendChart = new Chart(salesCtx, {
            type: 'line',
            data: {
                labels: [],
                datasets: [
                    {
                        label: 'Revenue',
                        data: [],
                        borderColor: '#4f46e5',
                        backgroundColor: salesGrad,
                        borderWidth: 2.5,
                        pointRadius: 3.5,
                        pointHoverRadius: 6,
                        fill: true,
                        tension: 0.35
                    },
                    {
                        label: 'Gross Profit',
                        data: [],
                        borderColor: '#10b981',
                        backgroundColor: profitGrad,
                        borderWidth: 2,
                        pointRadius: 3,
                        pointHoverRadius: 5,
                        fill: true,
                        tension: 0.35
                    }
                ]
            },
            options: commonOptions
        });
    }

    const profitCtx = document.getElementById('profitLossChart');
    if (profitCtx) {
        profitLossChart = new Chart(profitCtx, {
            type: 'bar',
            data: {
                labels: ['Total Sales', 'Gross Profit', 'Procurement'],
                datasets: [{
                    label: 'Amount',
                    data: [0, 0, 0],
                    backgroundColor: ['#4f46e5', '#10b981', '#e11d48'],
                    borderRadius: 10,
                    barThickness: 38
                }]
            },
            options: {
                ...commonOptions,
                plugins: { ...commonOptions.plugins, legend: { display: false } }
            }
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

function initDashboard() {
    const loadDemoBtn = document.getElementById('loadDemoDataBtn');
    if (loadDemoBtn) loadDemoBtn.addEventListener('click', handleSeedDemoData);

    const bannerAddBtn = document.getElementById('bannerAddProductBtn');
    if (bannerAddBtn) {
        bannerAddBtn.addEventListener('click', () => {
            navigateTo('products');
            document.getElementById('addProductBtn').click();
        });
    }

    const viewLowBtn = document.getElementById('viewAllLowStockBtn');
    if (viewLowBtn) {
        viewLowBtn.addEventListener('click', () => {
            document.getElementById('productStockFilter').value = 'low';
            navigateTo('products');
        });
    }
}

async function handleSeedDemoData() {
    try {
        const res = await window.api.seedDemoData();
        if (res && res.seeded) {
            showToast('Sample bike shop data loaded!', 'success');
            await loadDashboard();
        } else {
            showToast(res?.message || 'Database already has products', 'info');
        }
    } catch (err) {
        console.error('Seed demo error:', err);
        showToast('Could not seed demo data', 'error');
    }
}

async function loadDashboard() {
    try {
        const stats = await window.api.getStats();
        const totalProducts = stats.totalProducts || 0;
        const marginPct = stats.totalSales > 0
            ? ((stats.totalProfit / stats.totalSales) * 100).toFixed(1)
            : '0.0';

        // Toggle empty-workspace demo banner
        const demoBanner = document.getElementById('demoBanner');
        if (demoBanner) {
            demoBanner.style.display = totalProducts === 0 ? 'flex' : 'none';
        }

        // Update sidebar low-stock badge
        const badge = document.getElementById('lowStockNavBadge');
        if (badge) {
            if (stats.lowStockCount > 0) {
                badge.textContent = stats.lowStockCount;
                badge.style.display = 'inline-block';
            } else {
                badge.style.display = 'none';
            }
        }

        document.getElementById('statsGrid').innerHTML = `
            <div class="stat-card sales" onclick="navigateTo('sales')">
                <div class="stat-header">
                    <div class="stat-icon">${ICONS.dollar}</div>
                    <span class="stat-pill positive">Today: ${formatMoney(stats.todaySales)}</span>
                </div>
                <div class="stat-label">Total Revenue</div>
                <div class="stat-value">${formatMoney(stats.totalSales)}</div>
                <div class="stat-footer">Last 30 days: ${formatMoney(stats.monthSales)}</div>
            </div>
            <div class="stat-card profit" onclick="navigateTo('reports')">
                <div class="stat-header">
                    <div class="stat-icon">${ICONS.trendUp}</div>
                    <span class="stat-pill positive">${marginPct}% margin</span>
                </div>
                <div class="stat-label">Gross Profit</div>
                <div class="stat-value">${formatMoney(stats.totalProfit)}</div>
                <div class="stat-footer">${stats.totalSalesCount || 0} completed transactions</div>
            </div>
            <div class="stat-card loss" onclick="navigateTo('purchases')">
                <div class="stat-header">
                    <div class="stat-icon">${ICONS.truck}</div>
                    <span class="stat-pill">Procurement</span>
                </div>
                <div class="stat-label">Total Purchases</div>
                <div class="stat-value">${formatMoney(stats.totalLoss)}</div>
                <div class="stat-footer">7-day sales: ${formatMoney(stats.weekSales)}</div>
            </div>
            <div class="stat-card inventory" onclick="navigateTo('products')">
                <div class="stat-header">
                    <div class="stat-icon">${ICONS.box}</div>
                    <span class="stat-pill ${stats.lowStockCount > 0 ? 'warn' : 'positive'}">
                        ${stats.lowStockCount > 0 ? `${stats.lowStockCount} low stock` : 'Stock healthy'}
                    </span>
                </div>
                <div class="stat-label">Inventory Valuation</div>
                <div class="stat-value">${formatMoney(stats.totalInventoryValue)}</div>
                <div class="stat-footer">${totalProducts} SKUs &middot; ${stats.totalInventoryItems} units</div>
            </div>
        `;

        // Low stock alerts
        const lowStockList = document.getElementById('lowStockList');
        if (stats.lowStockProducts && stats.lowStockProducts.length > 0) {
            lowStockList.innerHTML = stats.lowStockProducts.map(p => `
                <div class="alert-item">
                    <div>
                        <div class="alert-product">${escapeHtml(p.name)}</div>
                        <div class="alert-sku">SKU: ${escapeHtml(p.sku)} &middot; Min ${p.reorder_level}</div>
                    </div>
                    <div class="alert-right">
                        <span class="qty-badge low">${p.quantity} left</span>
                        <button class="action-btn restock" title="Quick Restock" onclick="quickRestockProduct(${p.id})">${ICONS.restock}</button>
                    </div>
                </div>
            `).join('');
        } else {
            lowStockList.innerHTML = `<div class="empty-state" style="padding: 28px 12px;">
                <p class="empty-title">All stock levels healthy</p>
                <p class="empty-text">No SKUs below reorder threshold</p>
            </div>`;
        }

        // Recent Sales feed
        const recentSalesList = document.getElementById('recentSalesList');
        if (stats.recentSales && stats.recentSales.length > 0) {
            recentSalesList.innerHTML = stats.recentSales.map(s => `
                <div class="feed-item clickable" onclick="viewSaleDetails(${s.id})">
                    <div>
                        <div class="feed-title">Invoice #${s.id} &middot; ${escapeHtml(s.customer_name || 'Walk-in')}</div>
                        <div class="feed-sub">${new Date(s.sale_date).toLocaleString()}</div>
                    </div>
                    <div class="feed-amount">
                        <strong>${formatMoney(s.total_amount)}</strong>
                        <span>+${formatMoney(s.profit)}</span>
                    </div>
                </div>
            `).join('');
        } else {
            recentSalesList.innerHTML = `<div class="empty-state" style="padding: 28px 12px;">
                <p class="empty-title">No transactions yet</p>
                <p class="empty-text">Use New POS Sale (F2) to bill a customer</p>
            </div>`;
        }

        // Top Moving Products feed
        const topProductsList = document.getElementById('topProductsList');
        if (stats.topProducts && stats.topProducts.length > 0) {
            topProductsList.innerHTML = stats.topProducts.map((tp, idx) => `
                <div class="feed-item">
                    <div>
                        <div class="feed-title">${idx + 1}. ${escapeHtml(tp.name)}</div>
                        <div class="feed-sub">SKU: ${escapeHtml(tp.sku)}</div>
                    </div>
                    <div class="feed-amount">
                        <strong>${tp.units_sold} sold</strong>
                        <span>${formatMoney(tp.revenue)}</span>
                    </div>
                </div>
            `).join('');
        } else {
            topProductsList.innerHTML = `<div class="empty-state" style="padding: 28px 12px;">
                <p class="empty-title">No velocity data yet</p>
                <p class="empty-text">Top sellers appear once sales are recorded</p>
            </div>`;
        }

        if (profitLossChart) {
            profitLossChart.data.datasets[0].data = [stats.totalSales, stats.totalProfit, stats.totalLoss];
            profitLossChart.update();
        }

        const activePeriodBtn = document.querySelector('.chart-btn.active');
        await loadSalesTrend(activePeriodBtn ? activePeriodBtn.dataset.period : 'weekly');
    } catch (err) {
        console.error('Dashboard load error:', err);
    }
}

async function loadSalesTrend(period) {
    try {
        const data = await window.api.getSalesTrend(period);
        if (salesTrendChart) {
            salesTrendChart.data.labels = data.map(d => d.date);
            salesTrendChart.data.datasets[0].data = data.map(d => d.total || 0);
            salesTrendChart.data.datasets[1].data = data.map(d => d.profit || 0);
            salesTrendChart.update();
        }
    } catch (err) {
        console.error('Sales trend error:', err);
    }
}

/* =========================================================
   PRODUCTS INVENTORY & PAGINATION
   ========================================================= */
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

    document.getElementById('addCategoryBtn').addEventListener('click', addCategoryFromProductModal);
    document.getElementById('newCategoryName').addEventListener('keydown', (event) => {
        if (event.key === 'Enter') {
            event.preventDefault();
            addCategoryFromProductModal();
        }
    });

    document.getElementById('saveProductBtn').addEventListener('click', saveProduct);
    document.getElementById('productSearch').addEventListener('input', () => { productsCurrentPage = 1; loadProducts(); });
    document.getElementById('productCategoryFilter').addEventListener('change', () => { productsCurrentPage = 1; loadProducts(); });
    document.getElementById('productStockFilter').addEventListener('change', () => { productsCurrentPage = 1; loadProducts(); });

    loadCategoriesForSelect();
}

async function loadCategoriesForSelect() {
    try {
        const categories = await window.api.db.all('SELECT * FROM categories ORDER BY name');
        const select = document.getElementById('productCategory');
        if (select) {
            select.innerHTML = '<option value="">Select Category</option>' +
                categories.map(c => `<option value="${c.id}">${escapeHtml(c.name)}</option>`).join('');
        }
        const filterSelect = document.getElementById('productCategoryFilter');
        if (filterSelect) {
            const prev = filterSelect.value;
            filterSelect.innerHTML = '<option value="">All Categories</option>' +
                categories.map(c => `<option value="${c.id}">${escapeHtml(c.name)}</option>`).join('');
            filterSelect.value = prev;
        }
    } catch (err) {
        console.error('Load categories error:', err);
    }
}

async function addCategoryFromProductModal() {
    const nameInput = document.getElementById('newCategoryName');
    const name = nameInput.value.trim();
    if (!name) {
        showToast('Please enter a category name', 'error');
        nameInput.focus();
        return;
    }

    try {
        const existing = await window.api.db.get('SELECT id FROM categories WHERE LOWER(name) = LOWER(?)', [name]);
        let categoryId = null;
        if (existing) {
            categoryId = existing.id;
            showToast('Category already exists — selected it', 'info');
        } else {
            categoryId = await window.api.db.insert('INSERT INTO categories (name) VALUES (?)', [name]);
            showToast('Category added', 'success');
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
        const optionsHtml = '<option value="">Select Supplier</option>' +
            suppliers.map(s => `<option value="${s.id}">${escapeHtml(s.company_name)}</option>`).join('');

        const productSelect = document.getElementById('productSupplier');
        if (productSelect) productSelect.innerHTML = optionsHtml;

        const purchaseSelect = document.getElementById('purchaseSupplierModal');
        if (purchaseSelect) purchaseSelect.innerHTML = optionsHtml;
    } catch (err) {
        console.error('Load suppliers error:', err);
    }
}

async function loadProducts() {
    try {
        await loadCategoriesForSelect();
        const search = document.getElementById('productSearch').value.trim().toLowerCase();
        const catFilter = document.getElementById('productCategoryFilter').value;
        const stockFilter = document.getElementById('productStockFilter').value;

        const allProducts = await window.api.db.all(`
            SELECT p.*, c.name as category_name, s.company_name as supplier_name
            FROM products p
            LEFT JOIN categories c ON p.category_id = c.id
            LEFT JOIN suppliers s ON p.supplier_id = s.id
            ORDER BY p.name
        `);
        allProductsCache = allProducts;

        // Summary strip across all inventory
        const totalUnits = allProducts.reduce((sum, p) => sum + p.quantity, 0);
        const lowCount = allProducts.filter(p => p.quantity <= p.reorder_level).length;
        const retailVal = allProducts.reduce((sum, p) => sum + (p.quantity * p.sale_price), 0);
        document.getElementById('productsSummaryStrip').innerHTML = `
            <div class="mini-stat-card"><span class="mini-stat-label">Total SKUs</span><span class="mini-stat-value">${allProducts.length}</span></div>
            <div class="mini-stat-card"><span class="mini-stat-label">Units On Hand</span><span class="mini-stat-value">${totalUnits.toLocaleString()}</span></div>
            <div class="mini-stat-card"><span class="mini-stat-label">Low / Out of Stock</span><span class="mini-stat-value" style="color: ${lowCount > 0 ? 'var(--warning)' : 'var(--success)'}">${lowCount}</span></div>
            <div class="mini-stat-card"><span class="mini-stat-label">Retail Value</span><span class="mini-stat-value">${formatMoney(retailVal)}</span></div>
        `;

        // Apply filters
        const filtered = allProducts.filter(p => {
            const matchesSearch = !search ||
                p.name.toLowerCase().includes(search) ||
                p.sku.toLowerCase().includes(search) ||
                (p.supplier_name || '').toLowerCase().includes(search);
            const matchesCat = !catFilter || String(p.category_id) === String(catFilter);
            let matchesStock = true;
            if (stockFilter === 'low') matchesStock = p.quantity > 0 && p.quantity <= p.reorder_level;
            else if (stockFilter === 'out') matchesStock = p.quantity <= 0;
            else if (stockFilter === 'ok') matchesStock = p.quantity > p.reorder_level;
            return matchesSearch && matchesCat && matchesStock;
        });

        const totalPages = Math.max(1, Math.ceil(filtered.length / PRODUCTS_PAGE_SIZE));
        if (productsCurrentPage > totalPages) productsCurrentPage = totalPages;
        const start = (productsCurrentPage - 1) * PRODUCTS_PAGE_SIZE;
        const pageItems = filtered.slice(start, start + PRODUCTS_PAGE_SIZE);

        const tbody = document.getElementById('productsTable');
        if (pageItems.length === 0) {
            tbody.innerHTML = `<tr><td colspan="9">
                <div class="empty-state">
                    <div class="empty-icon-box">${ICONS.box}</div>
                    <div class="empty-title">No Products Match</div>
                    <div class="empty-text">Adjust your filters or add a new SKU to inventory</div>
                </div>
            </td></tr>`;
            document.getElementById('productsPagination').innerHTML = '';
            return;
        }

        tbody.innerHTML = pageItems.map(p => {
            const margin = p.sale_price > 0 ? (((p.sale_price - p.cost_price) / p.sale_price) * 100).toFixed(0) : '0';
            const stockBadgeClass = p.quantity <= 0 ? 'danger' : (p.quantity <= p.reorder_level ? 'warning' : 'success');
            const stockText = p.quantity <= 0 ? 'Out of stock' : `${p.quantity} in stock`;
            return `
                <tr>
                    <td><span class="sku-code">${escapeHtml(p.sku)}</span></td>
                    <td>
                        <div class="cell-primary">${escapeHtml(p.name)}</div>
                        ${p.description ? `<div class="cell-sub">${escapeHtml(p.description.slice(0, 48))}${p.description.length > 48 ? '...' : ''}</div>` : ''}
                    </td>
                    <td><span class="status-badge neutral">${escapeHtml(p.category_name || 'Uncategorized')}</span></td>
                    <td><span class="status-badge ${stockBadgeClass}">${stockText}</span></td>
                    <td class="tabular">${formatMoney(p.cost_price)}</td>
                    <td class="tabular"><strong>${formatMoney(p.sale_price)}</strong></td>
                    <td><span class="status-badge info">${margin}%</span></td>
                    <td>${escapeHtml(p.supplier_name || '—')}</td>
                    <td>
                        <div class="action-btns">
                            <button class="action-btn restock" title="Restock" onclick="quickRestockProduct(${p.id})">${ICONS.restock}</button>
                            <button class="action-btn" title="Edit" onclick="editProduct(${p.id})">${ICONS.edit}</button>
                            <button class="action-btn delete" title="Delete" onclick="deleteProduct(${p.id})">${ICONS.trash}</button>
                        </div>
                    </td>
                </tr>
            `;
        }).join('');

        renderPagination('productsPagination', filtered.length, productsCurrentPage, totalPages, (nextPage) => {
            productsCurrentPage = nextPage;
            loadProducts();
        });
    } catch (err) {
        console.error('Load products error:', err);
    }
}

function renderPagination(containerId, totalCount, currentPageNum, totalPages, onPageChange) {
    const container = document.getElementById(containerId);
    if (!container) return;
    if (totalCount === 0) {
        container.innerHTML = '';
        return;
    }
    const from = (currentPageNum - 1) * PRODUCTS_PAGE_SIZE + 1;
    const to = Math.min(totalCount, currentPageNum * PRODUCTS_PAGE_SIZE);
    let buttonsHtml = `<button class="pagination-btn" ${currentPageNum <= 1 ? 'disabled' : ''} data-page="${currentPageNum - 1}">&lsaquo;</button>`;
    for (let i = 1; i <= totalPages; i++) {
        buttonsHtml += `<button class="pagination-btn ${i === currentPageNum ? 'active' : ''}" data-page="${i}">${i}</button>`;
    }
    buttonsHtml += `<button class="pagination-btn" ${currentPageNum >= totalPages ? 'disabled' : ''} data-page="${currentPageNum + 1}">&rsaquo;</button>`;

    container.innerHTML = `
        <div class="pagination-info">Showing <strong>${from}-${to}</strong> of <strong>${totalCount}</strong> SKUs</div>
        <div class="pagination-btns">${buttonsHtml}</div>
    `;
    container.querySelectorAll('.pagination-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const p = Number(btn.dataset.page);
            if (!btn.disabled && p >= 1 && p <= totalPages) onPageChange(p);
        });
    });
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
    const sku = document.getElementById('productSku').value.trim();
    const name = document.getElementById('productName').value.trim();
    const category_id = document.getElementById('productCategory').value || null;
    const supplier_id = document.getElementById('productSupplier').value || null;
    const cost_price = parseFloat(document.getElementById('productCostPrice').value);
    const sale_price = parseFloat(document.getElementById('productSalePrice').value);
    const quantity = parseInt(document.getElementById('productQuantity').value, 10) || 0;
    const reorder_level = parseInt(document.getElementById('productReorderLevel').value, 10) || 10;
    const description = document.getElementById('productDescription').value.trim();

    if (!sku || !name || Number.isNaN(cost_price) || Number.isNaN(sale_price) || cost_price < 0 || sale_price <= 0) {
        showToast('Enter valid SKU, name, cost price (>= 0), and sale price (> 0)', 'error');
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
            showToast('Product updated', 'success');
        } else {
            await window.api.db.run(
                `INSERT INTO products (sku, name, category_id, supplier_id, cost_price, sale_price, quantity, reorder_level, description)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [sku, name, category_id, supplier_id, cost_price, sale_price, quantity, reorder_level, description]
            );
            showToast('Product added to catalog', 'success');
        }
        closeModal('productModal');
        await loadProducts();
        if (currentPage === 'dashboard') await loadDashboard();
    } catch (err) {
        console.error('Save product error:', err);
        showToast('Error saving product (check duplicate SKU)', 'error');
    }
}

async function deleteProduct(id) {
    const confirmed = await askConfirm('Delete Product', 'Are you sure you want to remove this product from inventory?', 'Delete Product');
    if (!confirmed) return;
    try {
        await window.api.db.run('DELETE FROM products WHERE id = ?', [id]);
        showToast('Product deleted', 'success');
        await loadProducts();
    } catch (err) {
        console.error('Delete product error:', err);
        showToast('Error deleting product', 'error');
    }
}

/* =========================================================
   SALES & POS TERMINAL
   ========================================================= */
let posCatalogProducts = [];

async function initSales() {
    document.getElementById('addSaleBtn').addEventListener('click', openSaleModal);
    document.getElementById('addSaleModalItemBtn').addEventListener('click', addSaleModalItemRow);
    document.getElementById('completeSaleBtn').addEventListener('click', completeSaleModal);
    document.getElementById('salesSearch').addEventListener('input', loadSales);
    document.getElementById('posProductSearch').addEventListener('input', renderPosCatalog);
    document.getElementById('printReceiptBtn').addEventListener('click', () => window.print());
}

async function openSaleModal() {
    currentSaleItems = [];
    posSelectedCategory = '';
    document.getElementById('posProductSearch').value = '';
    document.getElementById('saleModalItemsList').innerHTML = '';
    updateSaleModalTotals();

    try {
        const [customers, products, categories] = await Promise.all([
            window.api.db.all('SELECT * FROM customers ORDER BY name'),
            window.api.db.all(`
                SELECT p.*, c.name as category_name
                FROM products p
                LEFT JOIN categories c ON p.category_id = c.id
                WHERE p.quantity > 0
                ORDER BY p.name
            `),
            window.api.db.all('SELECT * FROM categories ORDER BY name')
        ]);

        posCatalogProducts = products;
        const select = document.getElementById('saleCustomerModal');
        select.innerHTML = '<option value="">Walk-in Customer</option>' +
            customers.map(c => `<option value="${c.id}">${escapeHtml(c.name)}</option>`).join('');

        const pillsEl = document.getElementById('posCategoryPills');
        pillsEl.innerHTML = `<button type="button" class="pos-cat-pill active" data-cat="">All</button>` +
            categories.map(c => `<button type="button" class="pos-cat-pill" data-cat="${c.id}">${escapeHtml(c.name)}</button>`).join('');

        pillsEl.querySelectorAll('.pos-cat-pill').forEach(btn => {
            btn.addEventListener('click', () => {
                pillsEl.querySelectorAll('.pos-cat-pill').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                posSelectedCategory = btn.dataset.cat;
                renderPosCatalog();
            });
        });

        renderPosCatalog();
        openModal('saleModal');
    } catch (err) {
        console.error('Open POS modal error:', err);
        showToast('Error loading POS catalog', 'error');
    }
}

function renderPosCatalog() {
    const query = document.getElementById('posProductSearch').value.trim().toLowerCase();
    const grid = document.getElementById('posProductGrid');

    const matches = posCatalogProducts.filter(p => {
        const matchText = !query || p.name.toLowerCase().includes(query) || p.sku.toLowerCase().includes(query);
        const matchCat = !posSelectedCategory || String(p.category_id) === String(posSelectedCategory);
        return matchText && matchCat;
    });

    if (matches.length === 0) {
        grid.innerHTML = `<div class="empty-state" style="grid-column: 1 / -1; padding: 32px 12px;">
            <p class="empty-title">No in-stock products found</p>
            <p class="empty-text">Restock items via Purchases or adjust your search</p>
        </div>`;
        return;
    }

    grid.innerHTML = matches.map(p => `
        <div class="pos-product-card" onclick="addProductToPosCart(${p.id})">
            <div>
                <div class="pos-product-sku">${escapeHtml(p.sku)}</div>
                <div class="pos-product-name">${escapeHtml(p.name)}</div>
            </div>
            <div class="pos-product-meta">
                <span class="pos-product-price">${formatMoney(p.sale_price)}</span>
                <span class="status-badge ${p.quantity <= p.reorder_level ? 'warning' : 'success'}">${p.quantity} left</span>
            </div>
        </div>
    `).join('');
}

function addProductToPosCart(productId) {
    const product = posCatalogProducts.find(p => String(p.id) === String(productId));
    if (!product) return;

    const existingIdx = currentSaleItems.findIndex(item => item.product && String(item.product_id) === String(productId));
    if (existingIdx !== -1) {
        const item = currentSaleItems[existingIdx];
        if (item.quantity + 1 > product.quantity) {
            showToast(`Only ${product.quantity} units available for ${product.name}`, 'warning');
            return;
        }
        item.quantity += 1;
        const qtyEl = document.querySelector(`#sale-modal-item-${existingIdx} .sale-modal-quantity`);
        if (qtyEl) qtyEl.value = item.quantity;
        updateSaleModalItemSubtotal(existingIdx);
        return;
    }

    const index = currentSaleItems.length;
    currentSaleItems.push({ product_id: product.id, quantity: 1, product });
    appendSaleRow(index, product);
    updateSaleModalItemSubtotal(index);
}

function appendSaleRow(index, selectedProduct = null) {
    const list = document.getElementById('saleModalItemsList');
    const row = document.createElement('div');
    row.className = 'sale-item-row';
    row.id = `sale-modal-item-${index}`;

    const optionsHtml = '<option value="">Select Product</option>' +
        posCatalogProducts.map(p =>
            `<option value="${p.id}" ${selectedProduct && p.id === selectedProduct.id ? 'selected' : ''}>${escapeHtml(p.name)} (${formatMoney(p.sale_price)})</option>`
        ).join('');

    row.innerHTML = `
        <select class="form-select sale-modal-product-select" data-index="${index}">${optionsHtml}</select>
        <input type="number" class="form-input sale-modal-quantity tabular" data-index="${index}" value="1" min="1" ${selectedProduct ? `max="${selectedProduct.quantity}"` : ''}>
        <input type="text" class="form-input sale-modal-price tabular" readonly value="${selectedProduct ? formatMoney(selectedProduct.sale_price) : ''}">
        <input type="text" class="form-input sale-modal-subtotal tabular" readonly value="${selectedProduct ? formatMoney(selectedProduct.sale_price) : ''}">
        <button type="button" class="action-btn delete" onclick="removeSaleModalItem(${index})" title="Remove">&times;</button>
    `;
    list.appendChild(row);

    row.querySelector('.sale-modal-product-select').addEventListener('change', (e) => updateSaleModalItem(index, e.target.value));
    row.querySelector('.sale-modal-quantity').addEventListener('input', (e) => updateSaleModalItemQuantity(index, e.target.value));
}

async function addSaleModalItemRow() {
    const index = currentSaleItems.length;
    currentSaleItems.push({ product_id: null, quantity: 1, product: null });
    appendSaleRow(index, null);
    updateSaleModalTotals();
}

async function updateSaleModalItem(index, productId) {
    if (productId) {
        const product = posCatalogProducts.find(p => String(p.id) === String(productId))
            || await window.api.db.get('SELECT * FROM products WHERE id = ?', [productId]);
        if (product) {
            currentSaleItems[index].product_id = product.id;
            currentSaleItems[index].product = product;
            document.querySelector(`#sale-modal-item-${index} .sale-modal-price`).value = formatMoney(product.sale_price);
            updateSaleModalItemSubtotal(index);
        }
    } else {
        currentSaleItems[index] = { product_id: null, quantity: 1, product: null };
        document.querySelector(`#sale-modal-item-${index} .sale-modal-price`).value = '';
        document.querySelector(`#sale-modal-item-${index} .sale-modal-subtotal`).value = '';
        updateSaleModalTotals();
    }
}

function updateSaleModalItemQuantity(index, quantity) {
    const qty = Math.max(1, parseInt(quantity, 10) || 1);
    currentSaleItems[index].quantity = qty;
    updateSaleModalItemSubtotal(index);
}

function updateSaleModalItemSubtotal(index) {
    const item = currentSaleItems[index];
    if (item && item.product) {
        const subtotal = item.product.sale_price * item.quantity;
        const subEl = document.querySelector(`#sale-modal-item-${index} .sale-modal-subtotal`);
        if (subEl) subEl.value = formatMoney(subtotal);
    }
    updateSaleModalTotals();
}

function updateSaleModalTotals() {
    let subtotal = 0;
    let profit = 0;
    let itemCount = 0;

    currentSaleItems.forEach(item => {
        if (item.product && item.quantity > 0) {
            subtotal += item.product.sale_price * item.quantity;
            profit += (item.product.sale_price - item.product.cost_price) * item.quantity;
            itemCount += item.quantity;
        }
    });

    document.getElementById('saleModalSubtotal').textContent = formatMoney(subtotal);
    document.getElementById('saleModalProfit').textContent = formatMoney(profit);
    document.getElementById('saleModalTotal').textContent = formatMoney(subtotal);
    document.getElementById('posCartCount').textContent = `${itemCount} ${itemCount === 1 ? 'unit' : 'units'}`;
}

function removeSaleModalItem(index) {
    const row = document.getElementById(`sale-modal-item-${index}`);
    if (row) row.remove();
    currentSaleItems[index] = { product_id: null, quantity: 0, product: null };
    updateSaleModalTotals();
}

async function completeSaleModal() {
    const validItems = currentSaleItems.filter(item => item.product && item.quantity > 0);
    if (validItems.length === 0) {
        showToast('Add at least one product to complete sale', 'error');
        return;
    }

    // Aggregate quantities per product to verify total stock
    const qtyByProduct = {};
    for (const item of validItems) {
        qtyByProduct[item.product_id] = (qtyByProduct[item.product_id] || 0) + item.quantity;
        if (qtyByProduct[item.product_id] > item.product.quantity) {
            showToast(`Insufficient stock for ${item.product.name} (${item.product.quantity} available)`, 'error');
            return;
        }
    }

    const customer_id = document.getElementById('saleCustomerModal').value || null;
    let totalAmount = 0;
    let totalProfit = 0;
    for (const item of validItems) {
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
                'UPDATE products SET quantity = quantity - ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
                [item.quantity, item.product_id]
            );
        }

        showToast(`Sale #${saleId} completed!`, 'success');
        closeModal('saleModal');
        await loadSales();
        if (currentPage === 'products') await loadProducts();
        if (currentPage === 'dashboard') await loadDashboard();
        await viewSaleDetails(saleId);
    } catch (err) {
        console.error('Complete sale error:', err);
        showToast('Error completing sale', 'error');
    }
}

async function loadSales() {
    try {
        const search = document.getElementById('salesSearch').value.trim().toLowerCase();
        const sales = await window.api.db.all(`
            SELECT s.*, c.name as customer_name,
                   (SELECT COALESCE(SUM(si.quantity), 0) FROM sale_items si WHERE si.sale_id = s.id) as item_count
            FROM sales s
            LEFT JOIN customers c ON s.customer_id = c.id
            ORDER BY s.sale_date DESC, s.id DESC
            LIMIT 100
        `);

        const totalRev = sales.reduce((sum, s) => sum + s.total_amount, 0);
        const totalProf = sales.reduce((sum, s) => sum + s.profit, 0);
        const avgTicket = sales.length > 0 ? totalRev / sales.length : 0;

        document.getElementById('salesSummaryStrip').innerHTML = `
            <div class="mini-stat-card"><span class="mini-stat-label">Invoices</span><span class="mini-stat-value">${sales.length}</span></div>
            <div class="mini-stat-card"><span class="mini-stat-label">Total Revenue</span><span class="mini-stat-value">${formatMoney(totalRev)}</span></div>
            <div class="mini-stat-card"><span class="mini-stat-label">Gross Profit</span><span class="mini-stat-value" style="color: var(--success)">${formatMoney(totalProf)}</span></div>
            <div class="mini-stat-card"><span class="mini-stat-label">Average Ticket</span><span class="mini-stat-value">${formatMoney(avgTicket)}</span></div>
        `;

        const filtered = sales.filter(s => {
            if (!search) return true;
            return String(s.id).includes(search) || (s.customer_name || 'Walk-in').toLowerCase().includes(search);
        });

        const tbody = document.getElementById('salesTable');
        if (filtered.length === 0) {
            tbody.innerHTML = `<tr><td colspan="7">
                <div class="empty-state">
                    <div class="empty-icon-box">${ICONS.dollar}</div>
                    <div class="empty-title">No Sales Found</div>
                    <div class="empty-text">Click New Sale to ring up your first customer</div>
                </div>
            </td></tr>`;
            return;
        }

        tbody.innerHTML = filtered.map(s => `
            <tr>
                <td><span class="sku-code">#${s.id}</span></td>
                <td>${new Date(s.sale_date).toLocaleString()}</td>
                <td><span class="cell-primary">${escapeHtml(s.customer_name || 'Walk-in Customer')}</span></td>
                <td class="tabular">${s.item_count || 0} units</td>
                <td class="tabular"><strong>${formatMoney(s.total_amount)}</strong></td>
                <td><span class="status-badge success">+${formatMoney(s.profit)}</span></td>
                <td>
                    <div class="action-btns">
                        <button class="action-btn" title="View Receipt" onclick="viewSaleDetails(${s.id})">${ICONS.eye}</button>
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
        const sale = await window.api.db.get(`
            SELECT s.*, c.name as customer_name, c.phone as customer_phone
            FROM sales s
            LEFT JOIN customers c ON s.customer_id = c.id
            WHERE s.id = ?
        `, [saleId]);
        const items = await window.api.db.all(`
            SELECT si.*, p.name as product_name, p.sku
            FROM sale_items si
            JOIN products p ON si.product_id = p.id
            WHERE si.sale_id = ?
        `, [saleId]);

        if (!sale) return;

        document.getElementById('saleDetailsContent').innerHTML = `
            <div class="receipt-box">
                <div class="receipt-header">
                    <h4>${escapeHtml(storeSettings.shop_name)}</h4>
                    <p>${escapeHtml(storeSettings.shop_tagline)} &middot; ${escapeHtml(storeSettings.shop_phone)}</p>
                    <p>${escapeHtml(storeSettings.shop_address)}</p>
                </div>
                <div class="receipt-meta">
                    <div><strong>Receipt:</strong> #${sale.id}</div>
                    <div><strong>Date:</strong> ${new Date(sale.sale_date).toLocaleString()}</div>
                    <div><strong>Customer:</strong> ${escapeHtml(sale.customer_name || 'Walk-in Customer')}</div>
                    <div><strong>Cashier:</strong> ${escapeHtml(currentUser ? currentUser.username : 'Admin')}</div>
                </div>
                <table>
                    <thead><tr><th>Item</th><th>Qty</th><th>Unit Price</th><th>Subtotal</th></tr></thead>
                    <tbody>
                        ${items.map(i => `
                            <tr>
                                <td>
                                    <div class="cell-primary">${escapeHtml(i.product_name)}</div>
                                    <div class="cell-sub">${escapeHtml(i.sku)}</div>
                                </td>
                                <td class="tabular">${i.quantity}</td>
                                <td class="tabular">${formatMoney(i.unit_price)}</td>
                                <td class="tabular"><strong>${formatMoney(i.subtotal)}</strong></td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
                <div class="sale-summary" style="margin-top: 14px;">
                    <div class="summary-row">
                        <span class="summary-label">Net Margin Earned</span>
                        <span class="summary-value profit-text tabular">${formatMoney(sale.profit)}</span>
                    </div>
                    <div class="summary-row total-row">
                        <span class="summary-label">Grand Total</span>
                        <span class="summary-value summary-total tabular">${formatMoney(sale.total_amount)}</span>
                    </div>
                </div>
            </div>
        `;
        openModal('saleDetailsModal');
    } catch (err) {
        console.error('View sale details error:', err);
    }
}

/* =========================================================
   PURCHASES & PROCUREMENT
   ========================================================= */
async function initPurchases() {
    document.getElementById('addPurchaseBtn').addEventListener('click', () => openPurchaseModal());
    document.getElementById('addPurchaseModalItemBtn').addEventListener('click', () => addPurchaseModalItemRow());
    document.getElementById('completePurchaseBtn').addEventListener('click', completePurchaseModal);
    document.getElementById('purchasesSearch').addEventListener('input', loadPurchases);
}

async function quickRestockProduct(productId) {
    try {
        const product = await window.api.db.get('SELECT * FROM products WHERE id = ?', [productId]);
        if (!product) return;
        await openPurchaseModal(product);
    } catch (err) {
        console.error('Quick restock error:', err);
    }
}

async function openPurchaseModal(prefillProduct = null) {
    currentPurchaseItems = [];
    document.getElementById('purchaseModalItemsList').innerHTML = '';
    document.getElementById('purchaseNotesModal').value = prefillProduct ? `Restock for ${prefillProduct.sku}` : '';
    document.getElementById('purchaseModalTotal').textContent = formatMoney(0);

    try {
        const suppliers = await window.api.db.all('SELECT * FROM suppliers ORDER BY company_name');
        const select = document.getElementById('purchaseSupplierModal');
        select.innerHTML = '<option value="">Select Supplier</option>' +
            suppliers.map(s => `<option value="${s.id}">${escapeHtml(s.company_name)}</option>`).join('');

        if (prefillProduct && prefillProduct.supplier_id) {
            select.value = String(prefillProduct.supplier_id);
        }

        openModal('purchaseModal');
        await addPurchaseModalItemRow(prefillProduct);
    } catch (err) {
        console.error('Open purchase modal error:', err);
        showToast('Error loading suppliers', 'error');
    }
}

async function addPurchaseModalItemRow(prefillProduct = null) {
    const list = document.getElementById('purchaseModalItemsList');
    const index = currentPurchaseItems.length;
    currentPurchaseItems.push({
        product_id: prefillProduct ? prefillProduct.id : null,
        quantity: prefillProduct ? Math.max(5, (prefillProduct.reorder_level || 10) * 2 - prefillProduct.quantity) : 1,
        cost: prefillProduct ? prefillProduct.cost_price : 0
    });

    const row = document.createElement('div');
    row.className = 'sale-item-row';
    row.id = `purchase-modal-item-${index}`;
    row.innerHTML = `
        <select class="form-select purchase-modal-product-select" data-index="${index}">
            <option value="">Select Product</option>
        </select>
        <input type="number" class="form-input purchase-modal-quantity tabular" data-index="${index}" value="${currentPurchaseItems[index].quantity}" min="1" placeholder="Qty">
        <input type="number" step="0.01" min="0" class="form-input purchase-modal-cost tabular" data-index="${index}" value="${prefillProduct ? prefillProduct.cost_price.toFixed(2) : ''}" placeholder="Unit Cost">
        <input type="text" class="form-input purchase-modal-subtotal tabular" data-index="${index}" placeholder="Subtotal" readonly>
        <button type="button" class="action-btn delete" onclick="removePurchaseModalItem(${index})" title="Remove">&times;</button>
    `;
    list.appendChild(row);

    await loadProductsForPurchaseModalSelect(index, prefillProduct ? prefillProduct.id : null);
    if (prefillProduct) updatePurchaseModalItemSubtotal(index);

    row.querySelector('.purchase-modal-product-select').addEventListener('change', (e) => updatePurchaseModalItem(index, e.target.value));
    row.querySelector('.purchase-modal-quantity').addEventListener('input', (e) => updatePurchaseModalItemQuantity(index, e.target.value));
    row.querySelector('.purchase-modal-cost').addEventListener('input', () => updatePurchaseModalItemCost(index));
}

async function loadProductsForPurchaseModalSelect(index, selectedId = null) {
    try {
        const products = await window.api.db.all('SELECT * FROM products ORDER BY name');
        const select = document.querySelector(`#purchase-modal-item-${index} .purchase-modal-product-select`);
        select.innerHTML = '<option value="">Select Product</option>' +
            products.map(p => `<option value="${p.id}" ${selectedId && String(p.id) === String(selectedId) ? 'selected' : ''}>${escapeHtml(p.name)} (${escapeHtml(p.sku)})</option>`).join('');
    } catch (err) {
        console.error('Load purchase products error:', err);
    }
}

async function updatePurchaseModalItem(index, productId) {
    if (productId) {
        const product = await window.api.db.get('SELECT * FROM products WHERE id = ?', [productId]);
        if (product) {
            currentPurchaseItems[index].product_id = product.id;
            currentPurchaseItems[index].cost = product.cost_price;
            document.querySelector(`#purchase-modal-item-${index} .purchase-modal-cost`).value = product.cost_price.toFixed(2);
            updatePurchaseModalItemSubtotal(index);
        }
    } else {
        currentPurchaseItems[index] = { product_id: null, quantity: 1, cost: 0 };
        document.querySelector(`#purchase-modal-item-${index} .purchase-modal-cost`).value = '';
        document.querySelector(`#purchase-modal-item-${index} .purchase-modal-subtotal`).value = '';
        updatePurchaseModalTotals();
    }
}

function updatePurchaseModalItemQuantity(index, quantity) {
    currentPurchaseItems[index].quantity = Math.max(1, parseInt(quantity, 10) || 1);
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
    document.querySelector(`#purchase-modal-item-${index} .purchase-modal-subtotal`).value = formatMoney(subtotal);
    updatePurchaseModalTotals();
}

function updatePurchaseModalTotals() {
    let total = 0;
    currentPurchaseItems.forEach(item => {
        if (item.product_id && item.cost > 0 && item.quantity > 0) {
            total += item.cost * item.quantity;
        }
    });
    document.getElementById('purchaseModalTotal').textContent = formatMoney(total);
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
        showToast('Add at least one valid product line', 'error');
        return;
    }

    const totalAmount = validItems.reduce((sum, item) => sum + item.cost * item.quantity, 0);
    const notes = document.getElementById('purchaseNotesModal').value.trim();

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
                'UPDATE products SET quantity = quantity + ?, cost_price = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
                [item.quantity, item.cost, item.product_id]
            );
        }

        showToast(`Purchase Order #${purchaseId} recorded`, 'success');
        closeModal('purchaseModal');
        await loadPurchases();
        if (currentPage === 'products') await loadProducts();
        if (currentPage === 'dashboard') await loadDashboard();
    } catch (err) {
        console.error('Complete purchase error:', err);
        showToast('Error completing purchase', 'error');
    }
}

async function loadPurchases() {
    try {
        const search = document.getElementById('purchasesSearch').value.trim().toLowerCase();
        const purchases = await window.api.db.all(`
            SELECT p.*, s.company_name as supplier_name
            FROM purchases p
            LEFT JOIN suppliers s ON p.supplier_id = s.id
            ORDER BY p.purchase_date DESC, p.id DESC
            LIMIT 100
        `);

        const totalSpend = purchases.reduce((sum, p) => sum + p.total_amount, 0);
        const avgOrder = purchases.length > 0 ? totalSpend / purchases.length : 0;
        document.getElementById('purchasesSummaryStrip').innerHTML = `
            <div class="mini-stat-card"><span class="mini-stat-label">Purchase Orders</span><span class="mini-stat-value">${purchases.length}</span></div>
            <div class="mini-stat-card"><span class="mini-stat-label">Total Procurement</span><span class="mini-stat-value">${formatMoney(totalSpend)}</span></div>
            <div class="mini-stat-card"><span class="mini-stat-label">Average Order</span><span class="mini-stat-value">${formatMoney(avgOrder)}</span></div>
        `;

        const filtered = purchases.filter(p => {
            if (!search) return true;
            return String(p.id).includes(search) ||
                (p.supplier_name || '').toLowerCase().includes(search) ||
                (p.notes || '').toLowerCase().includes(search);
        });

        const tbody = document.getElementById('purchasesTable');
        if (filtered.length === 0) {
            tbody.innerHTML = `<tr><td colspan="6">
                <div class="empty-state">
                    <div class="empty-icon-box">${ICONS.truck}</div>
                    <div class="empty-title">No Purchases Found</div>
                    <div class="empty-text">Record a supplier order to replenish inventory</div>
                </div>
            </td></tr>`;
            return;
        }

        tbody.innerHTML = filtered.map(p => `
            <tr>
                <td><span class="sku-code">PO-#${p.id}</span></td>
                <td>${new Date(p.purchase_date).toLocaleDateString()}</td>
                <td><span class="cell-primary">${escapeHtml(p.supplier_name || 'N/A')}</span></td>
                <td>${escapeHtml(p.notes || '—')}</td>
                <td><span class="status-badge danger">${formatMoney(p.total_amount)}</span></td>
                <td>
                    <div class="action-btns">
                        <button class="action-btn" title="View PO" onclick="viewPurchaseDetails(${p.id})">${ICONS.eye}</button>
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
        const purchase = await window.api.db.get(`
            SELECT p.*, s.company_name as supplier_name
            FROM purchases p
            LEFT JOIN suppliers s ON p.supplier_id = s.id
            WHERE p.id = ?
        `, [purchaseId]);
        const items = await window.api.db.all(`
            SELECT pi.*, p.name as product_name, p.sku
            FROM purchase_items pi
            JOIN products p ON pi.product_id = p.id
            WHERE pi.purchase_id = ?
        `, [purchaseId]);

        document.getElementById('purchaseDetailsContent').innerHTML = `
            <div class="receipt-box">
                <div class="receipt-meta">
                    <div><strong>PO #:</strong> #${purchase.id}</div>
                    <div><strong>Date:</strong> ${new Date(purchase.purchase_date).toLocaleString()}</div>
                    <div><strong>Supplier:</strong> ${escapeHtml(purchase.supplier_name || 'N/A')}</div>
                    <div><strong>Total Cost:</strong> ${formatMoney(purchase.total_amount)}</div>
                </div>
                ${purchase.notes ? `<p style="margin-bottom: 14px; font-size: 12.5px; color: var(--text-secondary);"><strong>Notes:</strong> ${escapeHtml(purchase.notes)}</p>` : ''}
                <table>
                    <thead><tr><th>Product</th><th>SKU</th><th>Qty</th><th>Unit Cost</th><th>Subtotal</th></tr></thead>
                    <tbody>
                        ${items.map(i => `
                            <tr>
                                <td>${escapeHtml(i.product_name)}</td>
                                <td><span class="sku-code">${escapeHtml(i.sku)}</span></td>
                                <td class="tabular">${i.quantity}</td>
                                <td class="tabular">${formatMoney(i.unit_cost)}</td>
                                <td class="tabular"><strong>${formatMoney(i.subtotal)}</strong></td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        `;
        openModal('purchaseDetailsModal');
    } catch (err) {
        console.error('View purchase details error:', err);
    }
}

/* =========================================================
   CUSTOMERS & SUPPLIERS
   ========================================================= */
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
        const search = document.getElementById('customerSearch').value.trim();
        let sql = `SELECT c.*, COUNT(s.id) as purchase_count, COALESCE(SUM(s.total_amount), 0) as total_spent
                   FROM customers c
                   LEFT JOIN sales s ON c.id = s.customer_id`;
        let params = [];
        if (search) {
            sql += ` WHERE c.name LIKE ? OR c.email LIKE ? OR c.phone LIKE ?`;
            params = [`%${search}%`, `%${search}%`, `%${search}%`];
        }
        sql += ` GROUP BY c.id ORDER BY total_spent DESC, c.name`;

        const customers = await window.api.db.all(sql, params);
        const totalLtv = customers.reduce((sum, c) => sum + c.total_spent, 0);
        const repeatCount = customers.filter(c => c.purchase_count > 1).length;

        document.getElementById('customersSummaryStrip').innerHTML = `
            <div class="mini-stat-card"><span class="mini-stat-label">Registered Customers</span><span class="mini-stat-value">${customers.length}</span></div>
            <div class="mini-stat-card"><span class="mini-stat-label">Repeat Buyers</span><span class="mini-stat-value">${repeatCount}</span></div>
            <div class="mini-stat-card"><span class="mini-stat-label">Tracked LTV</span><span class="mini-stat-value">${formatMoney(totalLtv)}</span></div>
        `;

        const tbody = document.getElementById('customersTable');
        if (customers.length === 0) {
            tbody.innerHTML = `<tr><td colspan="6">
                <div class="empty-state">
                    <div class="empty-title">No Customers Found</div>
                    <div class="empty-text">Add your first customer profile to track loyalty and invoices</div>
                </div>
            </td></tr>`;
            return;
        }

        tbody.innerHTML = customers.map(c => `
            <tr>
                <td>
                    <div class="avatar-cell">
                        <div class="entity-avatar">${getInitials(c.name)}</div>
                        <div>
                            <div class="cell-primary">${escapeHtml(c.name)}</div>
                            ${c.notes ? `<div class="cell-sub">${escapeHtml(c.notes.slice(0, 38))}</div>` : ''}
                        </div>
                    </div>
                </td>
                <td>${escapeHtml(c.email || '—')}</td>
                <td class="tabular">${escapeHtml(c.phone || '—')}</td>
                <td>${escapeHtml(c.address || '—')}</td>
                <td><span class="status-badge info">${c.purchase_count} orders &middot; ${formatMoney(c.total_spent)}</span></td>
                <td>
                    <div class="action-btns">
                        <button class="action-btn" title="Edit" onclick="editCustomer(${c.id})">${ICONS.edit}</button>
                        <button class="action-btn delete" title="Delete" onclick="deleteCustomer(${c.id})">${ICONS.trash}</button>
                    </div>
                </td>
            </tr>
        `).join('');
    } catch (err) {
        console.error('Load customers error:', err);
    }
}

async function editCustomer(id) {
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
}

async function saveCustomer() {
    const id = document.getElementById('customerId').value;
    const name = document.getElementById('customerName').value.trim();
    const email = document.getElementById('customerEmail').value.trim();
    const phone = document.getElementById('customerPhone').value.trim();
    const address = document.getElementById('customerAddress').value.trim();
    const notes = document.getElementById('customerNotes').value.trim();

    if (!name) {
        showToast('Customer name is required', 'error');
        return;
    }

    try {
        if (id) {
            await window.api.db.run(
                'UPDATE customers SET name = ?, email = ?, phone = ?, address = ?, notes = ? WHERE id = ?',
                [name, email, phone, address, notes, id]
            );
            showToast('Customer updated', 'success');
        } else {
            await window.api.db.run(
                'INSERT INTO customers (name, email, phone, address, notes) VALUES (?, ?, ?, ?, ?)',
                [name, email, phone, address, notes]
            );
            showToast('Customer added', 'success');
        }
        closeModal('customerModal');
        await loadCustomers();
    } catch (err) {
        console.error('Save customer error:', err);
        showToast('Error saving customer', 'error');
    }
}

async function deleteCustomer(id) {
    const confirmed = await askConfirm('Delete Customer', 'Remove this customer profile? Existing sales invoices will remain preserved.', 'Delete Customer');
    if (!confirmed) return;
    try {
        await window.api.db.run('DELETE FROM customers WHERE id = ?', [id]);
        showToast('Customer deleted', 'success');
        await loadCustomers();
    } catch (err) {
        console.error('Delete customer error:', err);
        showToast('Error deleting customer', 'error');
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
        const search = document.getElementById('supplierSearch').value.trim();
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
        const linkedSkus = suppliers.reduce((sum, s) => sum + s.product_count, 0);

        document.getElementById('suppliersSummaryStrip').innerHTML = `
            <div class="mini-stat-card"><span class="mini-stat-label">Active Vendors</span><span class="mini-stat-value">${suppliers.length}</span></div>
            <div class="mini-stat-card"><span class="mini-stat-label">Linked SKUs</span><span class="mini-stat-value">${linkedSkus}</span></div>
        `;

        const tbody = document.getElementById('suppliersTable');
        if (suppliers.length === 0) {
            tbody.innerHTML = `<tr><td colspan="6">
                <div class="empty-state">
                    <div class="empty-title">No Suppliers Found</div>
                    <div class="empty-text">Add distributors to streamline procurement orders</div>
                </div>
            </td></tr>`;
            return;
        }

        tbody.innerHTML = suppliers.map(s => `
            <tr>
                <td>
                    <div class="avatar-cell">
                        <div class="entity-avatar">${getInitials(s.company_name)}</div>
                        <div>
                            <div class="cell-primary">${escapeHtml(s.company_name)}</div>
                            ${s.address ? `<div class="cell-sub">${escapeHtml(s.address)}</div>` : ''}
                        </div>
                    </div>
                </td>
                <td>${escapeHtml(s.contact_person || '—')}</td>
                <td>${escapeHtml(s.email || '—')}</td>
                <td class="tabular">${escapeHtml(s.phone || '—')}</td>
                <td><span class="status-badge neutral">${s.product_count} SKUs</span></td>
                <td>
                    <div class="action-btns">
                        <button class="action-btn" title="Edit" onclick="editSupplier(${s.id})">${ICONS.edit}</button>
                        <button class="action-btn delete" title="Delete" onclick="deleteSupplier(${s.id})">${ICONS.trash}</button>
                    </div>
                </td>
            </tr>
        `).join('');
    } catch (err) {
        console.error('Load suppliers error:', err);
    }
}

async function editSupplier(id) {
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
}

async function saveSupplier() {
    const id = document.getElementById('supplierId').value;
    const company_name = document.getElementById('supplierCompany').value.trim();
    const contact_person = document.getElementById('supplierContact').value.trim();
    const email = document.getElementById('supplierEmail').value.trim();
    const phone = document.getElementById('supplierPhone').value.trim();
    const address = document.getElementById('supplierAddress').value.trim();
    const notes = document.getElementById('supplierNotes').value.trim();

    if (!company_name) {
        showToast('Company name is required', 'error');
        return;
    }

    try {
        if (id) {
            await window.api.db.run(
                'UPDATE suppliers SET company_name = ?, contact_person = ?, email = ?, phone = ?, address = ?, notes = ? WHERE id = ?',
                [company_name, contact_person, email, phone, address, notes, id]
            );
            showToast('Supplier updated', 'success');
        } else {
            await window.api.db.run(
                'INSERT INTO suppliers (company_name, contact_person, email, phone, address, notes) VALUES (?, ?, ?, ?, ?, ?)',
                [company_name, contact_person, email, phone, address, notes]
            );
            showToast('Supplier added', 'success');
        }
        closeModal('supplierModal');
        await loadSuppliers();
    } catch (err) {
        console.error('Save supplier error:', err);
        showToast('Error saving supplier', 'error');
    }
}

async function deleteSupplier(id) {
    const confirmed = await askConfirm('Delete Supplier', 'Remove this supplier from your vendor directory?', 'Delete Supplier');
    if (!confirmed) return;
    try {
        await window.api.db.run('DELETE FROM suppliers WHERE id = ?', [id]);
        showToast('Supplier deleted', 'success');
        await loadSuppliers();
    } catch (err) {
        console.error('Delete supplier error:', err);
        showToast('Error deleting supplier', 'error');
    }
}

/* =========================================================
   REPORTS STUDIO
   ========================================================= */
function initReports() {
    document.getElementById('generateReportBtn').addEventListener('click', generateReport);
    document.getElementById('reportType').addEventListener('change', generateReport);
    document.getElementById('exportPdfBtn').addEventListener('click', exportPDF);
    document.getElementById('exportExcelBtn').addEventListener('click', exportExcel);

    document.querySelectorAll('.report-preset-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const today = new Date();
            let start = new Date(today);
            const preset = btn.dataset.preset;
            if (preset === 'today') {
                start = new Date(today);
            } else if (preset === 'week') {
                start.setDate(today.getDate() - 7);
            } else if (preset === 'month') {
                start = new Date(today.getFullYear(), today.getMonth(), 1);
            } else if (preset === 'year') {
                start = new Date(today.getFullYear(), 0, 1);
            }
            document.getElementById('reportStartDate').value = start.toISOString().split('T')[0];
            document.getElementById('reportEndDate').value = today.toISOString().split('T')[0];
            generateReport();
        });
    });
}

function initReportsPage() {
    const today = new Date();
    const firstDay = new Date(today.getFullYear(), today.getMonth(), 1);
    if (!document.getElementById('reportStartDate').value) {
        document.getElementById('reportStartDate').value = firstDay.toISOString().split('T')[0];
        document.getElementById('reportEndDate').value = today.toISOString().split('T')[0];
    }
    generateReport();
}

async function generateReport() {
    const type = document.getElementById('reportType').value;
    const startDate = document.getElementById('reportStartDate').value;
    const endDate = document.getElementById('reportEndDate').value;

    const titleMap = {
        'sales': 'Sales Report',
        'profit-loss': 'Profit & Loss Statement',
        'inventory': 'Inventory Valuation Report',
        'customers': 'Customer Leaderboard',
        'suppliers': 'Supplier Spend Report',
        'purchases': 'Purchase Ledger'
    };

    document.getElementById('reportTitle').textContent = titleMap[type] || 'Report';
    document.getElementById('reportRangeSubtitle').textContent = `${startDate} through ${endDate}`;

    const summaryEl = document.getElementById('reportSummaryStrip');
    try {
        let data = [];
        let tableHTML = '';

        switch (type) {
            case 'sales': {
                data = await window.api.db.all(`
                    SELECT s.*, c.name as customer_name
                    FROM sales s
                    LEFT JOIN customers c ON s.customer_id = c.id
                    WHERE s.sale_date BETWEEN ? AND ?
                    ORDER BY s.sale_date DESC
                `, [startDate + ' 00:00:00', endDate + ' 23:59:59']);
                const sumSales = data.reduce((a, b) => a + b.total_amount, 0);
                const sumProfit = data.reduce((a, b) => a + b.profit, 0);
                summaryEl.innerHTML = `
                    <div class="mini-stat-card"><span class="mini-stat-label">Transactions</span><span class="mini-stat-value">${data.length}</span></div>
                    <div class="mini-stat-card"><span class="mini-stat-label">Sales Revenue</span><span class="mini-stat-value">${formatMoney(sumSales)}</span></div>
                    <div class="mini-stat-card"><span class="mini-stat-label">Gross Profit</span><span class="mini-stat-value" style="color: var(--success)">${formatMoney(sumProfit)}</span></div>
                `;
                tableHTML = `<table>
                    <thead><tr><th>Invoice</th><th>Date</th><th>Customer</th><th>Total</th><th>Profit</th></tr></thead>
                    <tbody>${data.map(s => `
                        <tr>
                            <td><span class="sku-code">#${s.id}</span></td>
                            <td>${new Date(s.sale_date).toLocaleDateString()}</td>
                            <td>${escapeHtml(s.customer_name || 'Walk-in')}</td>
                            <td class="tabular"><strong>${formatMoney(s.total_amount)}</strong></td>
                            <td><span class="status-badge success">${formatMoney(s.profit)}</span></td>
                        </tr>`).join('')}
                    </tbody></table>`;
                break;
            }
            case 'profit-loss': {
                const salesData = await window.api.db.get(`SELECT COALESCE(SUM(total_amount), 0) as total, COALESCE(SUM(profit), 0) as profit FROM sales WHERE sale_date BETWEEN ? AND ?`, [startDate + ' 00:00:00', endDate + ' 23:59:59']);
                const purchasesData = await window.api.db.get(`SELECT COALESCE(SUM(total_amount), 0) as total FROM purchases WHERE purchase_date BETWEEN ? AND ?`, [startDate + ' 00:00:00', endDate + ' 23:59:59']);
                const netProfit = (salesData?.profit || 0) - (purchasesData?.total || 0);
                summaryEl.innerHTML = `
                    <div class="mini-stat-card"><span class="mini-stat-label">Revenue</span><span class="mini-stat-value">${formatMoney(salesData?.total || 0)}</span></div>
                    <div class="mini-stat-card"><span class="mini-stat-label">Gross Profit</span><span class="mini-stat-value">${formatMoney(salesData?.profit || 0)}</span></div>
                    <div class="mini-stat-card"><span class="mini-stat-label">Procurement</span><span class="mini-stat-value">${formatMoney(purchasesData?.total || 0)}</span></div>
                    <div class="mini-stat-card"><span class="mini-stat-label">Net ${netProfit >= 0 ? 'Surplus' : 'Deficit'}</span><span class="mini-stat-value" style="color: ${netProfit >= 0 ? 'var(--success)' : 'var(--danger)'}">${formatMoney(Math.abs(netProfit))}</span></div>
                `;
                tableHTML = `<table>
                    <thead><tr><th>Line Item</th><th>Amount</th></tr></thead>
                    <tbody>
                        <tr><td><strong>Total Sales Revenue</strong></td><td class="tabular">${formatMoney(salesData?.total || 0)}</td></tr>
                        <tr><td><strong>Gross Product Profit</strong></td><td class="tabular">${formatMoney(salesData?.profit || 0)}</td></tr>
                        <tr><td><strong>Total Purchases / Restock Spend</strong></td><td class="tabular">${formatMoney(purchasesData?.total || 0)}</td></tr>
                        <tr><td><strong>Net ${netProfit >= 0 ? 'Profit' : 'Loss'}</strong></td><td class="tabular"><strong style="color: ${netProfit >= 0 ? 'var(--success)' : 'var(--danger)'}">${formatMoney(Math.abs(netProfit))}</strong></td></tr>
                    </tbody></table>`;
                break;
            }
            case 'inventory': {
                data = await window.api.db.all(`SELECT p.*, c.name as category_name FROM products p LEFT JOIN categories c ON p.category_id = c.id ORDER BY p.name`);
                const totalValue = data.reduce((sum, p) => sum + (p.quantity * p.cost_price), 0);
                const lowStock = data.filter(p => p.quantity <= p.reorder_level).length;
                summaryEl.innerHTML = `
                    <div class="mini-stat-card"><span class="mini-stat-label">Total SKUs</span><span class="mini-stat-value">${data.length}</span></div>
                    <div class="mini-stat-card"><span class="mini-stat-label">Cost Valuation</span><span class="mini-stat-value">${formatMoney(totalValue)}</span></div>
                    <div class="mini-stat-card"><span class="mini-stat-label">Low Stock Alerts</span><span class="mini-stat-value">${lowStock}</span></div>
                `;
                tableHTML = `<table>
                    <thead><tr><th>SKU</th><th>Name</th><th>Category</th><th>Qty</th><th>Cost</th><th>Sale Price</th><th>Valuation</th><th>Status</th></tr></thead>
                    <tbody>${data.map(p => `
                        <tr>
                            <td><span class="sku-code">${escapeHtml(p.sku)}</span></td>
                            <td>${escapeHtml(p.name)}</td>
                            <td>${escapeHtml(p.category_name || 'N/A')}</td>
                            <td class="tabular">${p.quantity}</td>
                            <td class="tabular">${formatMoney(p.cost_price)}</td>
                            <td class="tabular">${formatMoney(p.sale_price)}</td>
                            <td class="tabular"><strong>${formatMoney(p.quantity * p.cost_price)}</strong></td>
                            <td><span class="status-badge ${p.quantity <= p.reorder_level ? 'danger' : 'success'}">${p.quantity <= p.reorder_level ? 'Low Stock' : 'Healthy'}</span></td>
                        </tr>`).join('')}
                    </tbody></table>`;
                break;
            }
            case 'customers': {
                data = await window.api.db.all(`
                    SELECT c.*, COUNT(s.id) as purchase_count, COALESCE(SUM(s.total_amount), 0) as total_spent
                    FROM customers c
                    LEFT JOIN sales s ON c.id = s.customer_id
                    GROUP BY c.id
                    ORDER BY total_spent DESC
                `);
                summaryEl.innerHTML = `
                    <div class="mini-stat-card"><span class="mini-stat-label">Customers</span><span class="mini-stat-value">${data.length}</span></div>
                    <div class="mini-stat-card"><span class="mini-stat-label">Total Customer Spend</span><span class="mini-stat-value">${formatMoney(data.reduce((a, b) => a + b.total_spent, 0))}</span></div>
                `;
                tableHTML = `<table>
                    <thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Orders</th><th>Total Spent</th></tr></thead>
                    <tbody>${data.map(c => `
                        <tr>
                            <td><strong>${escapeHtml(c.name)}</strong></td>
                            <td>${escapeHtml(c.email || '—')}</td>
                            <td>${escapeHtml(c.phone || '—')}</td>
                            <td class="tabular">${c.purchase_count}</td>
                            <td class="tabular"><strong>${formatMoney(c.total_spent)}</strong></td>
                        </tr>`).join('')}
                    </tbody></table>`;
                break;
            }
            case 'suppliers': {
                data = await window.api.db.all(`
                    SELECT s.*, COUNT(p.id) as product_count, COALESCE(SUM(pu.total_amount), 0) as total_purchases
                    FROM suppliers s
                    LEFT JOIN products p ON s.id = p.supplier_id
                    LEFT JOIN purchases pu ON s.id = pu.supplier_id
                    GROUP BY s.id
                    ORDER BY total_purchases DESC
                `);
                summaryEl.innerHTML = `
                    <div class="mini-stat-card"><span class="mini-stat-label">Suppliers</span><span class="mini-stat-value">${data.length}</span></div>
                    <div class="mini-stat-card"><span class="mini-stat-label">Total Purchased</span><span class="mini-stat-value">${formatMoney(data.reduce((a, b) => a + b.total_purchases, 0))}</span></div>
                `;
                tableHTML = `<table>
                    <thead><tr><th>Company</th><th>Contact</th><th>Phone</th><th>Email</th><th>Products</th><th>Total Purchases</th></tr></thead>
                    <tbody>${data.map(s => `
                        <tr>
                            <td><strong>${escapeHtml(s.company_name)}</strong></td>
                            <td>${escapeHtml(s.contact_person || '—')}</td>
                            <td>${escapeHtml(s.phone || '—')}</td>
                            <td>${escapeHtml(s.email || '—')}</td>
                            <td class="tabular">${s.product_count}</td>
                            <td class="tabular"><strong>${formatMoney(s.total_purchases)}</strong></td>
                        </tr>`).join('')}
                    </tbody></table>`;
                break;
            }
            case 'purchases': {
                data = await window.api.db.all(`
                    SELECT pu.*, s.company_name as supplier_name
                    FROM purchases pu
                    LEFT JOIN suppliers s ON pu.supplier_id = s.id
                    WHERE pu.purchase_date BETWEEN ? AND ?
                    ORDER BY pu.purchase_date DESC
                `, [startDate + ' 00:00:00', endDate + ' 23:59:59']);
                summaryEl.innerHTML = `
                    <div class="mini-stat-card"><span class="mini-stat-label">Orders</span><span class="mini-stat-value">${data.length}</span></div>
                    <div class="mini-stat-card"><span class="mini-stat-label">Total Cost</span><span class="mini-stat-value">${formatMoney(data.reduce((a, b) => a + b.total_amount, 0))}</span></div>
                `;
                tableHTML = `<table>
                    <thead><tr><th>PO #</th><th>Date</th><th>Supplier</th><th>Total</th><th>Notes</th></tr></thead>
                    <tbody>${data.map(p => `
                        <tr>
                            <td><span class="sku-code">#${p.id}</span></td>
                            <td>${new Date(p.purchase_date).toLocaleDateString()}</td>
                            <td>${escapeHtml(p.supplier_name || 'N/A')}</td>
                            <td class="tabular"><strong>${formatMoney(p.total_amount)}</strong></td>
                            <td>${escapeHtml(p.notes || '—')}</td>
                        </tr>`).join('')}
                    </tbody></table>`;
                break;
            }
        }

        document.getElementById('reportTable').innerHTML = tableHTML;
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
        if (filePath) showToast('PDF exported successfully!', 'success');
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
        if (filePath) showToast('Excel exported successfully!', 'success');
    } catch (err) {
        console.error('Export Excel error:', err);
        showToast('Error exporting Excel', 'error');
    }
}

/* =========================================================
   SETTINGS, PASSWORD, BACKUP & COMMAND PALETTE
   ========================================================= */
function initSettings() {
    document.getElementById('backupBtn').addEventListener('click', backupDatabase);
    document.getElementById('changePasswordBtn').addEventListener('click', () => openModal('passwordModal'));
    document.getElementById('savePasswordBtn').addEventListener('click', changePassword);
    document.getElementById('logoutBtn').addEventListener('click', logout);
    document.getElementById('settingsSeedDemoBtn').addEventListener('click', handleSeedDemoData);
    document.getElementById('saveStoreSettingsBtn').addEventListener('click', saveStoreSettings);
}

async function saveStoreSettings() {
    const updates = {
        shop_name: document.getElementById('settingShopName').value.trim() || 'BikePoint Atelier',
        shop_tagline: document.getElementById('settingShopTagline').value.trim() || 'Precision Bike Accessories',
        shop_phone: document.getElementById('settingShopPhone').value.trim(),
        shop_address: document.getElementById('settingShopAddress').value.trim(),
        currency: document.getElementById('settingCurrency').value || 'PKR'
    };

    try {
        for (const [key, value] of Object.entries(updates)) {
            await window.api.db.run('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)', [key, value]);
            storeSettings[key] = value;
        }
        applyStoreBranding();
        showToast('Store profile updated', 'success');
    } catch (err) {
        console.error('Save settings error:', err);
        showToast('Error saving settings', 'error');
    }
}

async function backupDatabase() {
    try {
        showToast('Preparing database snapshot...', 'info');
        const filePath = await window.api.backup();
        if (filePath) showToast('Database backup saved!', 'success');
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
        showToast('Please fill in all password fields', 'error');
        return;
    }
    if (newPassword !== confirmPassword) {
        showToast('New passwords do not match', 'error');
        return;
    }
    if (newPassword.length < 6) {
        showToast('New password must be at least 6 characters', 'error');
        return;
    }

    try {
        const res = await window.api.changePassword(currentUser.id, currentPassword, newPassword);
        if (!res || !res.ok) {
            showToast(res?.error || 'Current password is incorrect', 'error');
            return;
        }
        showToast('Password updated securely', 'success');
        closeModal('passwordModal');
        document.getElementById('currentPassword').value = '';
        document.getElementById('newPassword').value = '';
        document.getElementById('confirmPassword').value = '';
    } catch (err) {
        console.error('Change password error:', err);
        showToast('Error changing password', 'error');
    }
}

function initCommandPalette() {
    const btn = document.getElementById('commandPaletteBtn');
    const input = document.getElementById('commandSearchInput');
    btn.addEventListener('click', openCommandPalette);
    input.addEventListener('input', () => renderCommandResults(input.value));
}

async function openCommandPalette() {
    const input = document.getElementById('commandSearchInput');
    input.value = '';
    openModal('commandPaletteModal');
    setTimeout(() => input.focus(), 40);
    await renderCommandResults('');
}

async function renderCommandResults(query) {
    const q = query.trim().toLowerCase();
    const container = document.getElementById('commandResults');

    const actions = [
        { title: 'New POS Sale', sub: 'Open Point of Sale Terminal (F2)', badge: 'Action', run: () => { closeModal('commandPaletteModal'); openSaleModal(); } },
        { title: 'Add New Product', sub: 'Create a new inventory SKU', badge: 'Action', run: () => { closeModal('commandPaletteModal'); navigateTo('products'); document.getElementById('addProductBtn').click(); } },
        { title: 'New Purchase Order', sub: 'Restock from a supplier', badge: 'Action', run: () => { closeModal('commandPaletteModal'); openPurchaseModal(); } },
        { title: 'Download Database Backup', sub: 'Snapshot SQLite vault', badge: 'Vault', run: () => { closeModal('commandPaletteModal'); backupDatabase(); } },
        ...Object.entries(pageMeta).map(([key, meta]) => ({
            title: `Go to ${meta.title}`,
            sub: meta.breadcrumb,
            badge: 'Page',
            run: () => { closeModal('commandPaletteModal'); navigateTo(key); }
        }))
    ];

    const matchedActions = actions.filter(a => !q || a.title.toLowerCase().includes(q) || a.sub.toLowerCase().includes(q));

    let productMatches = [];
    if (q.length >= 2) {
        productMatches = await window.api.db.all(
            'SELECT id, name, sku, quantity, sale_price FROM products WHERE name LIKE ? OR sku LIKE ? LIMIT 6',
            [`%${q}%`, `%${q}%`]
        );
    }

    let html = '';
    if (matchedActions.length > 0) {
        html += `<div class="command-group-label">Quick Actions &amp; Pages</div>`;
        html += matchedActions.slice(0, 7).map((a, idx) => `
            <div class="command-item" data-action-idx="${idx}">
                <div>
                    <div class="command-item-title">${escapeHtml(a.title)}</div>
                    <div class="command-item-sub">${escapeHtml(a.sub)}</div>
                </div>
                <span class="status-badge neutral">${escapeHtml(a.badge)}</span>
            </div>
        `).join('');
    }

    if (productMatches.length > 0) {
        html += `<div class="command-group-label">Inventory SKUs</div>`;
        html += productMatches.map(p => `
            <div class="command-item" data-product-id="${p.id}">
                <div>
                    <div class="command-item-title">${escapeHtml(p.name)}</div>
                    <div class="command-item-sub">${escapeHtml(p.sku)} &middot; ${p.quantity} in stock</div>
                </div>
                <span class="status-badge info">${formatMoney(p.sale_price)}</span>
            </div>
        `).join('');
    }

    container.innerHTML = html || `<div class="empty-state" style="padding: 24px;"><p class="empty-text">No matching commands or SKUs</p></div>`;

    container.querySelectorAll('[data-action-idx]').forEach(el => {
        el.addEventListener('click', () => matchedActions[Number(el.dataset.actionIdx)].run());
    });
    container.querySelectorAll('[data-product-id]').forEach(el => {
        el.addEventListener('click', () => {
            closeModal('commandPaletteModal');
            navigateTo('products');
            editProduct(Number(el.dataset.productId));
        });
    });
}

function initGlobalShortcuts() {
    document.addEventListener('keydown', (e) => {
        if (!currentUser) return;
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
            e.preventDefault();
            openCommandPalette();
        } else if (e.key === 'F2') {
            e.preventDefault();
            openSaleModal();
        } else if (e.key === 'Escape') {
            document.querySelectorAll('.modal-overlay.active').forEach(m => m.classList.remove('active'));
        }
    });

    document.querySelectorAll('.modal-overlay').forEach(overlay => {
        overlay.addEventListener('click', (e) => {
            if (e.target === overlay && overlay.id !== 'confirmModal') {
                overlay.classList.remove('active');
            }
        });
    });
}

/* =========================================================
   CUSTOM CONFIRM DIALOG, MODALS & TOASTS
   ========================================================= */
function initConfirmDialog() {
    document.getElementById('confirmCancelBtn').addEventListener('click', () => closeConfirmModal(false));
    document.getElementById('confirmProceedBtn').addEventListener('click', () => closeConfirmModal(true));
}

function askConfirm(title, message, proceedLabel = 'Confirm') {
    document.getElementById('confirmModalTitle').textContent = title;
    document.getElementById('confirmModalMessage').textContent = message;
    document.getElementById('confirmProceedBtn').textContent = proceedLabel;
    openModal('confirmModal');
    return new Promise((resolve) => {
        confirmResolver = resolve;
    });
}

function closeConfirmModal(result) {
    closeModal('confirmModal');
    if (confirmResolver) {
        const res = confirmResolver;
        confirmResolver = null;
        res(result);
    }
}

function openModal(modalId) {
    const el = document.getElementById(modalId);
    if (el) el.classList.add('active');
}

function closeModal(modalId) {
    const el = document.getElementById(modalId);
    if (el) el.classList.remove('active');
}

function showToast(message, type = 'info') {
    const container = document.getElementById('toastContainer');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    const icons = { success: '✓', error: '✕', warning: '!', info: 'i' };
    toast.innerHTML = `
        <span class="toast-icon">${icons[type] || 'i'}</span>
        <span class="toast-message">${escapeHtml(message)}</span>
    `;
    container.appendChild(toast);
    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateX(30px)';
        toast.style.transition = 'all 0.25s ease';
        setTimeout(() => toast.remove(), 250);
    }, 3200);
}
