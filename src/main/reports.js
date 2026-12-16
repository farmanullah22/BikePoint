const { jsPDF } = require('jspdf');
require('jspdf-autotable');
const ExcelJS = require('exceljs');
const log = require('electron-log');

class ReportGenerator {
    static async generatePDF(type, data, dateRange, db) {
        var doc = new jsPDF();
        
        doc.setFont("helvetica");
        doc.setFontSize(20);
        doc.setTextColor(37, 99, 235);
        doc.text("BikePoint", 14, 20);
        
        doc.setFontSize(12);
        doc.setTextColor(100, 100, 100);
        
        var reportTitle = String(this.getReportTitle(type));
        doc.text("Report: " + reportTitle, 14, 30);
        
        var genDate = String(new Date().toLocaleString());
        doc.text("Generated: " + genDate, 14, 36);
        
        if (dateRange) {
            var dateRangeStr = String(dateRange.start) + " to " + String(dateRange.end);
            doc.text("Date Range: " + dateRangeStr, 14, 42);
        }
        
        doc.setDrawColor(200, 200, 200);
        doc.line(14, 45, 196, 45);
        
        switch (type) {
            case 'sales':
                this.generateSalesReport(doc, db, dateRange);
                break;
            case 'profit-loss':
                this.generateProfitLossReport(doc, db, dateRange);
                break;
            case 'inventory':
                this.generateInventoryReport(doc, db);
                break;
            case 'customers':
                this.generateCustomersReport(doc, db);
                break;
            case 'suppliers':
                this.generateSuppliersReport(doc, db);
                break;
            case 'purchases':
                this.generatePurchasesReport(doc, db, dateRange);
                break;
        }
        
        return doc.output('arraybuffer');
    }

    static getReportTitle(type) {
        var titles = {
            'sales': 'Sales Report',
            'profit-loss': 'Profit and Loss Report',
            'inventory': 'Inventory Report',
            'customers': 'Customer Report',
            'suppliers': 'Supplier Report',
            'purchases': 'Purchase Report'
        };
        return titles[type] || 'Report';
    }

    static generateSalesReport(doc, db, dateRange) {
        var sql = "SELECT s.id, s.sale_date, s.total_amount, s.profit, c.name as customer_name FROM sales s LEFT JOIN customers c ON s.customer_id = c.id";
        var params = [];
        
        if (dateRange) {
            sql += " WHERE s.sale_date BETWEEN ? AND ?";
            params = [String(dateRange.start) + " 00:00:00", String(dateRange.end) + " 23:59:59"];
        }
        
        sql += " ORDER BY s.sale_date DESC";
        
        var sales = db.all(sql, params);
        var total = 0;
        var totalProfit = 0;
        
        for (var i = 0; i < sales.length; i++) {
            total = total + sales[i].total_amount;
            totalProfit = totalProfit + sales[i].profit;
        }
        
        var tableData = [];
        for (var i = 0; i < sales.length; i++) {
            var s = sales[i];
            var dateVal = new Date(s.sale_date).toLocaleDateString();
            var customerName = s.customer_name ? String(s.customer_name) : "Walk-in";
            var totalAmt = "PKR " + Number(s.total_amount).toFixed(2);
            var profitAmt = "PKR " + Number(s.profit).toFixed(2);
            tableData.push([s.id, dateVal, customerName, totalAmt, profitAmt]);
        }
        
        doc.autoTable({
            head: [["ID", "Date", "Customer", "Total", "Profit"]],
            body: tableData,
            startY: 50,
            styles: { fontSize: 9 },
            headStyles: { fillColor: [37, 99, 235] }
        });
        
        var finalY = doc.lastAutoTable.finalY + 10;
        doc.setFontSize(12);
        doc.setTextColor(0, 0, 0);
        doc.text("Total Sales: PKR " + Number(total).toFixed(2), 14, finalY);
        doc.text("Total Profit: PKR " + Number(totalProfit).toFixed(2), 14, finalY + 6);
        doc.text("Number of Transactions: " + String(sales.length), 14, finalY + 12);
    }

    static generateProfitLossReport(doc, db, dateRange) {
        var salesSql = "SELECT COALESCE(SUM(total_amount), 0) as total, COALESCE(SUM(profit), 0) as profit FROM sales";
        var purchasesSql = "SELECT COALESCE(SUM(total_amount), 0) as total FROM purchases";
        var params = [];
        
        if (dateRange) {
            salesSql += " WHERE sale_date BETWEEN ? AND ?";
            purchasesSql += " WHERE purchase_date BETWEEN ? AND ?";
            params = [String(dateRange.start) + " 00:00:00", String(dateRange.end) + " 23:59:59"];
        }
        
        var sales = db.get(salesSql, params);
        var purchases = db.get(purchasesSql, params);
        
        var totalSales = sales ? Number(sales.total) : 0;
        var totalProfit = sales ? Number(sales.profit) : 0;
        var totalPurchases = purchases ? Number(purchases.total) : 0;
        var netProfit = totalProfit - totalPurchases;
        
        var y = 50;
        doc.setFontSize(14);
        doc.setTextColor(37, 99, 235);
        doc.text("Revenue", 14, y);
        
        doc.setFontSize(11);
        doc.setTextColor(0, 0, 0);
        doc.text("Total Sales Revenue: PKR " + totalSales.toFixed(2), 20, y + 8);
        doc.text("Gross Profit: PKR " + totalProfit.toFixed(2), 20, y + 16);
        
        y += 30;
        doc.setFontSize(14);
        doc.setTextColor(239, 68, 68);
        doc.text("Expenses", 14, y);
        
        doc.setFontSize(11);
        doc.setTextColor(0, 0, 0);
        doc.text("Total Purchases/Expenses: PKR " + totalPurchases.toFixed(2), 20, y + 8);
        
        y += 25;
        doc.setDrawColor(200, 200, 200);
        doc.line(14, y, 196, y);
        y += 10;
        
        doc.setFontSize(14);
        var textColor = netProfit >= 0 ? [34, 197, 94] : [239, 68, 68];
        doc.setTextColor(textColor[0], textColor[1], textColor[2]);
        var profitLossText = netProfit >= 0 ? "Profit" : "Loss";
        doc.text("Net " + profitLossText + ": PKR " + Math.abs(netProfit).toFixed(2), 14, y);
    }

    static generateInventoryReport(doc, db) {
        var products = db.all("SELECT p.*, c.name as category_name FROM products p LEFT JOIN categories c ON p.category_id = c.id ORDER BY p.name");
        
        var totalValue = 0;
        var lowStock = 0;
        
        for (var i = 0; i < products.length; i++) {
            totalValue = totalValue + (products[i].quantity * products[i].cost_price);
            if (products[i].quantity <= products[i].reorder_level) {
                lowStock++;
            }
        }
        
        var tableData = [];
        for (var i = 0; i < products.length; i++) {
            var p = products[i];
            var catName = p.category_name ? String(p.category_name) : "N/A";
            var status = p.quantity <= p.reorder_level ? "Low Stock" : "OK";
            tableData.push([
                String(p.sku),
                String(p.name),
                catName,
                String(p.quantity),
                "PKR " + Number(p.cost_price).toFixed(2),
                "PKR " + Number(p.sale_price).toFixed(2),
                "PKR " + Number(p.quantity * p.cost_price).toFixed(2),
                status
            ]);
        }
        
        doc.autoTable({
            head: [["SKU", "Name", "Category", "Qty", "Cost", "Price", "Value", "Status"]],
            body: tableData,
            startY: 50,
            styles: { fontSize: 8 },
            headStyles: { fillColor: [37, 99, 235] }
        });
        
        var finalY = doc.lastAutoTable.finalY + 10;
        doc.setFontSize(11);
        doc.setTextColor(0, 0, 0);
        doc.text("Total Products: " + String(products.length), 14, finalY);
        doc.text("Total Inventory Value: PKR " + totalValue.toFixed(2), 14, finalY + 6);
        doc.text("Low Stock Items: " + String(lowStock), 14, finalY + 12);
    }

    static generateCustomersReport(doc, db) {
        var customers = db.all("SELECT c.*, COUNT(s.id) as purchase_count, COALESCE(SUM(s.total_amount), 0) as total_spent FROM customers c LEFT JOIN sales s ON c.id = s.customer_id GROUP BY c.id ORDER BY total_spent DESC");
        
        var tableData = [];
        for (var i = 0; i < customers.length; i++) {
            var c = customers[i];
            var email = c.email ? String(c.email) : "N/A";
            var phone = c.phone ? String(c.phone) : "N/A";
            tableData.push([
                String(c.name),
                email,
                phone,
                String(c.purchase_count),
                "PKR " + Number(c.total_spent).toFixed(2)
            ]);
        }
        
        doc.autoTable({
            head: [["Name", "Email", "Phone", "Purchases", "Total Spent"]],
            body: tableData,
            startY: 50,
            styles: { fontSize: 10 },
            headStyles: { fillColor: [37, 99, 235] }
        });
        
        var finalY = doc.lastAutoTable.finalY + 10;
        doc.setFontSize(11);
        doc.setTextColor(0, 0, 0);
        doc.text("Total Customers: " + String(customers.length), 14, finalY);
    }

    static generateSuppliersReport(doc, db) {
        var suppliers = db.all("SELECT s.*, COUNT(p.id) as product_count, COALESCE(SUM(pu.total_amount), 0) as total_purchases FROM suppliers s LEFT JOIN products p ON s.id = p.supplier_id LEFT JOIN purchases pu ON s.id = pu.supplier_id GROUP BY s.id ORDER BY total_purchases DESC");
        
        var tableData = [];
        for (var i = 0; i < suppliers.length; i++) {
            var s = suppliers[i];
            var contact = s.contact_person ? String(s.contact_person) : "N/A";
            var phone = s.phone ? String(s.phone) : "N/A";
            var email = s.email ? String(s.email) : "N/A";
            tableData.push([
                String(s.company_name),
                contact,
                phone,
                email,
                String(s.product_count),
                "PKR " + Number(s.total_purchases).toFixed(2)
            ]);
        }
        
        doc.autoTable({
            head: [["Company", "Contact", "Phone", "Email", "Products", "Total Purchases"]],
            body: tableData,
            startY: 50,
            styles: { fontSize: 9 },
            headStyles: { fillColor: [37, 99, 235] }
        });
        
        var finalY = doc.lastAutoTable.finalY + 10;
        doc.setFontSize(11);
        doc.setTextColor(0, 0, 0);
        doc.text("Total Suppliers: " + String(suppliers.length), 14, finalY);
    }

    static generatePurchasesReport(doc, db, dateRange) {
        var sql = "SELECT pu.*, s.company_name as supplier_name FROM purchases pu LEFT JOIN suppliers s ON pu.supplier_id = s.id";
        var params = [];
        
        if (dateRange) {
            sql += " WHERE pu.purchase_date BETWEEN ? AND ?";
            params = [String(dateRange.start) + " 00:00:00", String(dateRange.end) + " 23:59:59"];
        }
        
        sql += " ORDER BY pu.purchase_date DESC";
        
        var purchases = db.all(sql, params);
        var total = 0;
        
        for (var i = 0; i < purchases.length; i++) {
            total = total + purchases[i].total_amount;
        }
        
        var tableData = [];
        for (var i = 0; i < purchases.length; i++) {
            var p = purchases[i];
            var supplierName = p.supplier_name ? String(p.supplier_name) : "N/A";
            var notes = p.notes ? String(p.notes) : "";
            tableData.push([
                String(p.id),
                new Date(p.purchase_date).toLocaleDateString(),
                supplierName,
                "PKR " + Number(p.total_amount).toFixed(2),
                notes
            ]);
        }
        
        doc.autoTable({
            head: [["ID", "Date", "Supplier", "Total", "Notes"]],
            body: tableData,
            startY: 50,
            styles: { fontSize: 9 },
            headStyles: { fillColor: [37, 99, 235] }
        });
        
        var finalY = doc.lastAutoTable.finalY + 10;
        doc.setFontSize(12);
        doc.setTextColor(0, 0, 0);
        doc.text("Total Purchases: PKR " + Number(total).toFixed(2), 14, finalY);
        doc.text("Number of Transactions: " + String(purchases.length), 14, finalY + 6);
    }

    static async generateExcel(type, data, dateRange, db) {
        var workbook = new ExcelJS.Workbook();
        var worksheet = workbook.addWorksheet(this.getReportTitle(type));
        
        worksheet.getRow(1).values = ["BikePoint - " + this.getReportTitle(type)];
        worksheet.getRow(1).font = { size: 16, bold: true, color: { argb: "FF2563EB" } };
        worksheet.getRow(2).values = ["Generated: " + new Date().toLocaleString()];
        worksheet.getRow(2).font = { size: 10, color: { argb: "FF64748B" } };
        
        if (dateRange) {
            worksheet.getRow(3).values = ["Date Range: " + dateRange.start + " to " + dateRange.end];
            worksheet.getRow(3).font = { size: 10, color: { argb: "FF64748B" } };
        }
        
        var headers, rows;
        
        switch (type) {
            case "sales":
                headers = ["ID", "Date", "Customer", "Total Amount", "Profit"];
                var salesSql = "SELECT s.id, s.sale_date, s.total_amount, s.profit, c.name as customer_name FROM sales s LEFT JOIN customers c ON s.customer_id = c.id";
                var params = [];
                if (dateRange) {
                    salesSql += " WHERE s.sale_date BETWEEN ? AND ?";
                    params = [dateRange.start + " 00:00:00", dateRange.end + " 23:59:59"];
                }
                salesSql += " ORDER BY s.sale_date DESC";
                var sales = db.all(salesSql, params);
                rows = [];
                for (var i = 0; i < sales.length; i++) {
                    rows.push([sales[i].id, new Date(sales[i].sale_date).toLocaleDateString(), sales[i].customer_name || "Walk-in", sales[i].total_amount, sales[i].profit]);
                }
                break;
                
            case "inventory":
                headers = ["SKU", "Name", "Category", "Quantity", "Cost Price", "Sale Price", "Value", "Status"];
                var products = db.all("SELECT p.*, c.name as category_name FROM products p LEFT JOIN categories c ON p.category_id = c.id ORDER BY p.name");
                rows = [];
                for (var i = 0; i < products.length; i++) {
                    var p = products[i];
                    rows.push([p.sku, p.name, p.category_name || "N/A", p.quantity, p.cost_price, p.sale_price, p.quantity * p.cost_price, p.quantity <= p.reorder_level ? "Low Stock" : "OK"]);
                }
                break;
                
            case "customers":
                headers = ["Name", "Email", "Phone", "Address", "Total Purchases", "Total Spent"];
                var customers = db.all("SELECT c.*, COUNT(s.id) as purchase_count, COALESCE(SUM(s.total_amount), 0) as total_spent FROM customers c LEFT JOIN sales s ON c.id = s.customer_id GROUP BY c.id ORDER BY total_spent DESC");
                rows = [];
                for (var i = 0; i < customers.length; i++) {
                    var c = customers[i];
                    rows.push([c.name, c.email || "", c.phone || "", c.address || "", c.purchase_count, c.total_spent]);
                }
                break;
                
            case "suppliers":
                headers = ["Company", "Contact", "Phone", "Email", "Address", "Total Purchases"];
                var suppliers = db.all("SELECT s.*, COALESCE(SUM(pu.total_amount), 0) as total_purchases FROM suppliers s LEFT JOIN purchases pu ON s.id = pu.supplier_id GROUP BY s.id ORDER BY total_purchases DESC");
                rows = [];
                for (var i = 0; i < suppliers.length; i++) {
                    var s = suppliers[i];
                    rows.push([s.company_name, s.contact_person || "", s.phone || "", s.email || "", s.address || "", s.total_purchases]);
                }
                break;
                
            case "purchases":
                headers = ["ID", "Date", "Supplier", "Total Amount", "Notes"];
                var purchasesSql = "SELECT pu.*, s.company_name as supplier_name FROM purchases pu LEFT JOIN suppliers s ON pu.supplier_id = s.id";
                var pParams = [];
                if (dateRange) {
                    purchasesSql += " WHERE pu.purchase_date BETWEEN ? AND ?";
                    pParams = [dateRange.start + " 00:00:00", dateRange.end + " 23:59:59"];
                }
                purchasesSql += " ORDER BY pu.purchase_date DESC";
                var purchases = db.all(purchasesSql, pParams);
                rows = [];
                for (var i = 0; i < purchases.length; i++) {
                    var p = purchases[i];
                    rows.push([p.id, new Date(p.purchase_date).toLocaleDateString(), p.supplier_name || "N/A", p.total_amount, p.notes || ""]);
                }
                break;
                
            case "profit-loss":
                headers = ["Description", "Amount"];
                var plSalesSql = "SELECT COALESCE(SUM(total_amount), 0) as total, COALESCE(SUM(profit), 0) as profit FROM sales";
                var plPurchasesSql = "SELECT COALESCE(SUM(total_amount), 0) as total FROM purchases";
                var plParams = [];
                if (dateRange && dateRange.start && dateRange.end) {
                    plSalesSql += " WHERE sale_date BETWEEN ? AND ?";
                    plPurchasesSql += " WHERE purchase_date BETWEEN ? AND ?";
                    plParams = [dateRange.start + " 00:00:00", dateRange.end + " 23:59:59"];
                }
                var salesTotalRow = db.get(plSalesSql, plParams);
                var purchasesTotal = db.get(plPurchasesSql, plParams);
                var grossSales = salesTotalRow ? Number(salesTotalRow.total) : 0;
                var grossProfit = salesTotalRow ? Number(salesTotalRow.profit) : 0;
                var totalExp = purchasesTotal ? Number(purchasesTotal.total) : 0;
                var isProfit = grossProfit >= totalExp;
                rows = [
                    ["Total Sales Revenue", grossSales],
                    ["Gross Profit", grossProfit],
                    ["Total Purchases/Expenses", totalExp],
                    ["Net " + (isProfit ? "Profit" : "Loss"), Math.abs(grossProfit - totalExp)]
                ];
                break;
        }
        
        if (headers && rows) {
            var headerRow = worksheet.addRow(headers);
            headerRow.eachCell(function(cell) {
                cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF2563EB" } };
                cell.font = { bold: true, color: { argb: "FFFFFFFF" } };
                cell.border = { top: { style: "thin" }, left: { style: "thin" }, bottom: { style: "thin" }, right: { style: "thin" } };
            });
            
            for (var i = 0; i < rows.length; i++) {
                var dataRow = worksheet.addRow(rows[i]);
                dataRow.eachCell(function(cell) {
                    cell.border = { top: { style: "thin" }, left: { style: "thin" }, bottom: { style: "thin" }, right: { style: "thin" } };
                });
            }
            
            worksheet.columns.forEach(function(column) {
                var maxLength = 10;
                if (column.eachCell) {
                    column.eachCell({ includeEmpty: true }, function(cell) {
                        try {
                            if (cell.value) {
                                maxLength = Math.max(maxLength, cell.value.toString().length);
                            }
                        } catch (e) {}
                    });
                }
                column.width = maxLength + 2;
            });
        }
        
        return await workbook.xlsx.writeBuffer();
    }
}

module.exports = ReportGenerator;
