const Store = {
    state: Object.create(null),
    csrfToken: "",
    endpoint: new URL("../../api/data.php", document.currentScript.src).href,
    writeQueue: Promise.resolve(),
    pendingKeys: new Set(),

    async refresh() {
        const url = new URL(this.endpoint);
        url.searchParams.set("page", location.pathname.split("/").pop() || "index.html");
        const response = await fetch(url, { credentials: "same-origin" });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Data tidak dapat dimuat dari MySQL.");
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
            if (typeof toast === "function") toast("Tunggu hingga penyimpanan selesai.", "alert-circle");
            return Promise.resolve(false);
        }
        this.pendingKeys.add(key);
        const csrfToken = this.csrfToken;
        this.writeQueue = this.writeQueue.then(() => fetch(this.endpoint, {
            method: "PUT",
            credentials: "same-origin",
            headers: { "Content-Type": "application/json", "X-CSRF-Token": csrfToken },
            body
        })).then(async response => {
            const result = await response.json();
            if (!response.ok || result?.saved !== true) {
                throw new Error(result?.error || "Data tidak dapat disimpan ke MySQL.");
            }
            this.cache(key, value);
            return true;
        }).catch(error => {
            const message = error.message || "Perubahan belum tersimpan.";
            if (typeof toast === "function") toast(escapeHTML(message), "alert-circle");
            else console.error(error);
            return false;
        }).finally(() => this.pendingKeys.delete(key));
        return this.writeQueue;
    },

    saveOrder(order) {
        const orders = this.draft("orders");
        const index = orders.findIndex(item => item.id === order.id);
        if (index < 0) {
            toast("Pesanan tidak ditemukan", "alert-circle");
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
        if (typeof toast === "function") toast("Reset data dinonaktifkan agar data MySQL yang ada tidak terhapus.", "alert-circle");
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
    status.textContent = "Memuat halaman…";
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
    } catch (error) {
        status.textContent = `Halaman tidak dapat dimuat. ${error.message} `;
        const retry = document.createElement("button");
        retry.className = "font-bold text-teal-700 underline";
        retry.textContent = "Coba lagi";
        retry.onclick = () => location.reload();
        status.append(retry);
        document.body.replaceChildren(status);
    }
}

startPage(document.currentScript);
