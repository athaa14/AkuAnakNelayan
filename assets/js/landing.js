// Landing page interactions: the shared navbar/footer, a signed-in greeting,
// live catalogue statistics and the newest catch.
renderNavbar("home");
renderFooter();

const landingUser = Auth.current();
const greeting = document.querySelector("#landingGreeting");
const primaryAction = document.querySelector("#landingPrimary");
const secondaryAction = document.querySelector("#landingSecondary");
const buyerRoleLogin = document.querySelector("#buyerRoleLogin");
const sellerRolePrimary = document.querySelector("#sellerRolePrimary");
const sellerRoleLogin = document.querySelector("#sellerRoleLogin");
const ctaTitle = document.querySelector("#landingCtaTitle");
const ctaText = document.querySelector("#landingCtaText");
const ctaPrimary = document.querySelector("#landingCtaPrimary");
const ctaSecondary = document.querySelector("#landingCtaSecondary");

if (landingUser) {
    const roleLabel = landingUser.role === "seller" ? "Penjual" : landingUser.role === "admin" ? "Admin" : "Pembeli";
    const initials = landingUser.name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map(word => word[0])
        .join("")
        .toUpperCase();
    greeting.classList.remove("hidden");
    greeting.classList.add("flex");
    greeting.innerHTML = `
        <span class="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-teal-500/15 text-sm font-extrabold text-teal-200">${escapeHTML(initials)}</span>
        <div class="min-w-0">
            <p class="text-[10px] font-bold uppercase tracking-[.16em] text-slate-400">Masuk sebagai</p>
            <p class="mt-0.5 flex flex-wrap items-center gap-2 text-sm font-bold text-white">
                <span class="truncate">${escapeHTML(landingUser.name)}</span>
                <span class="rounded-full bg-teal-500/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-teal-200">${roleLabel}</span>
            </p>
        </div>`;

    if (landingUser.role === "seller") {
        primaryAction.href = "seller/seller-dashboard.html";
        primaryAction.innerHTML = `${icon("layout-dashboard", 16)} Buka dasbor penjual`;
        secondaryAction.href = "pembeli/index.html";
        secondaryAction.innerHTML = `${icon("store", 16)} Lihat marketplace`;
        sellerRoleLogin.href = "seller/seller-dashboard.html";
        sellerRoleLogin.textContent = "Buka dasbor penjual";
        sellerRolePrimary.href = "seller/seller-products.html";
        sellerRolePrimary.textContent = "Kelola produk saya";
        buyerRoleLogin.href = "pembeli/products.html";
        buyerRoleLogin.textContent = "Jelajahi katalog";
        ctaTitle.textContent = "Kelola toko dan tangkapan Anda";
        ctaText.textContent = "Stok, transaksi, dan laporan penjualan tersedia di dasbor penjual.";
        ctaPrimary.href = "seller/seller-dashboard.html";
        ctaPrimary.textContent = "Buka dasbor";
        ctaSecondary.href = "pembeli/index.html";
        ctaSecondary.textContent = "Lihat marketplace";
    } else if (landingUser.role === "admin") {
        primaryAction.href = "admin/admin-dashboard.html";
        primaryAction.innerHTML = `${icon("shield-check", 16)} Buka dasbor admin`;
        secondaryAction.href = "pembeli/index.html";
        secondaryAction.innerHTML = `${icon("store", 16)} Lihat marketplace`;
        ctaTitle.textContent = "Pantau marketplace dari dasbor admin";
        ctaText.textContent = "Kelola pengguna, penjual, produk, transaksi, dan konten website.";
        ctaPrimary.href = "admin/admin-dashboard.html";
        ctaPrimary.textContent = "Buka dasbor admin";
        ctaSecondary.href = "pembeli/products.html";
        ctaSecondary.textContent = "Lihat katalog";
        buyerRoleLogin.href = "pembeli/products.html";
        buyerRoleLogin.textContent = "Jelajahi katalog";
    } else {
        primaryAction.href = "pembeli/products.html";
        primaryAction.innerHTML = `${icon("shopping-basket", 16)} Lanjut belanja`;
        secondaryAction.href = "pembeli/orders.html";
        secondaryAction.innerHTML = `${icon("package", 16)} Pesanan saya`;
        buyerRoleLogin.href = "pembeli/profile.html";
        buyerRoleLogin.textContent = "Profil saya";
        ctaTitle.textContent = "Lanjutkan belanja Anda";
        ctaText.textContent = "Keranjang, favorit, dan pesanan Anda tersimpan di akun ini.";
        ctaPrimary.href = "pembeli/products.html";
        ctaPrimary.textContent = "Lanjut belanja";
        ctaSecondary.href = "pembeli/orders.html";
        ctaSecondary.textContent = "Pesanan saya";
    }
}

const products = catalogProducts();
const sellers = Store.get("sellers", []);
const categories = Store.get("categories", []);

document.querySelector("#statProducts").textContent = products.length;
document.querySelector("#statSellers").textContent = sellers.length;
document.querySelector("#statCategories").textContent = categories.length;

const newest = [...products]
    .sort((a, b) => String(b.catchDate).localeCompare(String(a.catchDate)))
    .slice(0, 4);
document.querySelector("#landingProducts").innerHTML = newest.length
    ? newest.map(productCard).join("")
    : `<div class="col-span-full rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
            <h3 class="font-heading text-lg font-bold text-slate-900">Belum ada tangkapan yang tayang</h3>
            <p class="mt-2 text-sm text-slate-500">Produk baru akan muncul di sini setelah nelayan mengunggahnya.</p>
            <a class="mt-5 inline-flex rounded-lg bg-teal-700 px-5 py-3 font-bold text-white" href="pembeli/products.html">Lihat katalog</a>
        </div>`;

if (window.lucide) lucide.createIcons();
