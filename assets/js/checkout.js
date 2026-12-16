if (Auth.requireBuyer()) {
    renderNavbar("");
    renderFooter();

    const current = Auth.current();
    const cart = cartItems().map(item => ({ ...item, product: getProduct(item.productId) })).filter(item => item.product);
    const groups = new Map();
    cart.forEach(item => {
        const group = groups.get(item.product.sellerId) || [];
        group.push(item);
        groups.set(item.product.sellerId, group);
    });
    const shippingCostPerStore = Number(Store.get("siteSettings", DATA.siteSettings).shippingCostPerStore) || 10000;
    const shippingCost = groups.size * shippingCostPerStore;
    const subtotal = cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0);

    if (!cart.length) {
        document.querySelector("#checkoutEmpty").classList.remove("hidden");
        document.querySelector("#checkoutLayout").classList.add("hidden");
    } else {
        const form = document.querySelector("#checkoutForm");
        form.elements.name.value = current.name;
        form.elements.phone.value = current.phone;
        form.elements.address.value = current.address;
        document.querySelector("#checkoutLayout").classList.remove("hidden");
        document.querySelector("#checkoutItems").innerHTML = [...groups.entries()].map(([sellerId, items]) => {
            const seller = getSeller(sellerId);
            return `<div class="rounded-xl bg-slate-50 p-3"><strong class="mb-2 block text-xs text-slate-800">${escapeHTML(seller.shopName)}</strong>${items.map(item => `
                <div class="flex justify-between gap-3 py-1 text-sm"><span class="text-slate-600">${escapeHTML(item.product.name)} × ${item.quantity}</span><strong class="shrink-0 text-slate-900">${formatRupiah(item.product.price * item.quantity)}</strong></div>
            `).join("")}</div>`;
        }).join("");
        document.querySelector("#checkoutSubtotal").textContent = formatRupiah(subtotal);
        document.querySelector("#checkoutShipping").textContent = formatRupiah(shippingCost);
        document.querySelector("#checkoutTotal").textContent = formatRupiah(subtotal + shippingCost);
        document.querySelector("#checkoutShippingNote").textContent = `${groups.size} toko · ${formatRupiah(shippingCostPerStore)} per toko`;

        document.querySelector("#confirmOrder").addEventListener("click", async event => {
            if (!form.reportValidity()) return;
            const freshCart = cartItems();
            const data = new FormData(form);
            const paymentMethod = String(data.get("payment"));
            const button = event.currentTarget;
            button.disabled = true;
            try {
                const response = await fetch("../api/orders.php", {
                    method: "POST",
                    credentials: "same-origin",
                    headers: { "Content-Type": "application/json", "X-CSRF-Token": Store.csrfToken },
                    body: JSON.stringify({
                        items: freshCart.map(item => ({ productId: item.productId, quantity: item.quantity })),
                        shippingAddress: String(data.get("address")).trim(),
                        paymentMethod,
                        note: String(data.get("note") || "").trim()
                    })
                });
                const result = await response.json();
                if (!response.ok) throw new Error(result.error || "Pesanan tidak dapat dibuat.");
                Store.refresh();
                toast(paymentMethod === "COD" ? "Pesanan COD berhasil dibuat" : "Pesanan dibuat, lanjutkan pembayaran");
                location.href = paymentMethod === "COD"
                    ? `order-detail.html?id=${encodeURIComponent(result.orderIds[0])}`
                    : `payment.html?checkoutId=${encodeURIComponent(result.checkoutId)}`;
            } catch (error) {
                toast(error.message || "Pesanan tidak dapat dibuat. Coba kembali.", "alert-circle");
                button.disabled = false;
            }
        });
    }

    updateNavBadges();
    if (window.lucide) lucide.createIcons();
}
