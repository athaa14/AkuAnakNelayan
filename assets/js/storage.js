const Store = {
    state: Object.create(null),
    csrfToken: "",
    endpoint: new URL("../../api/data.php", document.currentScript.src).href,
    loaded: false,
    writeQueue: Promise.resolve(),

    request(method, body) {
        const xhr = new XMLHttpRequest();
        xhr.open(method, this.endpoint, false);
        xhr.withCredentials = true;
        if (body !== undefined) {
            xhr.setRequestHeader("Content-Type", "application/json");
            xhr.setRequestHeader("X-CSRF-Token", this.csrfToken);
        }
        try {
            xhr.send(body === undefined ? null : JSON.stringify(body));
        } catch (_) {
            throw new Error("Tidak dapat menghubungi server MySQL. Jalankan aplikasi melalui PHP dan periksa koneksi.");
        }
        let result;
        try {
            result = JSON.parse(xhr.responseText);
        } catch (_) {
            throw new Error("Server mengembalikan respons yang tidak dapat dibaca.");
        }
        if (xhr.status < 200 || xhr.status >= 300) {
            throw new Error(result.error || "Data tidak dapat dimuat dari MySQL.");
        }
        return result;
    },

    init() {
        if (this.loaded) return;
        try {
            const data = this.request("GET");
            this.csrfToken = data.csrfToken || "";
            delete data.csrfToken;
            Object.assign(this.state, data);
            this.loaded = true;
        } catch (error) {
            const message = document.createElement("main");
            message.className = "mx-auto max-w-2xl p-8 font-sans text-slate-800";
            message.innerHTML = `<h1 class="mb-3 text-2xl font-bold">Data MySQL tidak tersedia</h1><p>${String(error.message).replace(/[&<>"]/g, character => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[character])}</p>`;
            document.body.replaceChildren(message);
            throw error;
        }
    },

    refresh() {
        const data = this.request("GET");
        this.csrfToken = data.csrfToken || "";
        delete data.csrfToken;
        this.state = data;
        return data;
    },

    get(key, _fallback) {
        this.init();
        if (!Object.prototype.hasOwnProperty.call(this.state, key)) {
            throw new Error(`Data "${key}" tidak tersedia dari MySQL.`);
        }
        return this.state[key];
    },

    set(key, value) {
        this.init();
        this.state[key] = value;
        if (key === "currentUser") return;
        const body = JSON.stringify({ key, value });
        const csrfToken = this.csrfToken;
        this.writeQueue = this.writeQueue.then(() => fetch(this.endpoint, {
            method: "PUT",
            credentials: "same-origin",
            keepalive: true,
            headers: { "Content-Type": "application/json", "X-CSRF-Token": csrfToken },
            body
        })).then(async response => {
            if (!response.ok) {
                const result = await response.json();
                throw new Error(result.error || "Data tidak dapat disimpan ke MySQL.");
            }
        }).catch(error => {
            if (typeof toast === "function") toast(error.message || "Perubahan belum tersimpan.", "alert-circle");
            else console.error(error);
            return false;
        });
        return this.writeQueue;
    },

    reset() {
        if (typeof toast === "function") toast("Reset data dinonaktifkan agar data MySQL yang ada tidak terhapus.", "alert-circle");
    }
};

Store.init();
