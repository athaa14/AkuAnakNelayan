if (sellerReady && sellerShop) {
    const search = document.querySelector("#orderSearch");
    const filter = document.querySelector("#orderFilter");
    const summary = document.querySelector("#orderStatusSummary");
    const rows = document.querySelector("#sellerOrderRows");
    const empty = document.querySelector("#ordersEmpty");

    const statusOptions = [
        "Belum Dibayar",
        "Dikemas",
        "Dikirim",
        "Dalam Perjalanan",
        "Selesai",
        "Dibatalkan"
    ];

    function statusCount(status) {
        return getSellerOrders().filter(order => order.status === status).length;
    }

    function renderStatusSummary() {
        const total = getSellerOrders().length;
        const chips = [["Semua", total, "bg-slate-100 text-slate-700"]];
        statusOptions.forEach(status => {
            const count = statusCount(status);
            const color = status === "Dibatalkan"
                ? "bg-rose-100 text-rose-700"
                : status === "Belum Dibayar"
                    ? "bg-amber-100 text-amber-800"
                    : status === "Selesai"
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-teal-50 text-teal-700";
            chips.push([status, count, color]);
        });
        summary.innerHTML = chips.map(([status, count, color]) => `
            <button type="button" class="inline-flex min-h-10 items-center gap-2 rounded-full border px-4 py-2 text-xs font-bold transition ${filter.value === status ? "bg-teal-700 text-white border-teal-700" : "bg-white"} ${filter.value === status ? "" : color}" data-status-filter="${escapeHTML(status)}">
                <span>${escapeHTML(status)}</span><span class="font-extrabold">${count}</span>
            </button>
        `).join("");
        summary.querySelectorAll("[data-status-filter]").forEach(button => {
            button.addEventListener("click", () => {
                filter.value = button.dataset.statusFilter;
                renderOrders();
            });
        });
    }

    function renderOrders() {
        const query = search.value.trim().toLowerCase();
        const users = Store.get("users", DATA.users);
        const list = getSellerOrders().filter(order => {
            const buyer = users.find(user => user.id === order.userId);
            const matchesQuery = order.id.toLowerCase().includes(query) || (buyer?.name || "").toLowerCase().includes(query);
            const matchesStatus = filter.value === "Semua" || order.status === filter.value;
            return matchesQuery && matchesStatus;
        });
        empty.classList.toggle("hidden", list.length > 0);
        rows.closest("table").classList.toggle("hidden", list.length === 0);
        rows.innerHTML = list.map(order => {
            const items = sellerOrderItems(order);
            const buyer = users.find(user => user.id === order.userId);
            return `<tr>
                <td class="whitespace-nowrap px-5 py-4 font-bold text-slate-900">${escapeHTML(order.id)}</td>
                <td class="whitespace-nowrap px-5 py-4 text-slate-500">${formatDate(order.createdAt)}</td>
                <td class="max-w-40 truncate px-5 py-4 text-slate-700">${escapeHTML(buyer?.name || "Pembeli")}</td>
                <td class="max-w-56 px-5 py-4 text-slate-600">${items.map(item => `${escapeHTML(item.name)} × ${Number(item.quantity)}`).join("<br>")}</td>
                <td class="whitespace-nowrap px-5 py-4 font-semibold text-slate-800">${formatRupiah(sellerOrderSubtotal(order))}</td>
                <td class="px-5 py-4">${sellerStatusBadge(order.status)}</td>
                <td class="whitespace-nowrap px-5 py-4"><a class="font-bold text-teal-700 hover:text-teal-900" href="seller-order-detail.html?id=${encodeURIComponent(order.id)}">Lihat detail</a></td>
            </tr>`;
        }).join("");
    }

    // Status chips set the status filter and refresh the transaction list.
    renderStatusSummary();
    search.addEventListener("input", renderOrders);
    filter.addEventListener("change", renderOrders);
    renderOrders();
}
