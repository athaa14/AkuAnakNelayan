async function postReportAction(payload) {
    const response = await fetch("../api/reports.php", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json", "X-CSRF-Token": Store.csrfToken },
        body: JSON.stringify(payload)
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Permintaan gagal diproses.");
    await Store.refresh();
    return result;
}

if (sellerReady && sellerShop) {
    const notificationList = document.querySelector("#notificationList");
    const sellerReportList = document.querySelector("#sellerReportList");

    function renderNotifications() {
        const notifications = Store.get("sellerNotifications", []);
        notificationList.innerHTML = notifications.length ? notifications.map(item => `
            <article class="px-5 py-4 sm:px-6 ${item.isRead ? "bg-white" : "bg-teal-50/40"}">
                <div class="flex flex-wrap items-center justify-between gap-2">
                    <strong class="text-sm text-slate-900">${escapeHTML(item.title)}</strong>
                    <time class="text-xs text-slate-400">${formatDate(item.createdAt)}</time>
                </div>
                <p class="mt-2 text-sm leading-6 text-slate-600">${escapeHTML(item.message)}</p>
                <div class="mt-3 flex items-center gap-3">
                    ${item.isRead ? `<span class="text-xs font-semibold text-slate-400">Sudah dibaca</span>` : `<button class="markRead text-xs font-bold text-teal-700 hover:text-teal-900" type="button" data-id="${item.id}">Tandai dibaca</button>`}
                </div>
            </article>
        `).join("") : `<p class="px-5 py-10 text-center text-sm text-slate-500 sm:px-6">Belum ada pemberitahuan dari admin.</p>`;
        updateNavBadges();
        if (window.lucide) lucide.createIcons();
    }

    function renderReports() {
        const reports = Store.get("reports", []);
        sellerReportList.innerHTML = reports.length ? reports.map(report => `
            <article class="px-5 py-4 sm:px-6">
                <div class="flex flex-wrap items-center justify-between gap-2">
                    <div class="flex items-center gap-2"><span class="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-700">${report.targetType === "product" ? "Produk" : "Toko"}</span><strong class="text-sm text-slate-900">${escapeHTML(report.targetName)}</strong></div>
                    ${reportStatusBadge(report.status)}
                </div>
                <p class="mt-2 text-sm text-slate-700"><span class="font-semibold">Alasan laporan:</span> ${escapeHTML(report.reasonLabel)}</p>
                ${report.detail ? `<p class="mt-1 text-sm text-slate-500">${escapeHTML(report.detail)}</p>` : ""}
                ${report.adminAction ? `<p class="mt-2 rounded-lg bg-teal-50 px-3 py-2 text-xs font-semibold text-teal-800">Aksi admin: ${escapeHTML(report.adminAction)}${report.adminNote ? ` — ${escapeHTML(report.adminNote)}` : ""}</p>` : ""}
                <time class="mt-2 block text-xs text-slate-400">${formatDate(report.createdAt)}</time>
            </article>
        `).join("") : `<p class="px-5 py-10 text-center text-sm text-slate-500 sm:px-6">Belum ada laporan terhadap toko atau produk Anda.</p>`;
        if (window.lucide) lucide.createIcons();
    }

    notificationList.addEventListener("click", async event => {
        const button = event.target.closest(".markRead");
        if (!button) return;
        button.disabled = true;
        try {
            await postReportAction({ action: "markRead", notificationId: Number(button.dataset.id) });
            renderNotifications();
            toast("Notifikasi ditandai dibaca");
        } catch (error) {
            toast(error.message, "alert-circle");
            button.disabled = false;
        }
    });

    document.querySelector("#markAllRead").addEventListener("click", async event => {
        event.currentTarget.disabled = true;
        try {
            await postReportAction({ action: "markAllRead" });
            renderNotifications();
            toast("Semua notifikasi ditandai dibaca");
        } catch (error) {
            toast(error.message, "alert-circle");
        } finally {
            event.currentTarget.disabled = false;
        }
    });

    renderNotifications();
    renderReports();
}
