if (sellerReady && sellerShop) {
    const rangeSelect = document.querySelector("#reportRange");
    const exportButton = document.querySelector("#exportReport");
    const revenueValue = document.querySelector("#reportRevenue");
    const ordersValue = document.querySelector("#reportOrders");
    const itemsValue = document.querySelector("#reportItems");
    const topProductValue = document.querySelector("#reportTopProduct");
    const topProducts = document.querySelector("#reportTopProducts");
    const orderRows = document.querySelector("#reportOrderRows");
    const ordersEmpty = document.querySelector("#reportOrdersEmpty");
    const ordersTable = orderRows.closest("table");

    function periodOrders() {
        const rawDays = rangeSelect.value;
        const days = Number(rawDays);
        if (!days || days === 0) {
            return getSellerOrders().filter(order => sellerOrderPaid(order));
        }
        const start = new Date();
        start.setDate(start.getDate() - days + 1);
        start.setHours(0, 0, 0, 0);
        return getSellerOrders().filter(order => sellerOrderPaid(order) && new Date(order.createdAt) >= start);
    }

    function sellerPeriodRevenue(orders) {
        return orders.reduce((sum, order) => sum + sellerOrderSubtotal(order), 0);
    }

    function sellerTopProducts(orders) {
        const totals = new Map();
        orders.forEach(order => {
            sellerOrderItems(order).forEach(item => {
                const productId = Number(item.productId);
                const current = totals.get(productId) || { productId, name: item.name, quantity: 0, revenue: 0 };
                current.quantity += Number(item.quantity || 0);
                current.revenue += Number(item.subtotal || item.price * item.quantity);
                totals.set(productId, current);
            });
        });
        const rows = [...totals.values()].sort((a, b) => b.quantity - a.quantity).slice(0, 5);
        if (!rows.length) {
            return { rows, html: `<p class="text-sm text-slate-500">Belum ada produk terjual pada periode ini.</p>` };
        }
        const html = rows.map((row, index) => {
            const product = Store.get("products", DATA.products).find(entry => entry.id === row.productId);
            const unit = product?.stockUnit || "kg";
            return `<a class="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3 transition hover:border-teal-300 hover:bg-teal-50" href="seller-product-detail.html?id=${row.productId}">
                <span class="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-white text-xs font-extrabold text-teal-700">${index + 1}</span>
                <span class="min-w-0 flex-1"><strong class="block truncate text-sm text-slate-900">${escapeHTML(row.name)}</strong><span class="text-xs text-slate-500">${row.quantity} ${escapeHTML(unit)} terjual</span></span>
                <strong class="shrink-0 text-sm text-slate-900">${formatRupiah(row.revenue)}</strong>
            </a>`;
        }).join("");
        return { rows, html };
    }

    function renderReport() {
        const orders = periodOrders();
        const revenue = sellerPeriodRevenue(orders);
        const itemsSold = orders.reduce((sum, order) => sum + sellerOrderItems(order).reduce((itemSum, item) => itemSum + Number(item.quantity || 0), 0), 0);
        const top = sellerTopProducts(orders);

        revenueValue.textContent = formatRupiah(revenue);
        ordersValue.textContent = String(orders.length);
        itemsValue.textContent = String(itemsSold);
        document.querySelector("#reportTopProduct").textContent = top.rows.length ? top.rows[0].name : "—";
        document.querySelector("#reportTopProducts").innerHTML = top.html;
        document.querySelector("#reportSubtitle").textContent = ["all", "Semua"].includes(String(rangeSelect.value)) ? "Seluruh transaksi yang dibayar" : `${rangeSelect.value} hari terakhir`;

        const users = Store.get("users", DATA.users);
        const list = orders;
        const empty = document.querySelector("#reportOrdersEmpty");
        const rows = document.querySelector("#reportOrderRows");
        empty.classList.toggle("hidden", list.length > 0);
        ordersTable.classList.toggle("hidden", list.length === 0);
        rows.innerHTML = list.map(order => {
            const buyer = users.find(user => user.id === order.userId);
            return `<tr>
                <td class="whitespace-nowrap px-3 py-4 font-bold text-slate-900">${escapeHTML(order.id)}</td>
                <td class="whitespace-nowrap px-3 py-4 text-slate-500">${formatDate(order.createdAt)}</td>
                <td class="max-w-40 px-3 py-4 text-slate-700">${escapeHTML(buyer?.name || "Pembeli")}</td>
                <td class="whitespace-nowrap px-3 py-4 font-semibold text-slate-800">${formatRupiah(sellerOrderSubtotal(order))}</td>
                <td class="px-3 py-4">${sellerStatusBadge(order.status)}</td>
            </tr>`;
        }).join("") || `<tr><td class="px-3 py-8 text-center text-sm text-slate-500" colspan="5">Belum ada transaksi pada periode ini.</td></tr>`;
        if (window.lucide) lucide.createIcons();
    }

    function exportSellerReport() {
        const orders = periodOrders();
        if (!orders.length) {
            toast("Tidak ada data penjualan pada periode ini", "alert-circle");
            return;
        }
        const header = ["Nomor Pesanan", "Tanggal", "Pembeli", "Produk", "Item Terjual", "Nilai Toko", "Status"];
        const lines = [header, ...orders.map(order => [
            order.id,
            new Date(order.createdAt).toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" }),
            Store.get("users", DATA.users).find(user => user.id === order.userId)?.name || "Pembeli",
            sellerOrderItems(order).map(item => `${escapeHTML(item.name)} × ${Number(item.quantity)}`).join("; "),
            sellerOrderItems(order).reduce((sum, item) => sum + Number(item.quantity || 0), 0),
            sellerOrderSubtotal(order),
            order.status
        ])].map(columns => columns.map(value => `"${String(value ?? "").replace(/"/g, '""')}"`).join(","));
        const blob = new Blob(["\ufeff" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `laporan-penjualan-${new Date().toISOString().slice(0, 10)}.csv`;
        link.click();
        URL.revokeObjectURL(url);
        toast("Laporan CSV diunduh");
    }

    rangeSelect.addEventListener("change", renderReport);
    exportButton.addEventListener("click", exportSellerReport);
    renderReport();
}
