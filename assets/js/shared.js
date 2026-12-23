function jakartaDateTime(now = new Date()) {
    return {
        date: now.toLocaleDateString("sv-SE", { timeZone: "Asia/Jakarta" }),
        time: now.toLocaleTimeString("en-GB", { timeZone: "Asia/Jakarta", hour: "2-digit", minute: "2-digit" })
    };
}

const formatRupiah = value => new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0
}).format(value);

const formatDate = date => {
    const value = String(date ?? "");
    const normalized = /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(:\d{2})?$/.test(value)
        ? `${value.replace(" ", "T")}+07:00` : value;
    const parsed = new Date(normalized);
    if (Number.isNaN(parsed.getTime())) return "-";
    return new Intl.DateTimeFormat("id-ID", {
        day: "numeric",
        month: "short",
        year: "numeric"
    }).format(parsed);
};

const formatDateTime = date => {
    const value = String(date ?? "");
    if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return formatDate(value);
    // MySQL CURRENT_TIMESTAMP stores WIB without a timezone suffix; treat naive
    // timestamps as WIB so timeline times stay consistent in any browser timezone.
    const normalized = /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(:\d{2})?$/.test(value)
        ? `${value.replace(" ", "T")}+07:00` : value;
    const parsed = new Date(normalized);
    if (Number.isNaN(parsed.getTime())) return "-";
    return new Intl.DateTimeFormat("id-ID", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
    }).format(parsed);
};

const escapeHTML = value => String(value ?? "").replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
}[character]));

const icon = (name, size = 18) => `<i data-lucide="${name}" style="width:${size}px;height:${size}px"></i>`;

async function parseJsonResponse(response) {
    try {
        return await response.json();
    } catch (_) {
        const error = new Error(`Respons server tidak valid (HTTP ${response.status}). Coba lagi.`);
        error.status = response.status;
        throw error;
    }
}

const PRODUCT_IMAGE_PLACEHOLDER = "data:image/svg+xml," + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">' +
    '<rect width="200" height="200" fill="#e2e8f0"/>' +
    '<path d="M40 145l42-46 28 28 25-25 25 43H40z" fill="#94a3b8"/>' +
    '<circle cx="72" cy="70" r="14" fill="#94a3b8"/></svg>'
);
const productImageSrc = image => String(image || "").trim() || PRODUCT_IMAGE_PLACEHOLDER;
function resetProductImage(element) {
    if (!element) return;
    element.onerror = null;
    element.src = PRODUCT_IMAGE_PLACEHOLDER;
}

function getSeller(id) {
    const seller = Store.get("sellers", []).find(item => Number(item.id) === Number(id));
    if (!seller) return null;
    const totalProducts = Store.get("products", DATA.products).filter(product => product.sellerId === id && product.isPublished !== false).length;
    return { ...seller, totalProducts };
}

function catalogProducts() {
    const settings = Store.get("siteSettings", DATA.siteSettings);
    const products = Store.get("products", DATA.products).filter(product => product.isPublished !== false);
    if (settings.requireVerification !== true) return products;
    const sellers = Store.get("sellers", DATA.sellers);
    return products.filter(product => {
        const seller = sellers.find(item => item.id === product.sellerId);
        return seller ? seller.isVerified === true : false;
    });
}

function getProduct(id) {
    return catalogProducts().find(product => product.id === Number(id));
}

function getSellerProducts(sellerId = Auth.currentSeller()?.id) {
    return Store.get("products", DATA.products).filter(product => product.sellerId === sellerId);
}

function getSellerOrders(sellerId = Auth.currentSeller()?.id) {
    return Store.get("orders", [])
        .filter(order => order.sellerId === sellerId || order.products?.some(item => item.sellerId === sellerId))
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

function wishlistIds() {
    return Store.get("wishlist", []);
}

function cartItems() {
    return Store.get("cart", []);
}

function cartCount() {
    return cartItems().length;
}

function maxPurchaseQty(product) {
    return Math.min(10000, Math.floor((product?.stock || 0) * 10) / 10);
}

function bindPhoneValidation(input) {
    function validate() {
        const phone = input.value.trim();
        const digits = phone.replace(/\D/g, "").length;
        const valid = /^\+?[0-9() -]+$/.test(phone) && phone.length <= 20 && digits >= 8 && digits <= 15;
        input.setCustomValidity(valid ? "" : "Gunakan 8–15 digit nomor telepon, maksimal 20 karakter. Tanda + hanya boleh di awal.");
    }
    input.addEventListener("input", validate);
    input.addEventListener("change", validate);
    validate();
}

function validPurchaseQty(product, quantity) {
    return Number.isInteger(quantity * 10) && quantity >= 0.1 && quantity <= maxPurchaseQty(product);
}

function productSubtotal(product, quantity) {
    return Math.round(product.price * Math.round(quantity * 10) / 10);
}

// Queue the read as well as the write: rapid clicks must use the last confirmed list.
let buyerMutationQueue = Promise.resolve();
let pendingBuyerMutations = 0;

function queueBuyerMutation(mutate) {
    pendingBuyerMutations++;
    const checkoutButton = document.querySelector("#checkoutBtn");
    if (checkoutButton) checkoutButton.disabled = true;
    buyerMutationQueue = buyerMutationQueue.then(mutate).catch(error => {
        toast(error.message || "Perubahan belum tersimpan.", "error");
        return false;
    }).finally(() => {
        pendingBuyerMutations--;
        if (checkoutButton && typeof renderCart === "function") renderCart();
    });
    return buyerMutationQueue;
}

const WISHLIST_LABEL_ADD = "Tambah ke Favorit";
const WISHLIST_LABEL_REMOVE = "Hapus dari Favorit";

function toggleWishlist(id) {
    if (!Auth.requireBuyer()) return;
    return queueBuyerMutation(() => saveWishlistToggle(Number(id)));
}

async function saveWishlistToggle(id) {
    let ids = wishlistIds();
    const exists = ids.includes(id);
    ids = exists ? ids.filter(itemId => itemId !== id) : [...ids, id];
    if (!await Store.set("wishlist", ids)) return false;
    updateNavBadges();
    toast(exists ? "Dihapus dari favorit" : "Ditambahkan ke favorit");
    document.querySelectorAll(`[data-wishlist="${id}"]`).forEach(button => {
        button.classList.toggle("text-rose-600", !exists);
        button.classList.toggle("fill-rose-600", !exists);
        button.setAttribute("aria-pressed", String(!exists));
        button.setAttribute("aria-label", exists ? WISHLIST_LABEL_ADD : WISHLIST_LABEL_REMOVE);
        const label = button.querySelector("span");
        if (label) label.textContent = exists ? WISHLIST_LABEL_ADD : WISHLIST_LABEL_REMOVE;
    });
    if (typeof renderWishlist === "function") renderWishlist();
    if (window.lucide) lucide.createIcons();
    return true;
}

function addToCart(productId, quantity, redirect = false) {
    if (!Auth.requireBuyer()) return;
    return queueBuyerMutation(() => saveCartAddition(productId, quantity, redirect));
}

async function saveCartAddition(productId, quantity, redirect) {
    const product = getProduct(productId);
    const max = maxPurchaseQty(product);
    if (!max) return toast("Produk sudah habis", "error");
    const cart = Store.draft("cart");
    const existing = cart.find(item => item.productId === Number(productId));
    if (!existing && cart.length >= 100) return toast("Keranjang maksimal 100 produk", "error");
    if (cart.some(item => !validPurchaseQty(getProduct(item.productId), item.quantity))) {
        return toast("Stok berubah. Sesuaikan keranjang terlebih dahulu", "error");
    }
    const current = existing?.quantity || 0;
    quantity ??= Math.min(1, (max * 10 - current * 10) / 10);
    const nextQuantity = (current * 10 + quantity * 10) / 10;
    if (!validPurchaseQty(product, quantity) || !validPurchaseQty(product, nextQuantity)) {
        return toast(`Kelipatan 0,1 ${product.stockUnit}, maksimal ${max} ${product.stockUnit} di keranjang`, "error");
    }
    if (existing) existing.quantity = nextQuantity;
    else cart.push({ productId: Number(productId), quantity: Number(quantity) });
    if (!await Store.set("cart", cart)) return false;
    updateNavBadges();
    if (redirect) setFlash("Produk ditambahkan ke keranjang");
    else toast("Produk ditambahkan ke keranjang", "success");
    if (redirect) setTimeout(() => {
        if (pendingBuyerMutations) return;
        location.href = "../pembeli/cart.html";
    }, 350);
    return true;
}

function buyProductNow(productId, quantity) {
    if (pendingBuyerMutations) return toast("Tunggu hingga perubahan tersimpan", "error");
    const product = getProduct(productId);
    const max = maxPurchaseQty(product);
    if (!max) return toast("Produk sudah habis", "error");
    quantity ??= Math.min(1, max);
    if (!validPurchaseQty(product, quantity)) {
        return toast(`Kelipatan 0,1 ${product.stockUnit}, maksimal ${max} ${product.stockUnit}`, "error");
    }
    if (!Auth.requireBuyer()) return;
    location.href = `../pembeli/checkout.html?productId=${product.id}&quantity=${quantity}`;
}

const REPORT_REASONS = {
    product: [
        ["misleading_info", "Informasi produk menyesatkan"],
        ["bad_condition", "Produk rusak / tidak segar"],
        ["fake_photo", "Foto produk tidak sesuai"],
        ["unfair_price", "Harga tidak wajar"],
        ["prohibited_product", "Produk terlarang / tidak layak jual"],
        ["other_product", "Lainnya"]
    ],
    seller: [
        ["fraud", "Indikasi penipuan / tidak mengirim barang"],
        ["abusive_behavior", "Sikap kasar / pelanggaran etika"],
        ["fake_identity", "Identitas toko palsu"],
        ["spam", "Spam / promosi tidak sah"],
        ["policy_violation", "Pelanggaran kebijakan marketplace"],
        ["other_seller", "Lainnya"]
    ]
};

function reportStatusBadge(status) {
    const color = status === "Baru"
        ? "bg-rose-100 text-rose-700"
        : status === "Diproses"
            ? "bg-amber-100 text-amber-800"
            : status === "Selesai"
                ? "bg-emerald-50 text-emerald-700"
                : "bg-slate-100 text-slate-600";
    return `<span class="inline-flex whitespace-nowrap rounded-full px-3 py-1 text-xs font-bold ${color}">${escapeHTML(status)}</span>`;
}

function updateNavBadges() {
    document.querySelectorAll("[data-cart-count]").forEach(element => element.textContent = cartCount());
    document.querySelectorAll("[data-wishlist-count]").forEach(element => element.textContent = wishlistIds().length);
    const newReports = (Store.state.reports || []).filter(report => report.status === "Baru").length;
    const unreadNotifications = (Store.state.sellerNotifications || []).filter(item => !item.isRead).length;
    document.querySelectorAll("[data-report-count]").forEach(element => {
        element.textContent = newReports;
        element.classList.toggle("hidden", newReports === 0);
    });
    document.querySelectorAll("[data-notification-count]").forEach(element => {
        element.textContent = unreadNotifications;
        element.classList.toggle("hidden", unreadNotifications === 0);
    });
}

function renderReportModal(targetType, targetId, targetName) {
    if (!Auth.requireBuyer()) return;
    document.querySelector("#reportModal")?.remove();
    const isProduct = targetType === "product";
    const options = (REPORT_REASONS[targetType] || []).map(([code, label], index) => `
        <label class="flex cursor-pointer items-center gap-3 rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-slate-700 transition has-[:checked]:border-teal-600 has-[:checked]:bg-teal-50">
            <input type="radio" name="reasonCode" value="${code}" class="accent-teal-700" ${index === 0 ? "checked" : ""}>
            <span>${escapeHTML(label)}</span>
        </label>
    `).join("");
    document.body.insertAdjacentHTML("beforeend", `
        <div id="reportModal" class="fixed inset-0 z-[90] flex items-center justify-center bg-slate-900/50 px-4 py-8" role="dialog" aria-modal="true" aria-labelledby="reportModalTitle">
            <form id="reportForm" class="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
                <div class="flex items-start justify-between gap-4">
                    <div>
                        <h2 id="reportModalTitle" class="font-heading text-xl font-extrabold text-slate-900">Laporkan ${isProduct ? "produk" : "toko"}</h2>
                        <p class="mt-1 text-sm text-slate-500">${isProduct ? "Produk" : "Toko"}: <strong class="text-slate-800">${escapeHTML(targetName)}</strong></p>
                    </div>
                    <button type="button" id="reportModalClose" class="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50" aria-label="Tutup">${icon("x", 18)}</button>
                </div>
                <fieldset class="mt-5">
                    <legend class="text-xs font-bold uppercase tracking-wide text-slate-600">Pilih alasan laporan</legend>
                    <div class="mt-3 grid gap-2">${options}</div>
                </fieldset>
                <label class="mt-5 block text-xs font-bold text-slate-600">Keterangan tambahan <span class="font-normal text-slate-400">(wajib jika memilih Lainnya)</span>
                    <textarea id="reportDetail" name="detail" rows="3" maxlength="1000" placeholder="Jelaskan masalah yang Anda temukan..." class="mt-1 block w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-normal text-slate-800"></textarea>
                </label>
                <div class="mt-6 flex justify-end gap-2">
                    <button type="button" id="reportCancel" class="rounded-lg border border-slate-200 px-4 py-2 text-sm font-bold text-slate-600 transition hover:bg-slate-50">Batal</button>
                    <button type="submit" id="reportSubmit" class="rounded-lg bg-teal-700 px-4 py-2 text-sm font-bold text-white transition hover:bg-teal-800">Kirim Laporan</button>
                </div>
            </form>
        </div>
    `);
    const modal = document.querySelector("#reportModal");
    const form = document.querySelector("#reportForm");
    const detail = document.querySelector("#reportDetail");
    const submit = document.querySelector("#reportSubmit");
    const close = () => modal.remove();
    document.querySelector("#reportModalClose").addEventListener("click", close);
    document.querySelector("#reportCancel").addEventListener("click", close);
    modal.addEventListener("click", event => {
        if (event.target === modal) close();
    });
    form.addEventListener("submit", async event => {
        event.preventDefault();
        const reasonCode = form.querySelector('input[name="reasonCode"]:checked')?.value || "";
        const description = detail.value.trim();
        if (reasonCode.startsWith("other_") && !description) {
            return toast("Keterangan wajib diisi untuk alasan Lainnya", "error");
        }
        submit.disabled = true;
        try {
            let response;
            try {
                response = await fetch("../api/reports.php", {
                    method: "POST",
                    credentials: "same-origin",
                    headers: { "Content-Type": "application/json", "X-CSRF-Token": Store.csrfToken },
                    body: JSON.stringify({ action: "create", targetType, targetId: Number(targetId), reasonCode, detail: description })
                });
            } catch (_) {
                throw new Error("Layanan tidak dapat dihubungi. Periksa koneksi dan coba lagi.");
            }
            const result = await parseJsonResponse(response);
            if (!response.ok) throw new Error(result.error || "Laporan tidak dapat dikirim.");
            await Store.refresh();
            close();
            toast("Laporan terkirim ke admin. Terima kasih atas laporannya.");
        } catch (error) {
            toast(error.message || "Laporan tidak dapat dikirim.", "error");
        } finally {
            submit.disabled = false;
        }
    });
    if (window.lucide) lucide.createIcons();
}

const TOAST_TYPES = {
    success: { icon: "check-circle", role: "status", live: "polite", className: "toast-success" },
    error: { icon: "alert-circle", role: "alert", live: "assertive", className: "toast-error" },
    info: { icon: "info", role: "status", live: "polite", className: "toast-info" }
};
// Legacy callers pass Lucide icon names as the second argument; map them to explicit types.
const LEGACY_TOAST_ICONS = {
    "check-circle": "success", "success": "success", "check": "success",
    "alert-circle": "error", "x-circle": "error",
    "info": "info"
};

function toast(message, type = "success", duration = 2600) {
    const resolved = LEGACY_TOAST_ICONS[type] || (TOAST_TYPES[type] ? type : "success");
    const config = TOAST_TYPES[resolved];
    let stack = document.querySelector(".toast-stack");
    if (!stack) {
        stack = document.createElement("div");
        stack.className = "toast-stack";
        stack.setAttribute("aria-live", "polite");
        document.body.appendChild(stack);
    }
    while (stack.children.length >= 3) stack.firstElementChild.remove();
    const element = document.createElement("div");
    element.className = `toast flex max-w-sm items-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold text-white opacity-0 shadow-xl transition-all duration-300 -translate-y-8 ${config.className}`;
    element.innerHTML = icon(config.icon, 17);
    const label = document.createElement("span");
    label.textContent = message;
    element.append(label);
    element.setAttribute("role", config.role);
    element.setAttribute("aria-live", config.live);
    stack.appendChild(element);
    const reveal = () => {
        element.classList.remove("-translate-y-8", "opacity-0");
        element.classList.add("translate-y-0", "opacity-100");
    };
    if (typeof requestAnimationFrame === "function") requestAnimationFrame(reveal);
    else reveal();
    element.timer = setTimeout(() => {
        element.classList.remove("translate-y-0", "opacity-100");
        element.classList.add("-translate-y-8", "opacity-0");
        setTimeout(() => element.remove(), 320);
    }, duration);
    if (window.lucide) lucide.createIcons();
}

const FLASH_KEY = "akuAnakNelayan.flash";

function setFlash(message, type = "success") {
    try {
        sessionStorage.setItem(FLASH_KEY, JSON.stringify({ message, type, expiresAt: Date.now() + 60000 }));
    } catch (_) {
        // Private browsing may block sessionStorage; the inline form message still shows.
    }
}

function showFlash() {
    try {
        const raw = sessionStorage.getItem(FLASH_KEY);
        if (!raw) return;
        sessionStorage.removeItem(FLASH_KEY);
        const flash = JSON.parse(raw);
        if (flash?.message && (!flash.expiresAt || Date.now() <= flash.expiresAt)) {
            toast(flash.message, flash.type === "error" ? "error" : "success", 4500);
        }
    } catch (_) {
        // Ignore malformed or unavailable flash messages.
    }
}

const setAuthFlash = setFlash;
const showAuthFlash = showFlash;

function roleLabel(role) {
    return ({ buyer: "Pembeli", seller: "Penjual", admin: "Admin" })[role] || "Pengguna";
}

function userAvatar(user, size = 32) {
    const name = String(user?.name || "Pengguna").trim();
    const image = String(user?.profileImage || "");
    const safeImage = /^(https?:\/\/|\/|data:image\/)/i.test(image) ? image : "";
    const dimensions = `width:${size}px;height:${size}px`;
    if (safeImage) {
        return `<img class="shrink-0 rounded-full border border-slate-200 object-cover" style="${dimensions}" src="${escapeHTML(safeImage)}" alt="${escapeHTML(name)}" onerror="resetProductImage(this)">`;
    }
    const initial = escapeHTML((name.charAt(0) || "?").toUpperCase());
    return `<span class="grid shrink-0 place-items-center rounded-full bg-teal-700 text-xs font-extrabold text-white" style="${dimensions}" aria-hidden="true">${initial}</span>`;
}

function userProfileChip(user, href, title = "") {
    const label = roleLabel(user?.role);
    const tooltip = escapeHTML(title || `${user?.name || "Pengguna"} — ${label}`);
    return `<a class="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-slate-200 bg-slate-50 transition hover:border-teal-600 hover:ring-2 hover:ring-teal-100" href="${href}" title="${tooltip}" aria-label="Profil ${tooltip}">
        ${userAvatar(user, 34)}
    </a>`;
}

function renderNavbar(active = "") {
    const current = Auth.current();
    const isAdmin = current?.role === "admin";
    const isSeller = current?.role === "seller";
    const activeClasses = "text-teal-700 after:absolute after:-bottom-7 after:left-0 after:h-0.5 after:w-full after:bg-teal-600";
    const navItems = isAdmin ? [
        ["admin-dashboard", "Dasbor Admin", "../admin/admin-dashboard.html"],
        ["admin-users", "Pengguna", "../admin/admin-users.html"],
        ["products", "Katalog", "../pembeli/products.html"]
    ] : isSeller ? [
        ["seller-dashboard", "Dasbor", "../seller/seller-dashboard.html"],
        ["seller-products", "Produk", "../seller/seller-products.html"],
        ["seller-orders", "Transaksi", "../seller/seller-orders.html"]
    ] : [
        ["home", "Beranda", "../pembeli/index.html"],
        ["products", "Produk", "../pembeli/products.html"],
        ["orders", "Pesanan", "../pembeli/orders.html"],
        ["wishlist", "Favorit", "../pembeli/wishlist.html"]
    ];
    const navLinks = navItems.map(([key, label, href]) => `
        <a class="relative text-sm font-semibold transition hover:text-teal-700 ${active === key ? activeClasses : "text-slate-600"}" href="${href}">${label}</a>
    `).join("");
    const actions = current
        ? userProfileChip(current, isAdmin ? "../admin/admin-dashboard.html" : isSeller ? "../seller/seller-profile.html" : "../pembeli/profile.html")
        : `<a class="hidden rounded-lg bg-teal-700 px-4 py-2 text-sm font-bold text-white transition hover:bg-teal-800 sm:inline-flex" href="../pembeli/login.html">Masuk</a>`;

    document.body.insertAdjacentHTML("afterbegin", `
        <header class="sticky top-0 z-50 border-b border-slate-200 bg-white/95 backdrop-blur">
            <div class="mx-auto flex h-[72px] max-w-7xl items-center gap-2 px-4 sm:gap-6 sm:px-6 lg:px-8">
                <a class="flex shrink-0 items-center gap-3 text-slate-900" href="../pembeli/index.html">
                    <img class="w-36 sm:w-44" src="../assets/images/logo.png" width="860" height="278" alt="AkuAnakNelayan">
                </a>
                <nav id="navLinks" class="absolute left-0 right-0 top-[72px] hidden flex-col gap-5 border-b border-slate-200 bg-white p-5 shadow-lg md:static md:ml-auto md:flex md:flex-row md:items-center md:border-0 md:bg-transparent md:p-0 md:shadow-none">${navLinks}</nav>
                <div class="ml-auto flex items-center gap-2 md:ml-0">
                    ${isSeller || isAdmin ? "" : `<a class="relative hidden h-10 w-10 place-items-center rounded-lg border border-slate-200 text-slate-700 transition hover:border-teal-600 hover:text-teal-700 sm:grid" href="../pembeli/wishlist.html" title="Favorit">
                        ${icon("heart", 18)}<span class="absolute -right-1.5 -top-1.5 grid h-[18px] min-w-[18px] place-items-center rounded-full border-2 border-white bg-rose-600 px-1 text-[10px] font-bold text-white" data-wishlist-count>0</span>
                    </a>`}
                    ${isSeller || isAdmin ? "" : `<a class="relative grid h-10 w-10 place-items-center rounded-lg border border-slate-200 text-slate-700 transition hover:border-teal-600 hover:text-teal-700" href="../pembeli/cart.html" title="Keranjang">
                        ${icon("shopping-cart", 18)}<span class="absolute -right-1.5 -top-1.5 grid h-[18px] min-w-[18px] place-items-center rounded-full border-2 border-white bg-rose-600 px-1 text-[10px] font-bold text-white" data-cart-count>0</span>
                    </a>`}
                    ${actions}
                    <button class="grid h-10 w-10 place-items-center rounded-lg border border-slate-200 text-slate-700 md:hidden" id="mobileToggle" aria-label="Buka menu">${icon("menu", 20)}</button>
                </div>
            </div>
        </header>
    `);

    updateNavBadges();
    // Click handling toggles the mobile navigation sidebar.
    document.querySelector("#mobileToggle")?.addEventListener("click", () => {
        const navLinks = document.querySelector("#navLinks");
        const isOpen = navLinks.classList.contains("hidden");
        navLinks.classList.toggle("hidden", !isOpen);
        navLinks.classList.toggle("flex", isOpen);
    });
    if (window.lucide) lucide.createIcons();
}

function renderSellerNavbar(active = "") {
    const seller = Auth.currentSeller();
    const currentUser = Auth.current();
    const sellerUser = {
        ...(currentUser || {}),
        name: currentUser?.name || seller?.ownerName || "Penjual",
        role: "seller",
        profileImage: seller?.image || currentUser?.profileImage || ""
    };
    const navItems = [
        ["seller-dashboard", "Dasbor", "../seller/seller-dashboard.html", "layout-dashboard"],
        ["seller-products", "Produk", "../seller/seller-products.html", "package"],
        ["seller-orders", "Transaksi", "../seller/seller-orders.html", "receipt-text"],
        ["seller-reports", "Laporan", "../seller/seller-reports.html", "chart-column"],
        ["seller-notifications", "Notifikasi", "../seller/seller-notifications.html", "bell"],
        ["seller-profile", "Profil Toko", "../seller/seller-profile.html", "store"]
    ];
    const links = navItems.map(([key, label, href, iconName]) => `
        <a class="seller-nav-link flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${key === active ? "bg-teal-50 text-teal-800 ring-1 ring-teal-100" : "text-slate-600 hover:bg-slate-50 hover:text-teal-700"}" href="${href}">
            ${icon(iconName, 18)}
            <span>${label}</span>
            ${key === "seller-notifications" ? `<span class="ml-auto hidden h-[18px] min-w-[18px] grid place-items-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white" data-notification-count>0</span>` : ""}
        </a>
    `).join("");

    document.body.classList.add("seller-layout");

    document.body.insertAdjacentHTML("afterbegin", `
        <header class="sticky top-0 z-50 border-b border-slate-200 bg-white/95 backdrop-blur">
            <div class="flex min-h-[72px] w-full items-center gap-3 px-4 py-3 sm:px-6 lg:px-8">
                <button id="sellerSidebarToggle" class="grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-slate-200 text-slate-700 transition hover:border-teal-700 hover:text-teal-700 lg:hidden" aria-label="Buka menu penjual" aria-expanded="false" aria-controls="sellerSidebar">
                    ${icon("menu", 20)}
                </button>
                <a class="flex min-w-0 items-center gap-3 text-slate-900" href="../seller/seller-dashboard.html">
                    <img class="min-w-0 w-36" src="../assets/images/logo.png" width="860" height="278" alt="AkuAnakNelayan">
                    <small class="hidden rounded-md bg-cyan-50 px-2 py-1 text-xs font-bold text-cyan-800 sm:block">Penjual</small>
                </a>
                <div class="ml-auto flex shrink-0 items-center gap-2">
                    ${userProfileChip(sellerUser, "../seller/seller-profile.html", `${sellerUser.name}${seller?.shopName ? ` — ${seller.shopName}` : ""}`)}
                    <a class="hidden rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 transition hover:border-teal-700 hover:text-teal-700 sm:block" href="../pembeli/index.html">Lihat marketplace</a>
                    <button class="rounded-lg px-3 py-2 text-xs font-bold text-slate-500 transition hover:bg-slate-100 hover:text-slate-900" id="sellerLogout">Keluar</button>
                </div>
            </div>
        </header>
        <div id="sellerShell" class="flex w-full flex-1">
            <aside id="sellerSidebar" class="fixed bottom-0 left-0 top-[73px] z-40 hidden w-72 max-w-full overflow-y-auto overscroll-contain border-r border-slate-200 bg-white px-4 py-5 shadow-xl lg:sticky lg:bottom-auto lg:block lg:h-[calc(100vh-73px)] lg:w-64 lg:shrink-0 lg:shadow-none">
                <div class="mb-4 flex items-center justify-between px-1 lg:hidden">
                    <p class="text-xs font-bold uppercase tracking-[.16em] text-slate-400">Navigasi penjual</p>
                    <button id="sellerSidebarClose" class="grid h-9 w-9 place-items-center rounded-lg border border-slate-200 text-slate-500" aria-label="Tutup menu">${icon("x", 18)}</button>
                </div>
                <div class="mb-5 hidden px-2 lg:block">
                    <p class="text-[11px] font-bold uppercase tracking-[.16em] text-slate-400">Menu penjual</p>
                    <p class="mt-2 text-sm font-semibold text-slate-800">${escapeHTML(seller?.shopName || sellerUser.name || "Toko")}</p>
                    <p class="mt-0.5 text-xs text-slate-500">Kelola toko Anda</p>
                </div>
                <nav class="grid gap-1">
                    <a class="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-teal-700 sm:hidden" href="../pembeli/index.html">${icon("store", 18)} Lihat marketplace</a>
                    ${links}
                </nav>
            </aside>
            <div id="sellerSidebarOverlay" class="fixed inset-0 z-30 hidden bg-slate-900/40 lg:hidden"></div>
            <div id="sellerMainSlot" class="min-w-0 flex-1 px-4 pb-8 sm:px-6 lg:px-8"></div>
        </div>
    `);

    const main = document.querySelector("main");
    const slot = document.querySelector("#sellerMainSlot");
    if (main && slot) {
        main.className = main.className
            .replace(/\bmx-auto\b/g, "")
            .replace(/\bmax-w-[^\s]+/g, "")
            .replace(/\bpx-4\b/g, "")
            .replace(/\bsm:px-6\b/g, "")
            .replace(/\blg:px-8\b/g, "")
            .replace(/\s+/g, " ")
            .trim();
        main.classList.add("w-full", "min-w-0");
        slot.appendChild(main);
    }

    const sidebar = document.querySelector("#sellerSidebar");
    const overlay = document.querySelector("#sellerSidebarOverlay");
    const toggle = document.querySelector("#sellerSidebarToggle");
    const closeSidebar = () => {
        sidebar?.classList.add("hidden");
        overlay?.classList.add("hidden");
        toggle?.setAttribute("aria-expanded", "false");
        document.body.classList.remove("overflow-hidden");
    };
    const openSidebar = () => {
        sidebar?.classList.remove("hidden");
        overlay?.classList.remove("hidden");
        toggle?.setAttribute("aria-expanded", "true");
        document.body.classList.add("overflow-hidden");
    };

    toggle?.addEventListener("click", () => {
        const isOpen = toggle.getAttribute("aria-expanded") === "true";
        if (isOpen) closeSidebar();
        else openSidebar();
    });
    document.querySelector("#sellerSidebarClose")?.addEventListener("click", closeSidebar);
    overlay?.addEventListener("click", closeSidebar);
    sidebar?.querySelectorAll("a").forEach(link => link.addEventListener("click", () => {
        if (window.innerWidth < 1024) closeSidebar();
    }));
    window.addEventListener("resize", () => {
        if (window.innerWidth >= 1024) {
            overlay?.classList.add("hidden");
            document.body.classList.remove("overflow-hidden");
            toggle?.setAttribute("aria-expanded", "false");
            sidebar?.classList.remove("hidden");
        } else if (toggle?.getAttribute("aria-expanded") !== "true") {
            sidebar?.classList.add("hidden");
        }
    });

    document.querySelector("#sellerLogout").addEventListener("click", () => Auth.logout());
    updateNavBadges();
    if (window.lucide) lucide.createIcons();
}

function statusBadge(status) {
    const color = status === "Dibatalkan"
        ? "bg-rose-100 text-rose-700"
        : status === "Belum Dibayar"
            ? "bg-amber-100 text-amber-800"
            : status === "Selesai"
                ? "bg-emerald-50 text-emerald-700"
                : "bg-teal-50 text-teal-700";
    return `<span class="inline-flex whitespace-nowrap rounded-full px-3 py-1 text-xs font-bold ${color}">${escapeHTML(status)}</span>`;
}

function renderAdminNavbar(active = "") {
    const admin = Auth.current();
    const navItems = [
        ["admin-dashboard", "Dasbor", "../admin/admin-dashboard.html", "layout-dashboard"],
        ["admin-users", "Pengguna", "../admin/admin-users.html", "users"],
        ["admin-sellers", "Penjual", "../admin/admin-sellers.html", "store"],
        ["admin-products", "Produk", "../admin/admin-products.html", "package"],
        ["admin-orders", "Transaksi", "../admin/admin-orders.html", "receipt-text"],
        ["admin-reviews", "Ulasan", "../admin/admin-reviews.html", "star"],
        ["admin-complaints", "Moderasi Laporan", "../admin/admin-complaints.html", "flag"],
        ["admin-reports", "Laporan", "../admin/admin-reports.html", "chart-column"],
        ["admin-categories", "Kategori", "../admin/admin-categories.html", "tags"],
        ["admin-content", "Konten", "../admin/admin-content.html", "file-text"],
        ["admin-settings", "Pengaturan", "../admin/admin-settings.html", "settings"]
    ];
    const links = navItems.map(([key, label, href, iconName]) => `
        <a class="admin-nav-link flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${key === active ? "bg-teal-50 text-teal-800 ring-1 ring-teal-100" : "text-slate-600 hover:bg-slate-50 hover:text-teal-700"}" href="${href}">
            ${icon(iconName, 18)}
            <span>${label}</span>
            ${key === "admin-complaints" ? `<span class="ml-auto hidden h-[18px] min-w-[18px] grid place-items-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white" data-report-count>0</span>` : ""}
        </a>
    `).join("");

    document.body.classList.add("admin-layout");

    document.body.insertAdjacentHTML("afterbegin", `
        <header class="sticky top-0 z-50 border-b border-slate-200 bg-white/95 backdrop-blur">
            <div class="flex min-h-[72px] w-full items-center gap-3 px-4 py-3 sm:px-6 lg:px-8">
                <button id="adminSidebarToggle" class="grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-slate-200 text-slate-700 transition hover:border-teal-700 hover:text-teal-700 lg:hidden" aria-label="Buka menu admin" aria-expanded="false" aria-controls="adminSidebar">
                    ${icon("menu", 20)}
                </button>
                <a class="flex min-w-0 items-center gap-3 text-slate-900" href="../admin/admin-dashboard.html">
                    <img class="min-w-0 w-36" src="../assets/images/logo.png" width="860" height="278" alt="AkuAnakNelayan">
                    <small class="hidden rounded-md bg-cyan-50 px-2 py-1 text-xs font-bold text-cyan-800 sm:block">Admin</small>
                </a>
                <div class="ml-auto flex shrink-0 items-center gap-2">
                    ${userProfileChip(admin, "../admin/admin-settings.html")}
                    <a class="hidden rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 transition hover:border-teal-700 hover:text-teal-700 sm:block" href="../pembeli/index.html">Lihat marketplace</a>
                    <button class="rounded-lg px-3 py-2 text-xs font-bold text-slate-500 transition hover:bg-slate-100 hover:text-slate-900" id="adminLogout">Keluar</button>
                </div>
            </div>
        </header>
        <div id="adminShell" class="flex w-full flex-1">
            <aside id="adminSidebar" class="fixed bottom-0 left-0 top-[73px] z-40 hidden w-72 max-w-full overflow-y-auto overscroll-contain border-r border-slate-200 bg-white px-4 py-5 shadow-xl lg:sticky lg:bottom-auto lg:block lg:h-[calc(100vh-73px)] lg:w-64 lg:shrink-0 lg:shadow-none">
                <div class="mb-4 flex items-center justify-between px-1 lg:hidden">
                    <p class="text-xs font-bold uppercase tracking-[.16em] text-slate-400">Navigasi admin</p>
                    <button id="adminSidebarClose" class="grid h-9 w-9 place-items-center rounded-lg border border-slate-200 text-slate-500" aria-label="Tutup menu">${icon("x", 18)}</button>
                </div>
                <div class="mb-5 hidden px-2 lg:block">
                    <p class="text-[11px] font-bold uppercase tracking-[.16em] text-slate-400">Menu admin</p>
                    <p class="mt-2 text-sm font-semibold text-slate-800">${escapeHTML(admin?.name || "Administrator")}</p>
                    <p class="mt-0.5 text-xs text-slate-500">Kelola marketplace</p>
                </div>
                <nav class="grid gap-1">
                    <a class="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-teal-700 sm:hidden" href="../pembeli/index.html">${icon("store", 18)} Lihat marketplace</a>
                    ${links}
                </nav>
            </aside>
            <div id="adminSidebarOverlay" class="fixed inset-0 z-30 hidden bg-slate-900/40 lg:hidden"></div>
            <div id="adminMainSlot" class="min-w-0 flex-1 px-4 pb-8 sm:px-6 lg:px-8"></div>
        </div>
    `);

    const main = document.querySelector("main");
    const slot = document.querySelector("#adminMainSlot");
    if (main && slot) {
        main.className = main.className
            .replace(/\bmx-auto\b/g, "")
            .replace(/\bmax-w-[^\s]+/g, "")
            .replace(/\bpx-4\b/g, "")
            .replace(/\bsm:px-6\b/g, "")
            .replace(/\blg:px-8\b/g, "")
            .replace(/\s+/g, " ")
            .trim();
        main.classList.add("w-full", "min-w-0");
        slot.appendChild(main);
    }

    const sidebar = document.querySelector("#adminSidebar");
    const overlay = document.querySelector("#adminSidebarOverlay");
    const toggle = document.querySelector("#adminSidebarToggle");
    const closeSidebar = () => {
        sidebar?.classList.add("hidden");
        overlay?.classList.add("hidden");
        toggle?.setAttribute("aria-expanded", "false");
        document.body.classList.remove("overflow-hidden");
    };
    const openSidebar = () => {
        sidebar?.classList.remove("hidden");
        overlay?.classList.remove("hidden");
        toggle?.setAttribute("aria-expanded", "true");
        document.body.classList.add("overflow-hidden");
    };

    toggle?.addEventListener("click", () => {
        const isOpen = toggle.getAttribute("aria-expanded") === "true";
        if (isOpen) closeSidebar();
        else openSidebar();
    });
    document.querySelector("#adminSidebarClose")?.addEventListener("click", closeSidebar);
    overlay?.addEventListener("click", closeSidebar);
    sidebar?.querySelectorAll("a").forEach(link => link.addEventListener("click", () => {
        if (window.innerWidth < 1024) closeSidebar();
    }));
    window.addEventListener("resize", () => {
        if (window.innerWidth >= 1024) {
            overlay?.classList.add("hidden");
            document.body.classList.remove("overflow-hidden");
            toggle?.setAttribute("aria-expanded", "false");
            sidebar?.classList.remove("hidden");
        } else if (toggle?.getAttribute("aria-expanded") !== "true") {
            sidebar?.classList.add("hidden");
        }
    });

    document.querySelector("#adminLogout").addEventListener("click", () => Auth.logout());
    updateNavBadges();
    if (window.lucide) lucide.createIcons();
}

function renderFooter() {
    const adminLayout = document.body.classList.contains("admin-layout") || document.body.classList.contains("seller-layout");
    const footerHTML = `
        <footer class="mt-16 bg-slate-900 text-white ${adminLayout ? "w-full" : ""}">
            <div class="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-8">
                <div>
                    <a class="inline-block rounded-xl bg-white px-3 py-1" href="../pembeli/index.html">
                        <img class="w-40" src="../assets/images/logo.png" width="860" height="278" alt="AkuAnakNelayan">
                    </a>
                    <p class="mt-4 max-w-xs text-sm leading-6 text-slate-300">Marketplace hasil laut langsung dari nelayan Pangandaran.</p>
                </div>
                <div><h2 class="font-bold">Marketplace</h2><div class="mt-4 grid gap-2 text-sm text-slate-300"><a class="hover:text-white" href="../pembeli/products.html">Semua Produk</a><a class="hover:text-white" href="../pembeli/orders.html">Pesanan Saya</a><a class="hover:text-white" href="../pembeli/wishlist.html">Favorit</a></div></div>
                <div><h2 class="font-bold">Bantuan</h2><div class="mt-4 grid gap-2 text-sm text-slate-300"><a class="hover:text-white" href="../pembeli/content.html?page=help">Cara Belanja</a><a class="hover:text-white" href="../pembeli/content.html?page=contact">Hubungi Kami</a><a class="hover:text-white" href="../pembeli/content.html?page=shipping">Kebijakan Pengiriman</a><a class="hover:text-white" href="../pembeli/content.html?page=about">Tentang Kami</a><a class="hover:text-white" href="../pembeli/content.html?page=privacy">Kebijakan Privasi</a><a class="hover:text-white" href="../pembeli/content.html?page=terms">Syarat dan Ketentuan</a></div></div>
                <div><h2 class="font-bold">Kontak</h2><p class="mt-4 text-sm leading-6 text-slate-300">Pangandaran, Jawa Barat<br>+62 812-3456-7890<br>halo@lautpangandaran.id</p></div>
            </div>
            <div class="border-t border-white/10 py-4 text-center text-xs text-slate-400">&copy; 2026 AkuAnakNelayan. Semua hak dilindungi.</div>
        </footer>
    `;
    document.body.insertAdjacentHTML("beforeend", footerHTML);
    if (window.lucide) lucide.createIcons();
}

function productCard(product) {
    const seller = getSeller(product.sellerId);
    const isWishlisted = wishlistIds().includes(product.id);
    const soldOut = !maxPurchaseQty(product);
    // Product card buttons use inline onclick handlers for cart and wishlist actions.
    return `
        <article class="group overflow-hidden rounded-2xl border shadow-sm transition ${soldOut ? "border-slate-300 bg-slate-100" : "border-slate-200 bg-white hover:-translate-y-1 hover:shadow-lg"}">
            <div class="relative aspect-[4/3] overflow-hidden bg-slate-100">
                <a href="../pembeli/product-detail.html?id=${product.id}"><img class="h-full w-full object-cover transition duration-300 ${soldOut ? "grayscale opacity-60" : "group-hover:scale-105"}" src="${escapeHTML(productImageSrc(product.image))}" alt="${escapeHTML(product.name || "Produk")}" loading="lazy" onerror="resetProductImage(this)"></a>
                <button class="absolute right-3 top-3 grid h-10 w-10 place-items-center rounded-full bg-white text-slate-500 shadow transition hover:text-rose-600 ${isWishlisted ? "text-rose-600 fill-rose-600" : ""}" data-wishlist="${product.id}" aria-pressed="${isWishlisted}" onclick="toggleWishlist(${product.id})" aria-label="Favorit">${icon("heart", 18)}</button>
                <span class="absolute bottom-3 left-3 rounded-full ${soldOut ? "bg-slate-600" : "bg-slate-900/90"} px-3 py-1.5 text-xs font-bold text-white">${soldOut ? "Stok habis" : `${product.stock} ${product.stockUnit} tersedia`}</span>
            </div>
            <div class="p-4 ${soldOut ? "bg-slate-100" : "bg-white"}">
                <div class="flex items-center justify-between gap-2 text-xs"><span class="font-bold ${soldOut ? "text-slate-500" : "text-teal-700"}">${escapeHTML(product.freshness || "-")}</span><span class="text-slate-500">${formatDate(product.catchDate)}</span></div>
                <a class="mt-2 block font-heading text-base font-bold ${soldOut ? "text-slate-500" : "text-slate-900 hover:text-teal-700"}" href="../pembeli/product-detail.html?id=${product.id}">${escapeHTML(product.name || "Produk")}</a>
                <div class="mt-2 text-lg font-extrabold ${soldOut ? "text-slate-500" : "text-slate-900"}">${formatRupiah(product.price || 0)} <span class="text-xs font-medium text-slate-500">/${escapeHTML(product.stockUnit || "kg")}</span></div>
                <div class="mt-2 flex items-center gap-1 text-xs text-slate-500">${icon("map-pin", 13)} ${escapeHTML(seller?.location || "-")}</div>
                <div class="mt-4 flex items-center gap-1 border-t border-slate-200 pt-3 text-xs font-bold ${soldOut ? "text-slate-500" : "text-amber-600"}">${icon("star", 14)} ${product.rating ?? 0} <span class="ml-1 font-medium text-slate-500">${product.sold ?? 0} terjual</span></div>
                <div class="mt-3 grid grid-cols-2 gap-2">
                    <button class="inline-flex items-center justify-center gap-1.5 rounded-lg border px-2 py-2.5 text-xs font-bold transition ${soldOut ? "cursor-not-allowed border-slate-200 bg-slate-200 text-slate-400" : "border-slate-300 bg-white text-slate-700 hover:border-teal-700 hover:text-teal-700"}" onclick="addToCart(${product.id})" ${soldOut ? "disabled" : ""}>${icon("shopping-cart", 15)}Keranjang</button>
                    <button class="inline-flex items-center justify-center gap-1.5 rounded-lg px-2 py-2.5 text-xs font-bold text-white transition ${soldOut ? "cursor-not-allowed bg-slate-400" : "bg-teal-700 hover:bg-teal-800"}" onclick="buyProductNow(${product.id})" ${soldOut ? "disabled" : ""}>${icon("zap", 15)}Pesan</button>
                    <button class="col-span-2 inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold transition hover:border-rose-300 ${isWishlisted ? "text-rose-600" : "text-slate-600 hover:text-rose-600"}" data-wishlist="${product.id}" aria-pressed="${isWishlisted}" onclick="toggleWishlist(${product.id})">${icon("heart", 15)}<span>${isWishlisted ? WISHLIST_LABEL_REMOVE : WISHLIST_LABEL_ADD}</span></button>
                </div>
                <a class="mt-2 flex items-center justify-center gap-1 border-t border-slate-200 pt-3 text-sm font-bold ${soldOut ? "text-slate-500" : "text-teal-700 hover:text-teal-900"}" href="../pembeli/product-detail.html?id=${product.id}">Detail produk <span aria-hidden="true">&rarr;</span></a>
            </div>
        </article>`;
}
