if (adminReady) {
    const rowsBody = document.querySelector("#complaintRows");
    const emptyState = document.querySelector("#complaintsEmpty");
    const tableWrap = document.querySelector("#complaintsTableWrap");
    const detailSection = document.querySelector("#complaintDetailSection");
    const resolveForm = document.querySelector("#resolveForm");
    const resolveSubmit = document.querySelector("#resolveSubmit");
    let selectedId = null;

    function filteredComplaints() {
        const keyword = document.querySelector("#complaintSearch").value.trim().toLowerCase();
        const type = document.querySelector("#typeFilter").value;
        const status = document.querySelector("#statusFilter").value;
        return Store.get("reports", []).filter(report => {
            if (type !== "Semua" && report.targetType !== type) return false;
            if (status !== "Semua" && report.status !== status) return false;
            if (!keyword) return true;
            return [report.targetName, report.reporterName, report.reasonLabel, report.detail, report.adminAction]
                .some(field => String(field || "").toLowerCase().includes(keyword));
        });
    }

    function renderComplaints() {
        const reports = filteredComplaints();
        const all = Store.get("reports", []);
        const stats = [
            ["Laporan baru", all.filter(report => report.status === "Baru").length, "flag"],
            ["Sedang diproses", all.filter(report => report.status === "Diproses").length, "loader-circle"],
            ["Selesai ditindaklanjuti", all.filter(report => report.status === "Selesai").length, "check-circle"],
            ["Toko ditangguhkan", Store.get("sellers", []).filter(seller => seller.isSuspended).length, "store"]
        ];
        document.querySelector("#complaintStats").innerHTML = stats.map(([label, value, iconName]) => `
            <article class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div class="flex items-center justify-between gap-3"><span class="text-sm font-semibold text-slate-500">${label}</span><span class="grid h-10 w-10 place-items-center rounded-xl bg-teal-50 text-teal-700">${icon(iconName, 19)}</span></div><strong class="mt-4 block font-heading text-2xl font-extrabold text-slate-900">${value}</strong></article>
        `).join("");

        emptyState.classList.toggle("hidden", reports.length > 0);
        tableWrap.classList.toggle("hidden", reports.length === 0);
        rowsBody.innerHTML = reports.map(report => `
            <tr class="${Number(report.id) === selectedId ? "bg-teal-50/50" : ""}">
                <td class="px-4 py-4"><span class="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-700">${report.targetType === "product" ? "Produk" : "Toko"}</span></td>
                <td class="px-4 py-4 font-semibold text-slate-900">${escapeHTML(report.targetName)}</td>
                <td class="px-4 py-4 text-slate-600">${escapeHTML(report.reporterName || "-")}</td>
                <td class="px-4 py-4 text-slate-600">${escapeHTML(report.reasonLabel)}</td>
                <td class="whitespace-nowrap px-4 py-4 text-slate-500">${formatDate(report.createdAt)}</td>
                <td class="px-4 py-4">${reportStatusBadge(report.status)}</td>
                <td class="px-4 py-4"><button type="button" class="reviewComplaint rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold text-teal-700 transition hover:border-teal-700" data-id="${report.id}">Tinjau</button></td>
            </tr>
        `).join("");
        updateNavBadges();
        if (window.lucide) lucide.createIcons();
    }

    function openDetail(report) {
        selectedId = Number(report.id);
        document.querySelector("#detailReportHeading").textContent = `${report.targetType === "product" ? "Produk" : "Toko"} "${report.targetName}" — dilaporkan oleh ${report.reporterName || "Pembeli"} pada ${formatDate(report.createdAt)}`;
        document.querySelector("#detailReportInfo").innerHTML = `
            <div class="flex flex-wrap items-center gap-2"><span class="rounded-lg bg-white px-2.5 py-1 text-xs font-bold text-slate-700">${report.targetType === "product" ? "Produk" : "Toko"}</span>${reportStatusBadge(report.status)}</div>
            <p class="mt-3"><strong class="text-slate-900">Alasan laporan:</strong> ${escapeHTML(report.reasonLabel)}</p>
            <p class="mt-2"><strong class="text-slate-900">Keterangan pelapor:</strong> ${report.detail ? escapeHTML(report.detail) : "-"} </p>
            ${report.adminAction ? `<p class="mt-2"><strong class="text-slate-900">Tindak lanjut sebelumnya:</strong> ${escapeHTML(report.adminAction)}${report.adminNote ? ` — ${escapeHTML(report.adminNote)}` : ""}</p>` : ""}
        `;
        resolveForm.elements.status.value = report.status === "Ditolak" ? "Ditolak" : "Selesai";
        resolveForm.elements.adminAction.value = report.adminAction || "";
        resolveForm.elements.adminNote.value = report.adminNote || "";
        detailSection.classList.remove("hidden");
        renderComplaints();
        detailSection.scrollIntoView({ behavior: "smooth", block: "start" });
    }

    rowsBody.addEventListener("click", event => {
        const button = event.target.closest(".reviewComplaint");
        if (!button) return;
        const report = Store.get("reports", []).find(item => String(item.id) === button.dataset.id);
        if (report) openDetail(report);
    });

    document.querySelector("#closeDetail").addEventListener("click", () => {
        selectedId = null;
        detailSection.classList.add("hidden");
        renderComplaints();
    });

    resolveForm.addEventListener("submit", async event => {
        event.preventDefault();
        if (selectedId === null) return;
        const payload = {
            action: "resolve",
            reportId: selectedId,
            status: resolveForm.elements.status.value,
            adminAction: resolveForm.elements.adminAction.value,
            adminNote: resolveForm.elements.adminNote.value.trim()
        };
        const requiredNote = ["Sembunyikan Produk", "Suspend Toko", "Aktifkan Kembali"];
        if (requiredNote.includes(payload.adminAction) && !payload.adminNote) {
            return toast("Catatan admin wajib diisi untuk tindakan ini", "alert-circle");
        }
        resolveSubmit.disabled = true;
        try {
            const response = await fetch("../api/reports.php", {
                method: "POST",
                credentials: "same-origin",
                headers: { "Content-Type": "application/json", "X-CSRF-Token": Store.csrfToken },
                body: JSON.stringify(payload)
            });
            const result = await response.json();
            if (!response.ok) throw new Error(result.error || "Tindak lanjut gagal disimpan.");
            await Store.refresh();
            selectedId = null;
            detailSection.classList.add("hidden");
            renderComplaints();
            toast("Tindak lanjut tersimpan dan notifikasi dikirim ke seller");
        } catch (error) {
            toast(error.message || "Tindak lanjut gagal disimpan.", "alert-circle");
        } finally {
            resolveSubmit.disabled = false;
        }
    });

    ["#complaintSearch", "#typeFilter", "#statusFilter"].forEach(selector => {
        document.querySelector(selector).addEventListener(selector === "#complaintSearch" ? "input" : "change", renderComplaints);
    });

    renderComplaints();
}
