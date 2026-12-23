if (sellerReady && sellerShop) {
    const id = new URLSearchParams(location.search).get("id");
    let order = getSellerOrders().find(item => item.id === id);
    const detail = document.querySelector("#sellerOrderDetail");
    const empty = document.querySelector("#sellerOrderEmpty");

    if (!order) {
        empty.classList.remove("hidden");
    } else {
        detail.classList.remove("hidden");
        const buyer = Store.get("users", DATA.users).find(user => user.id === order.userId);
        const items = sellerOrderItems(order);
        const nextStatus = {
            "Dikemas": "Dikirim",
            "Dikirim": "Dalam Perjalanan",
            "Dalam Perjalanan": "Selesai"
        };
        const historyLabels = {
            "Pesanan dibuat": "Pesanan dibuat",
            "Pembayaran dikonfirmasi": "Pembayaran dikonfirmasi",
            "Pembayaran COD diterima": "Pembayaran COD diterima",
            "Pesanan dikemas": "Pesanan dikemas",
            "Pesanan dikirim": "Pesanan dikirim",
            "Pesanan dalam perjalanan": "Pesanan dalam perjalanan",
            "Pesanan selesai": "Pesanan selesai",
            "Pesanan dibatalkan": "Pesanan dibatalkan",
            "Dibatalkan": "Pesanan dibatalkan"
        };

        function renderDetail() {
            document.querySelector("#sellerOrderHeading").textContent = `Transaksi ${order.id}`;
            document.querySelector("#sellerOrderStatus").innerHTML = sellerStatusBadge(order.status);
            document.querySelector("#sellerBuyer").textContent = buyer?.name || "Pembeli";
            document.querySelector("#sellerRecipient").textContent = order.recipientName || buyer?.name || "Tidak tersedia";
            document.querySelector("#sellerRecipientPhone").textContent = order.recipientPhone || buyer?.phone || "Tidak tersedia";
            document.querySelector("#sellerOrderDate").textContent = formatDate(order.createdAt);
            document.querySelector("#sellerOrderAddress").textContent = order.shippingAddress || "Alamat tidak tersedia";
            document.querySelector("#sellerPayment").textContent = order.paymentMethod || "Tidak tersedia";
            document.querySelector("#sellerOrderNote").textContent = order.note || "Tidak ada catatan.";
            document.querySelector("#sellerOrderSubtotal").textContent = formatRupiah(sellerOrderSubtotal(order));
            document.querySelector("#sellerOrderShipping").textContent = formatRupiah(order.shippingCost || 0);
            document.querySelector("#sellerOrderTotal").textContent = formatRupiah(order.total || sellerOrderSubtotal(order) + Number(order.shippingCost || 0));
            document.querySelector("#sellerOrderItems").innerHTML = items.map(item => {
                const product = Store.get("products", DATA.products).find(entry => entry.id === item.productId);
                return `<div class="flex items-center gap-3 py-3 first:pt-0"><img class="h-14 w-14 rounded-lg object-cover" src="${escapeHTML(product?.image || "")}" alt=""><div class="min-w-0 flex-1"><strong class="block text-sm text-slate-900">${escapeHTML(item.name)}</strong><span class="text-xs text-slate-500">${Number(item.quantity)} × ${formatRupiah(item.price)}</span></div><strong class="shrink-0 text-sm text-slate-900">${formatRupiah(item.subtotal || item.price * item.quantity)}</strong></div>`;
            }).join("");
            const history = order.history || [];
            document.querySelector("#sellerOrderHistory").innerHTML = history.length ? history.map((event, index) => {
                const label = historyLabels[event.status] || event.status;
                const cancelled = /dibatalkan/i.test(String(event.status || label));
                const isLast = index === history.length - 1;
                const stateClass = cancelled ? "is-cancelled" : "is-done";
                const currentClass = isLast && !cancelled ? " is-current" : "";
                return `
                <li class="tracking-step ${stateClass}${currentClass}">
                    <span class="tracking-marker">${icon(cancelled ? "x" : "check", 13)}</span>
                    <div class="min-w-0 pt-0.5">
                        <div class="flex flex-wrap items-center gap-2">
                            <strong class="text-sm font-bold ${cancelled ? "text-rose-700" : "text-slate-900"}">${escapeHTML(label)}</strong>
                            ${isLast && !cancelled ? `<span class="rounded-full bg-teal-50 px-2 py-0.5 text-[10px] font-bold text-teal-700">Status terbaru</span>` : ""}
                        </div>
                        <time class="mt-1 block text-xs text-slate-500">${formatDateTime(event.time)}</time>
                    </div>
                </li>`;
            }).join("") : `<li class="text-sm text-slate-500">Riwayat status belum tersedia.</li>`;

            const actions = document.querySelector("#sellerOrderActions");
            const canAdvance = sellerCanAdvance(order);
            const canCancel = ["Dikemas", "Dikirim", "Dalam Perjalanan"].includes(order.status);
            if (order.status === "Belum Dibayar") {
                actions.innerHTML = `<p class="rounded-lg bg-amber-50 p-3 text-xs leading-5 text-amber-900">Pesanan belum dibayar. Pesanan dapat diproses setelah pembayaran dikonfirmasi.</p>`;
            } else if (canAdvance || canCancel) {
                const codNote = order.paymentMethod === "COD" && order.paymentStatus !== "Dibayar"
                    ? `<p class="rounded-lg bg-amber-50 p-3 text-xs leading-5 text-amber-900">Tagihan COD dibayar pembeli kepada kurir saat pesanan diterima.</p>`
                    : "";
                const advanceButton = canAdvance
                    ? `<button id="advanceSellerOrder" class="rounded-lg bg-teal-700 px-4 py-3 text-sm font-bold text-white hover:bg-teal-800">Tandai ${nextStatus[order.status]}</button>`
                    : "";
                const cancelButton = canCancel
                    ? `<button id="cancelSellerOrder" class="rounded-lg border border-rose-200 px-4 py-3 text-sm font-bold text-rose-700 hover:bg-rose-50">Batalkan Pesanan</button>`
                    : "";
                actions.innerHTML = `${codNote}<div class="flex flex-wrap gap-3">${advanceButton}${cancelButton}</div>`;
            } else if (order.status === "Selesai") {
                actions.innerHTML = `<p class="rounded-lg bg-emerald-50 p-3 text-sm font-semibold text-emerald-800">Pesanan selesai.</p>`;
            } else {
                actions.innerHTML = `<p class="rounded-lg bg-rose-50 p-3 text-sm font-semibold text-rose-800">Pesanan dibatalkan dan tidak dapat diproses.</p>`;
            }
            // Click advances the generated action button by one order stage.
            document.querySelector("#advanceSellerOrder")?.addEventListener("click", advanceStatus);
            document.querySelector("#cancelSellerOrder")?.addEventListener("click", cancelOrder);
            if (window.lucide) lucide.createIcons();
        }

        async function advanceStatus(event) {
            const next = nextStatus[order.status];
            if (!next || !sellerCanAdvance(order)) return;
            const time = new Date().toISOString();
            const eventName = next === "Dalam Perjalanan" ? "Pesanan dalam perjalanan" : `Pesanan ${next.toLowerCase()}`;
            const updated = { ...order, status: next, history: [...(order.history || [])] };
            if (next === "Selesai" && order.paymentMethod === "COD" && order.paymentStatus !== "Dibayar") {
                updated.paymentStatus = "Dibayar";
                updated.paidAt = time;
                updated.history.push({ status: "Pembayaran COD diterima", time });
                updated.soldCounted = true;
            }
            updated.history.push({ status: eventName, time });
            event.currentTarget.disabled = true;
            if (await Store.saveOrder(updated)) {
                order = updated;
                toast("Status pesanan diperbarui");
            }
            renderDetail();
        }

        async function cancelOrder(event) {
            if (!["Dikemas", "Dikirim", "Dalam Perjalanan"].includes(order.status)) return;
            if (!window.confirm("Batalkan pesanan ini? Status akan berubah menjadi Dibatalkan.")) return;
            const updated = {
                ...order,
                status: "Dibatalkan",
                paymentStatus: "Dibatalkan",
                history: [...(order.history || []), { status: "Pesanan dibatalkan", time: new Date().toISOString() }]
            };
            event.currentTarget.disabled = true;
            if (await Store.saveOrder(updated)) {
                order = updated;
                toast("Pesanan dibatalkan");
            }
            renderDetail();
        }

        renderDetail();
    }
}
