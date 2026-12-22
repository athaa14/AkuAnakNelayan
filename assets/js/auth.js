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
        try {
            const response = await fetch("../api/session.php", {
                method: "POST",
                credentials: "same-origin",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email, password })
            });
            const result = await response.json();
            if (!response.ok) return { error: result.error || "Email atau password tidak valid." };
            this.acceptSession(result);
            return { user: result.user };
        } catch (_) {
            return { error: "Server MySQL tidak dapat dihubungi. Periksa server PHP dan koneksi database." };
        }
    },

    async register(form, requestedRole = "buyer") {
        const role = requestedRole === "seller" ? "seller" : "buyer";
        const email = String(form.email || "").trim();
        const phone = String(form.phone || "").trim();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "Format email tidak valid." };
        if (form.password !== form.confirm) return { error: "Konfirmasi password tidak sama." };
        if (String(form.password || "").length < 4) return { error: "Password minimal 4 karakter." };
        if (!String(form.name || "").trim() || !phone || !String(form.address || "").trim()) {
            return { error: "Nama, nomor telepon, dan alamat wajib diisi." };
        }
        if (!/^[0-9+() -]{8,20}$/.test(phone)) return { error: "Format nomor telepon tidak valid." };
        if (role === "seller" && (
            !String(form.shopName || "").trim()
            || String(form.description || "").trim().length < 10
            || !String(form.location || "").trim()
        )) return { error: "Nama toko, deskripsi minimal 10 karakter, dan lokasi toko wajib diisi." };

        try {
            const response = await fetch("../api/session.php", {
                method: "POST",
                credentials: "same-origin",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ ...form, email, phone, role, action: "register" })
            });
            const result = await response.json();
            if (!response.ok) return { error: result.error || "Akun tidak dapat dibuat." };
            this.acceptSession(result);
            Store.refresh();
            return { user: result.user };
        } catch (_) {
            return { error: "Server MySQL tidak dapat dihubungi. Periksa server PHP dan koneksi database." };
        }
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
                if (typeof toast === "function") toast(error.message || "Tidak dapat mengakhiri sesi.", "alert-circle");
                return;
            }
        }
        Store.state.currentUser = null;
        location.href = "../pembeli/index.html";
    }
};
