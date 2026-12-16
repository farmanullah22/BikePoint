const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
    login: (username, password) => ipcRenderer.invoke('auth:login', { username, password }),
    changePassword: (userId, currentPassword, newPassword) => ipcRenderer.invoke('auth:change-password', { userId, currentPassword, newPassword }),
    seedDemoData: () => ipcRenderer.invoke('app:seed-demo'),
    db: {
        get: (sql, params) => ipcRenderer.invoke('db:get', { sql, params }),
        all: (sql, params) => ipcRenderer.invoke('db:all', { sql, params }),
        run: (sql, params) => ipcRenderer.invoke('db:run', { sql, params }),
        insert: (sql, params) => ipcRenderer.invoke('db:insert', { sql, params })
    },
    getStats: () => ipcRenderer.invoke('get:stats'),
    getSalesTrend: (period) => ipcRenderer.invoke('get:sales-trend', { period }),
    getInventoryStatus: () => ipcRenderer.invoke('get:inventory-status'),
    backup: () => ipcRenderer.invoke('app:backup'),
    exportPDF: (type, data, dateRange) => ipcRenderer.invoke('app:export-pdf', { type, data, dateRange }),
    exportExcel: (type, data, dateRange) => ipcRenderer.invoke('app:export-excel', { type, data, dateRange }),
    saveDialog: (options) => ipcRenderer.invoke('dialog:save', options),
    showNotification: (title, body) => ipcRenderer.invoke('notification:show', { title, body }),
    onNotification: (callback) => ipcRenderer.on('notification', (event, data) => callback(data))
});
