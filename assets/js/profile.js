if (Auth.requireBuyer()) {
    renderNavbar("");
    renderFooter();

    const current = Auth.current();
    document.querySelector("#profileImage").src = productImageSrc(current.profileImage);
    document.querySelector("#profileImage").onerror = () => resetProductImage(document.querySelector("#profileImage"));
    document.querySelector("#profileImage").alt = current.name;
    document.querySelector("#profileName").textContent = current.name;
    document.querySelector("#profileEmail").textContent = current.email;
    const joinedAt = document.querySelector("#profileJoinedAt");
    if (joinedAt) joinedAt.value = current.createdAt ? formatDate(current.createdAt) : "-";
    const form = document.querySelector("#profileForm");
    form.elements.name.value = current.name;
    form.elements.email.value = current.email;
    form.elements.phone.value = current.phone;
    bindPhoneValidation(form.elements.phone);
    form.elements.address.value = current.address || "";

    form.addEventListener("submit", async event => {
        event.preventDefault();
        if (!form.reportValidity()) return;
        const button = form.querySelector('[type="submit"]');
        const data = new FormData(form);
        const updated = {
            ...current,
            name: String(data.get("name")).trim(),
            email: String(data.get("email")).trim(),
            phone: String(data.get("phone")).trim(),
            address: String(data.get("address")).trim()
        };
        const users = [...Store.get("users", DATA.users)];
        const index = users.findIndex(user => user.id === current.id);
        if (index < 0) return toast("Profil tidak ditemukan", "error");
        users[index] = { ...users[index], ...updated };
        button.disabled = true;
        button.textContent = "Menyimpan…";
        const saved = await Store.set("users", users, [users[index]]);
        button.disabled = false;
        button.textContent = "Simpan Perubahan";
        if (!saved) return;
        Store.cache("currentUser", updated);
        setFlash("Profil berhasil diperbarui");
        location.reload();
    });

    const reports = Store.get("reports", []).filter(report => String(report.reporterUserId) === String(current.id));
    document.querySelector("#myReportsList").innerHTML = reports.length ? reports.map(report => `
        <article class="rounded-xl border border-slate-200 p-4">
            <div class="flex flex-wrap items-center justify-between gap-2">
                <div class="flex items-center gap-2"><span class="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-700">${report.targetType === "product" ? "Produk" : "Toko"}</span><strong class="text-sm text-slate-900">${escapeHTML(report.targetName)}</strong>${reportStatusBadge(report.status)}</div>
                <time class="text-xs text-slate-400">${formatDate(report.createdAt)}</time>
            </div>
            <p class="mt-2 text-sm text-slate-600"><span class="font-semibold text-slate-700">Alasan:</span> ${escapeHTML(report.reasonLabel)}</p>
            ${report.detail ? `<p class="mt-1 text-sm text-slate-500">${escapeHTML(report.detail)}</p>` : ""}
            ${report.adminAction ? `<p class="mt-2 rounded-lg bg-teal-50 px-3 py-2 text-xs font-semibold text-teal-800">Tindak lanjut admin: ${escapeHTML(report.adminAction)}${report.adminNote ? ` — ${escapeHTML(report.adminNote)}` : ""}</p>` : ""}
        </article>
    `).join("") : `<p class="rounded-xl border border-dashed border-slate-300 px-4 py-8 text-center text-sm text-slate-500">Anda belum mengirim laporan.</p>`;

    document.querySelector("#logoutButton").addEventListener("click", () => Auth.logout());
}
