const Store = {
    state: Object.create(null),
    csrfToken: "",
    endpoint: new URL("../../api/data.php", document.currentScript.src).href,
    writeQueue: Promise.resolve(),
    pendingKeys: new Set(),

    async refresh() {
        const url = new URL(this.endpoint);
        url.searchParams.set("page", location.pathname.split("/").pop() || "index.html");
        let response;
        try {
            response = await fetch(url, { credentials: "same-origin" });
        } catch (_) {
            throw new Error("Layanan tidak dapat dihubungi. Periksa koneksi dan coba lagi.");
        }
        let data;
        try {
            data = await response.json();
        } catch (_) {
            const error = new Error(`Respons server tidak valid (HTTP ${response.status}). Coba lagi.`);
            error.status = response.status;
            throw error;
        }
        if (!response.ok) {
            const error = new Error(data.error || "Data tidak dapat dimuat dari MySQL.");
            error.status = response.status;
            throw error;
        }
        this.csrfToken = data.csrfToken || "";
        delete data.csrfToken;
        this.state = data;
        return data;
    },

    get(key) {
        if (!Object.prototype.hasOwnProperty.call(this.state, key)) {
            throw new Error(`Data "${key}" tidak tersedia dari MySQL.`);
        }
        return this.state[key];
    },

    // Edit a detached copy so a failed write leaves the last confirmed data intact.
    draft(key) {
        return structuredClone(this.get(key));
    },

    cache(key, value) {
        this.state[key] = value;
    },

    // Some endpoints accept just the changed rows, while the cache needs the full list.
    set(key, value, payload = value) {
        if (key === "currentUser") {
            this.cache(key, value);
            return Promise.resolve(true);
        }
        const body = JSON.stringify({ key, value: payload });
        // A second draft made before the first save completes would overwrite it.
        if (this.pendingKeys.has(key)) {
            if (typeof toast === "function") toast("Tunggu hingga penyimpanan selesai.", "error");
            return Promise.resolve(false);
        }
        this.pendingKeys.add(key);
        const csrfToken = this.csrfToken;
        this.writeQueue = this.writeQueue.then(async () => {
            try {
                return await fetch(this.endpoint, {
                    method: "PUT",
                    credentials: "same-origin",
                    headers: { "Content-Type": "application/json", "X-CSRF-Token": csrfToken },
                    body
                });
            } catch (_) {
                throw new Error("Layanan tidak dapat dihubungi. Periksa koneksi dan coba lagi.");
            }
        }).then(async response => {
            let result;
            try {
                result = await response.json();
            } catch (_) {
                const error = new Error(`Respons server tidak valid (HTTP ${response.status}). Coba lagi.`);
                error.status = response.status;
                throw error;
            }
            if (!response.ok || result?.saved !== true) {
                const error = new Error(result?.error || "Data tidak dapat disimpan ke MySQL.");
                error.status = response.status;
                throw error;
            }
            if (key === "products" && payload.create) payload.create.id = result.productId;
            this.cache(key, value);
            return true;
        }).catch(error => {
            const message = error.message || "Perubahan belum tersimpan.";
            if (typeof toast === "function") toast(message, "error");
            else console.error(error);
            return false;
        }).finally(() => this.pendingKeys.delete(key));
        return this.writeQueue;
    },

    saveOrder(order) {
        const orders = this.draft("orders");
        const index = orders.findIndex(item => item.id === order.id);
        if (index < 0) {
            toast("Pesanan tidak ditemukan", "error");
            return false;
        }
        orders[index] = order;
        if (order.status === "Dibatalkan" && order.checkoutId && order.paymentMethod !== "COD") {
            const active = orders.filter(item => item.checkoutId === order.checkoutId && item.status !== "Dibatalkan");
            const total = active.reduce((sum, item) => sum + Number(item.total || 0), 0);
            active.forEach(item => { item.checkoutTotal = total; });
        }
        return this.set("orders", orders, [order]);
    },

    reset() {
        if (typeof toast === "function") toast("Reset data dinonaktifkan agar data MySQL yang ada tidak terhapus.", "error");
    }
};

const siteIcon = document.createElement("link");
siteIcon.rel = "icon";
siteIcon.href = new URL("../images/favicon.png", document.currentScript.src).href;
document.head.append(siteIcon);

// Page scripts depend on the initial snapshot and some expose global click handlers.
async function startPage(entry) {
    const main = document.querySelector("main");
    if (main) main.hidden = true;
    const status = document.createElement("div");
    status.className = "mx-auto max-w-2xl p-8 text-slate-800";
    status.setAttribute("role", "status");
    status.innerHTML = `<span class="mr-2 inline-block h-4 w-4 animate-spin rounded-full border-2 border-teal-700 border-t-transparent align-middle" aria-hidden="true"></span>Memuat halaman…`;
    document.body.prepend(status);
    try {
        await Store.refresh();
        for (const file of entry.dataset.scripts.split(" ")) {
            await new Promise((resolve, reject) => {
                const script = document.createElement("script");
                script.src = new URL(file, entry.src);
                script.onload = resolve;
                script.onerror = () => reject(new Error("Berkas halaman gagal dimuat."));
                document.body.append(script);
            });
        }
        status.remove();
        if (main) main.hidden = false;
        if (typeof showFlash === "function") showFlash();
        else if (typeof showAuthFlash === "function") showAuthFlash();
    } catch (error) {
        if (error?.status === 401) {
            const loginPath = location.pathname.includes("/pembeli/") ? "login.html" : "../pembeli/login.html";
            if (typeof setFlash === "function") setFlash(error.message || "Sesi berakhir. Silakan masuk kembali.", "error");
            location.replace(loginPath);
            return;
        }
        const detail = String(error.message || "Terjadi kesalahan.").replace(/ Coba lagi\.$/, ".");
        status.textContent = `Halaman tidak dapat dimuat. ${detail} `;
        const retry = document.createElement("button");
        retry.className = "font-bold text-teal-700 underline";
        retry.textContent = "Coba lagi";
        retry.onclick = () => location.reload();
        status.append(retry);
        document.body.replaceChildren(status);
    }
}

startPage(document.currentScript);
