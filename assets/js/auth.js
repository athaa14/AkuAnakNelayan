const NETWORK_ERROR = "Layanan tidak dapat dihubungi. Periksa koneksi dan coba lagi.";

async function postSession(payload) {
    let response;
    try {
        response = await fetch("../api/session.php", {
            method: "POST",
            credentials: "same-origin",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
        });
    } catch (_) {
        return { error: NETWORK_ERROR };
    }
    try {
        const result = await response.json();
        if (!response.ok) return { error: result.error || `Permintaan gagal (HTTP ${response.status}).` };
        return { result };
    } catch (_) {
        return { error: `Respons server tidak valid (HTTP ${response.status}). Coba lagi.` };
    }
}

const Auth = {
    current() {
        return Store.get("currentUser", null);
    },

    currentSeller() {
        const current = this.current();
        if (!current || current.role !== "seller") return null;
        return Store.get("sellers", []).find(seller =>
            Number(seller.id) === Number(current.sellerId) && String(seller.ownerUserId) === String(current.id)
        ) || null;
    },

    requireLogin() {
        if (!this.current()) {
            location.href = "../pembeli/login.html";
            return false;
        }
        return true;
    },

    requireBuyer() {
        const current = this.current();
        if (!current) {
            location.href = "../pembeli/login.html";
            return false;
        }
        if (current.role !== "buyer") {
            location.href = current.role === "seller" ? "../seller/seller-dashboard.html" : "../admin/admin-dashboard.html";
            return false;
        }
        return true;
    },

    requireAdmin() {
        const current = this.current();
        if (!current) {
            location.href = "../pembeli/login.html";
            return false;
        }
        if (current.role !== "admin") {
            location.href = current.role === "seller" ? "../seller/seller-dashboard.html" : "../pembeli/index.html";
            return false;
        }
        return true;
    },

    requireSeller() {
        const current = this.current();
        if (!current) {
            location.href = "../pembeli/login.html";
            return false;
        }
        if (current.role !== "seller" || !this.currentSeller()) {
            location.href = "../pembeli/index.html";
            return false;
        }
        return true;
    },

    async login(email, password) {
        const outcome = await postSession({ email, password });
        if (outcome.error) return outcome;
        this.acceptSession(outcome.result);
        return { user: outcome.result.user };
    },

    async register(form, requestedRole = "buyer") {
        const role = requestedRole === "seller" ? "seller" : "buyer";
        const email = String(form.email || "").trim();
        const phone = String(form.phone || "").trim();
        // Field rules are enforced by the form and api/session.php to keep messages consistent.
        const outcome = await postSession({ ...form, email, phone, role, action: "register" });
        if (outcome.error) return outcome;
        this.acceptSession(outcome.result);
        return { user: outcome.result.user };
    },

    acceptSession(session) {
        Store.csrfToken = session.csrfToken || "";
        Store.state.currentUser = session.user || null;
    },

    async logout() {
        const current = this.current();
        if (current) {
            try {
                const response = await fetch("../api/session.php", {
                    method: "DELETE",
                    credentials: "same-origin",
                    headers: { "X-CSRF-Token": Store.csrfToken }
                });
                if (!response.ok) {
                    const result = await response.json();
                    throw new Error(result.error || "Sesi tidak dapat diakhiri.");
                }
            } catch (error) {
                if (typeof toast === "function") toast(error.message || "Tidak dapat mengakhiri sesi.", "error");
                return;
            }
        }
        Store.state.currentUser = null;
        location.href = "../pembeli/index.html";
    }
};
