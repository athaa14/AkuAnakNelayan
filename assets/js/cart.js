renderNavbar("cart");
renderFooter();

function renderCart() {
    const cart = cartItems();
    const entries = cart.map(item => ({ item, product: getProduct(item.productId) }));
    const valid = entries.filter(entry => entry.product);
    const missing = entries.filter(entry => !entry.product);
    let subtotal = 0;
    const sellerIds = new Set(valid.map(({ product }) => product.sellerId));
    const shippingCost = sellerIds.size * Math.max(0, Number(Store.get("siteSettings", DATA.siteSettings).shippingCostPerStore ?? 10000));
    const needsUpdate = missing.length > 0 || valid.some(({ item, product }) => !validPurchaseQty(product, item.quantity));
    const missingNotice = missing.length ? `<div class="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800"><p class="font-bold">Ada ${missing.length} produk yang sudah tidak tersedia.</p><div class="mt-3 grid gap-2">${missing.map(({ item }) => `<div class="flex items-center justify-between gap-3 rounded-lg bg-white/80 px-3 py-2"><span>Produk tidak tersedia (ID ${escapeHTML(item.productId)})</span><button class="rounded-lg px-2 py-1 text-xs font-bold text-rose-700 hover:bg-rose-100" onclick="removeCart(${Number(item.productId)})">Hapus</button></div>`).join("")}</div></div>` : "";
    const warning = needsUpdate ? `<div class="rounded-xl bg-amber-50 p-4 text-sm text-amber-900">${missing.length ? "" : "Stok berubah. Sesuaikan jumlah produk sebelum checkout. "}<button class="font-bold underline" onclick="adjustCartStock()">Sesuaikan keranjang</button></div>` : "";
    document.querySelector("#cartItems").innerHTML = missingNotice + warning + valid.map(({ item, product }) => {
        subtotal += productSubtotal(product, item.quantity);
        const available = validPurchaseQty(product, item.quantity);
        return `
            <article class="grid grid-cols-[76px_1fr] items-center gap-4 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm sm:grid-cols-[100px_1fr_auto] sm:p-4">
                <img class="h-[76px] w-[76px] rounded-xl object-cover sm:h-24 sm:w-24" src="${escapeHTML(productImageSrc(product.image))}" alt="${escapeHTML(product.name)}" onerror="resetProductImage(this)">
                <div><h2 class="font-heading font-bold text-slate-900">${escapeHTML(product.name)}</h2><p class="mt-1 text-sm font-bold text-teal-700">${formatRupiah(product.price)} <span class="font-normal text-slate-500">/${escapeHTML(product.stockUnit)}</span></p>
                    <p class="text-xs ${available ? "text-slate-500" : "text-rose-700"}">${maxPurchaseQty(product) ? `Stok: ${product.stock} ${escapeHTML(product.stockUnit)}` : "Produk sedang tidak tersedia"}</p>
                    <div class="mt-3 inline-flex h-9 items-center rounded-lg border border-slate-200">
                        <button class="h-full w-9 text-slate-600 hover:text-teal-700" onclick="changeCartQty(${product.id},-1)" aria-label="Kurangi jumlah">−</button><span class="px-2 text-center text-sm">${item.quantity} ${escapeHTML(product.stockUnit)}</span><button class="h-full w-9 text-slate-600 hover:text-teal-700" onclick="changeCartQty(${product.id},1)" aria-label="Tambah jumlah">+</button>
                    </div>
                </div>
                <div class="col-span-2 flex items-center justify-between border-t border-slate-100 pt-3 sm:col-span-1 sm:block sm:border-0 sm:pt-0 sm:text-right">
                    <strong class="text-slate-900">${formatRupiah(productSubtotal(product, item.quantity))}</strong>
                    <button class="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-bold text-rose-700 hover:bg-rose-50 sm:mt-3" onclick="removeCart(${product.id})">${icon("trash-2", 14)} Hapus</button>
                </div>
            </article>`;
    }).join("");

    document.querySelector("#cartLayout").classList.toggle("hidden", !cart.length);
    document.querySelector("#cartEmpty").classList.toggle("hidden", Boolean(cart.length));
    document.querySelector("#checkoutBtn").disabled = pendingBuyerMutations > 0 || needsUpdate || !cart.length;
    document.querySelector("#cartSubtotal").textContent = formatRupiah(subtotal);
    document.querySelector("#cartShipping").textContent = formatRupiah(shippingCost);
    document.querySelector("#cartTotal").textContent = formatRupiah(subtotal + shippingCost);
    updateNavBadges();
    if (window.lucide) lucide.createIcons();
}

function updateCart(change, successMessage) {
    return queueBuyerMutation(async () => {
        const cart = change(Store.draft("cart"));
        if (!cart || !await Store.set("cart", cart)) return false;
        if (successMessage) toast(successMessage);
        return true;
    });
}

function changeCartQty(id, delta) {
    return updateCart(cart => withChangedQuantity(cart, id, delta));
}

function withChangedQuantity(cart, id, delta) {
    const item = cart.find(entry => entry.productId === id);
    const product = getProduct(id);
    if (!item || !product) {
        toast("Produk ini sudah tidak tersedia. Hapus dari keranjang.", "error");
        return;
    }
    const next = (item.quantity * 10 + delta) / 10;
    if (!validPurchaseQty(product, next)) {
        return toast(`Kelipatan 0,1 ${product.stockUnit}, maksimal ${maxPurchaseQty(product)} ${product.stockUnit}`, "error");
    }
    item.quantity = next;
    return cart;
}

function adjustCartStock() {
    return updateCart(cart => {
        const adjusted = cart.map(item => {
            const product = getProduct(item.productId);
            if (!product) return null;
            const max = maxPurchaseQty(product);
            const normalized = Math.floor(Number(item.quantity) * 10) / 10;
            const quantity = Math.min(max, normalized);
            return quantity >= 0.1 ? { productId: item.productId, quantity } : null;
        }).filter(Boolean);
        const changed = adjusted.length !== cart.length || adjusted.some(item => {
            const original = cart.find(entry => entry.productId === item.productId);
            return !original || original.quantity !== item.quantity;
        });
        if (!changed) {
            toast("Keranjang sudah sesuai", "success");
            return;
        }
        return adjusted;
    }, "Keranjang disesuaikan");
}

function removeCart(id) {
    return updateCart(cart => {
        const remaining = cart.filter(item => item.productId !== id);
        if (remaining.length === cart.length) return;
        return remaining;
    }, "Produk dihapus");
}

document.querySelector("#checkoutBtn").addEventListener("click", event => {
    if (pendingBuyerMutations || event.currentTarget.disabled) return;
    if (Auth.requireBuyer()) location.href = "checkout.html";
});
renderCart();
