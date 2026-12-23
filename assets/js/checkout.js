if (Auth.requireBuyer()) {
    renderNavbar("");
    renderFooter();

    const current = Auth.current();
    const params = new URLSearchParams(location.search);
    const buyNow = params.has("productId") || params.has("quantity");
    if (buyNow) document.querySelector("#checkoutSource").textContent = "Beli langsung";
    const items = buyNow ? [{
        productId: Number(params.get("productId")),
        quantity: Number(params.get("quantity"))
    }] : cartItems();
    const selected = items.map(item => ({ ...item, product: getProduct(item.productId) }));
    const cart = selected.every(item => validPurchaseQty(item.product, item.quantity)) ? selected : [];
    const groups = new Map();
    cart.forEach(item => {
        const group = groups.get(item.product.sellerId) || [];
        group.push(item);
        groups.set(item.product.sellerId, group);
    });
    const shippingCostPerStore = Math.max(0, Number(Store.get("siteSettings", DATA.siteSettings).shippingCostPerStore ?? 10000));
    const shippingCost = groups.size * shippingCostPerStore;
    const subtotal = cart.reduce((sum, item) => sum + productSubtotal(item.product, item.quantity), 0);

    if (!cart.length) {
        const empty = document.querySelector("#checkoutEmpty");
        if (items.length) {
            empty.querySelector("h2").textContent = "Produk tidak tersedia atau jumlah tidak sesuai stok dan kelipatan 0,1.";
            if (!buyNow) {
                empty.querySelector("a").href = "cart.html";
                empty.querySelector("a").textContent = "Periksa Keranjang";
            }
        }
        empty.classList.remove("hidden");
        document.querySelector("#checkoutLayout").classList.add("hidden");
    } else {
        const form = document.querySelector("#checkoutForm");
        form.elements.name.value = current.name;
        form.elements.phone.value = current.phone;
        bindPhoneValidation(form.elements.phone);
        form.elements.address.value = current.address;
        document.querySelector("#checkoutLayout").classList.remove("hidden");
        document.querySelector("#checkoutItems").innerHTML = [...groups.entries()].map(([sellerId, items]) => {
            const seller = getSeller(sellerId);
            const shopName = seller?.shopName || "Toko";
            return `<div class="rounded-xl bg-slate-50 p-3"><strong class="mb-2 block text-xs text-slate-800">${escapeHTML(shopName)}</strong>${items.map(item => `
                <div class="flex justify-between gap-3 py-1 text-sm"><span class="text-slate-600">${escapeHTML(item.product.name)}<br>${formatRupiah(item.product.price)}/${escapeHTML(item.product.stockUnit)} × ${item.quantity} ${escapeHTML(item.product.stockUnit)}</span><strong class="shrink-0 text-slate-900">${formatRupiah(productSubtotal(item.product, item.quantity))}</strong></div>
            `).join("")}</div>`;
        }).join("");
        document.querySelector("#checkoutSubtotal").textContent = formatRupiah(subtotal);
        document.querySelector("#checkoutShipping").textContent = formatRupiah(shippingCost);
        document.querySelector("#checkoutTotal").textContent = formatRupiah(subtotal + shippingCost);
        document.querySelector("#checkoutShippingNote").textContent = `${groups.size} toko · ${formatRupiah(shippingCostPerStore)} per toko`;

        document.querySelector("#confirmOrder").addEventListener("click", async event => {
            if (!form.reportValidity()) return;
            const data = new FormData(form);
            const paymentMethod = String(data.get("payment"));
            const button = event.currentTarget;
            button.disabled = true;
            button.textContent = "Memproses…";
            try {
                let response;
                try {
                    response = await fetch("../api/orders.php", {
                        method: "POST",
                        credentials: "same-origin",
                        headers: { "Content-Type": "application/json", "X-CSRF-Token": Store.csrfToken },
                        body: JSON.stringify({
                            buyNow,
                            expectedTotal: subtotal + shippingCost,
                            items: cart.map(item => ({ productId: item.productId, quantity: item.quantity })),
                            recipientName: String(data.get("name")).trim(),
                            recipientPhone: String(data.get("phone")).trim(),
                            shippingAddress: String(data.get("address")).trim(),
                            paymentMethod,
                            note: String(data.get("note") || "").trim()
                        })
                    });
                } catch (_) {
                    throw new Error("Layanan tidak dapat dihubungi. Periksa koneksi dan coba lagi.");
                }
                const result = await parseJsonResponse(response);
                if (!response.ok) throw new Error(result.error || "Pesanan tidak dapat dibuat.");
                setFlash(paymentMethod === "COD" ? "Pesanan COD berhasil dibuat" : "Pesanan dibuat, lanjutkan pembayaran");
                button.textContent = "Mengalihkan…";
                location.href = paymentMethod === "COD"
                    ? `order-detail.html?id=${encodeURIComponent(result.orderIds[0])}`
                    : `payment.html?checkoutId=${encodeURIComponent(result.checkoutId)}`;
            } catch (error) {
                toast(error.message || "Pesanan tidak dapat dibuat. Coba kembali.", "error");
                button.disabled = false;
                button.textContent = "Konfirmasi Pesanan";
            }
        });
    }

    updateNavBadges();
    if (window.lucide) lucide.createIcons();
}
