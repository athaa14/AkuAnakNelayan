if (Auth.requireBuyer()) {
    renderNavbar("orders");
    renderFooter();

    const currentUser = Auth.current();
    const params = new URLSearchParams(location.search);
    const checkoutId = params.get("checkoutId");
    const orderId = params.get("orderId");

    function checkoutOrders(orders) {
        return orders.filter(order =>
            order.userId === currentUser.id &&
            (checkoutId ? order.checkoutId === checkoutId : order.id === orderId) &&
            order.status !== "Dibatalkan"
        );
    }

    function isPaid(order) {
        if (order.paymentStatus) return order.paymentStatus === "Dibayar";
        return order.status !== "Belum Dibayar" && order.status !== "Dibatalkan";
    }

    const allOrders = Store.get("orders", makeDummyOrders());
    const selectedOrders = checkoutOrders(allOrders);
    if (!selectedOrders.length) {
        location.replace("orders.html");
    } else if (selectedOrders.some(order => order.paymentMethod === "COD")) {
        location.replace(`order-detail.html?id=${encodeURIComponent(selectedOrders[0].id)}`);
    } else {
        const method = selectedOrders[0].paymentMethod;
        const instructions = method === "Transfer Bank"
            ? "Ikuti langkah transfer pada layanan pembayaran yang digunakan. Dalam simulasi ini tidak ada rekening tujuan atau transfer sungguhan."
            : "Buka layanan e-wallet pilihan Anda dan ikuti instruksi pembayaran. Dalam simulasi ini tidak ada QR atau transaksi uang sungguhan.";

        document.querySelector("#paymentMethodName").textContent = method;
        document.querySelector("#paymentInstructions").textContent = instructions;

        function renderOrders(orders) {
            const total = orders.reduce((sum, order) => sum + Number(order.total || 0), 0);
            document.querySelector("#paymentOrders").innerHTML = orders.map(order => {
                const seller = getSeller(order.sellerId);
                return `<div class="py-4 first:pt-0"><div class="flex justify-between gap-4"><strong class="text-sm text-slate-900">${escapeHTML(seller?.shopName || "Toko")}</strong><span class="text-xs text-slate-500">${escapeHTML(order.id)}</span></div>${(order.products || []).map(item => `
                    <div class="mt-2 flex justify-between gap-4 text-sm"><span class="text-slate-600">${escapeHTML(item.name)} × ${Number(item.quantity)}</span><strong class="shrink-0 text-slate-800">${formatRupiah(item.subtotal || item.price * item.quantity)}</strong></div>
                `).join("")}<div class="mt-2 flex justify-between gap-4 text-xs text-slate-500"><span>Pengiriman</span><span>${formatRupiah(order.shippingCost || 0)}</span></div></div>`;
            }).join("");
            document.querySelector("#paymentTotal").textContent = formatRupiah(total);
            return total;
        }

        function showSuccess(orders, receiptCode, total) {
            document.querySelector("#paymentPending").classList.add("hidden");
            document.querySelector("#paymentSuccess").classList.remove("hidden");
            document.querySelector("#paymentReceiptCode").textContent = receiptCode;
            document.querySelector("#paymentSuccessTotal").textContent = formatRupiah(total);
            document.querySelector("#paymentOrderLink").href = `order-detail.html?id=${encodeURIComponent(orders[0].id)}`;
            if (window.lucide) lucide.createIcons();
        }

        const total = renderOrders(selectedOrders);
        const paidOrders = selectedOrders.filter(isPaid);
        if (paidOrders.length === selectedOrders.length) {
            showSuccess(selectedOrders, selectedOrders[0].receiptCode || "Belum tersedia", total);
        } else {
            document.querySelector("#simulatePayment").addEventListener("click", () => {
                const currentOrders = Store.get("orders", makeDummyOrders());
                const groupOrders = checkoutOrders(currentOrders);
                const unpaidOrders = groupOrders.filter(order => !isPaid(order));
                if (!unpaidOrders.length) {
                    if (groupOrders.length && groupOrders.every(isPaid)) {
                        showSuccess(groupOrders, groupOrders[0].receiptCode || "Belum tersedia", renderOrders(groupOrders));
                    } else {
                        toast("Pesanan tidak dapat dibayar. Periksa kembali status pesanan.", "alert-circle");
                    }
                    return;
                }

                if (unpaidOrders.some(order => order.paymentMethod === "COD")) {
                    toast("Metode COD dibayar saat pesanan diterima.", "alert-circle");
                    return;
                }

                const paidAt = new Date().toISOString();
                const receiptCode = groupOrders.find(order => order.receiptCode)?.receiptCode || `STR-${Date.now()}`;
                const amountPaid = groupOrders.reduce((sum, order) => sum + Number(order.total || 0), 0);
                const products = Store.get("products", DATA.products);
                unpaidOrders.forEach(order => {
                    order.status = "Dikemas";
                    order.paymentStatus = "Dibayar";
                    order.receiptCode = receiptCode;
                    order.checkoutTotal = amountPaid;
                    order.paidAt = paidAt;
                    order.history = [
                        ...(order.history || []),
                        { status: "Pembayaran dikonfirmasi", time: paidAt },
                        { status: "Pesanan dikemas", time: paidAt }
                    ];
                    if (!order.soldCounted) {
                        order.products.forEach(item => {
                            const product = products.find(entry => entry.id === Number(item.productId));
                            if (product) product.sold = Number(product.sold || 0) + Number(item.quantity || 0);
                        });
                        order.soldCounted = true;
                    }
                });
                Store.set("products", products);
                Store.set("orders", currentOrders);
                showSuccess(groupOrders, receiptCode, amountPaid);
                toast("Pembayaran simulasi berhasil");
            });
        }
    }

    updateNavBadges();
    if (window.lucide) lucide.createIcons();
}
