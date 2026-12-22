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

    const allOrders = Store.get("orders", []);
    const selectedOrders = checkoutOrders(allOrders);
    if (!selectedOrders.length) {
        setFlash("Pesanan tidak ditemukan atau telah dibatalkan.", "error");
        location.replace("orders.html");
    } else if (selectedOrders.some(order => order.paymentMethod === "COD")) {
        location.replace(`order-detail.html?id=${encodeURIComponent(selectedOrders[0].id)}`);
    } else {
        const method = selectedOrders[0].paymentMethod;
        const instructions = method === "Transfer Bank"
            ? "Selesaikan transfer melalui layanan bank pilihan Anda, lalu konfirmasi pembayaran di bawah ini."
            : "Buka layanan e-wallet pilihan Anda, selesaikan pembayaran, lalu konfirmasi di bawah ini.";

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
            const order = orders[0];
            document.querySelector("#paymentRecipient").textContent = `${order.recipientName || currentUser.name || "-"} · ${order.recipientPhone || currentUser.phone || "-"}`;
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
            document.querySelector("#confirmPayment").addEventListener("click", async event => {
                const currentOrders = Store.get("orders", []);
                const groupOrders = checkoutOrders(currentOrders);
                const unpaidOrders = groupOrders.filter(order => !isPaid(order));
                if (!unpaidOrders.length) {
                    if (groupOrders.length && groupOrders.every(isPaid)) {
                        showSuccess(groupOrders, groupOrders[0].receiptCode || "Belum tersedia", renderOrders(groupOrders));
                    } else {
                        toast("Pesanan tidak dapat dibayar. Periksa kembali status pesanan.", "error");
                    }
                    return;
                }

                if (unpaidOrders.some(order => order.paymentMethod === "COD")) {
                    toast("Metode COD dibayar saat pesanan diterima.", "info");
                    return;
                }

                const button = event.currentTarget;
                button.disabled = true;
                button.textContent = "Memproses…";
                let result;
                try {
                    let response;
                    try {
                        response = await fetch("../api/orders.php", {
                            method: "POST",
                            credentials: "same-origin",
                            headers: { "Content-Type": "application/json", "X-CSRF-Token": Store.csrfToken },
                            body: JSON.stringify({ action: "pay", checkoutId, orderId })
                        });
                    } catch (_) {
                        throw new Error("Layanan tidak dapat dihubungi. Periksa koneksi dan coba lagi.");
                    }
                    result = await parseJsonResponse(response);
                    if (!response.ok) throw new Error(result.error || "Pembayaran tidak dapat diproses.");
                } catch (error) {
                    toast(error.message || "Pembayaran gagal.", "error");
                    button.disabled = false;
                    button.textContent = "Konfirmasi Pembayaran";
                    return;
                }
                try {
                    await Store.refresh();
                } catch (_) {
                    // Payment is already confirmed on the server; keep the success state visible.
                }
                const paidGroup = checkoutOrders(Store.get("orders", []));
                const confirmedGroup = paidGroup.length ? paidGroup : unpaidOrders;
                showSuccess(confirmedGroup, result.receiptCode || confirmedGroup[0]?.receiptCode || "Belum tersedia", result.total || renderOrders(confirmedGroup));
                toast("Pembayaran berhasil");
            });
        }
    }

    updateNavBadges();
    if (window.lucide) lucide.createIcons();
}
