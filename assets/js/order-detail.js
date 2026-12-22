if (Auth.requireBuyer()) {
    renderNavbar("orders");
    renderFooter();

    const id = new URLSearchParams(location.search).get("id");
    const orders = Store.get("orders", []);
    const buyer = Auth.current();
    let order = orders.find(item => item.id === id && item.userId === buyer.id);
    if (!order) {
        setFlash("Pesanan tidak ditemukan.", "error");
        location.replace("orders.html");
    } else {
    const isCod = order.paymentMethod === "COD";
    const stages = isCod
        ? ["Pesanan dibuat", "Pesanan dikemas", "Pesanan dikirim", "Pesanan dalam perjalanan", "Pesanan selesai"]
        : ["Pesanan dibuat", "Pembayaran dikonfirmasi", "Pesanan dikemas", "Pesanan dikirim", "Pesanan dalam perjalanan", "Pesanan selesai"];
    const statusStage = isCod
        ? { "Belum Dibayar": 0, "Dikemas": 1, "Dikirim": 2, "Dalam Perjalanan": 3, "Selesai": 4 }
        : { "Belum Dibayar": 0, "Dikemas": 2, "Dikirim": 3, "Dalam Perjalanan": 4, "Selesai": 5 };
    // order_history stores DB statuses for seller/admin transitions and labels for seeded/creation events.
    const stageHistoryStatuses = {
        "Pesanan dibuat": ["Pesanan dibuat"],
        "Pembayaran dikonfirmasi": ["Pembayaran dikonfirmasi"],
        "Pesanan dikemas": ["Pesanan dikemas", "Dikemas"],
        "Pesanan dikirim": ["Pesanan dikirim", "Dikirim"],
        "Pesanan dalam perjalanan": ["Pesanan dalam perjalanan", "Dalam Perjalanan"],
        "Pesanan selesai": ["Pesanan selesai", "Selesai"],
    };
    const cancelledStatuses = ["Dibatalkan", "Pesanan dibatalkan"];
    const reviewSubmitted = new Set(
        Store.get("reviews", DATA.reviews)
            .filter(review => String(review.userId) === String(buyer.id))
            .map(review => Number(review.productId))
    );

    function historyTimeFor(stage) {
        const statuses = stageHistoryStatuses[stage] || [stage];
        return order.history.find(entry => statuses.includes(entry.status))?.time || null;
    }

    function renderDetail() {
        const cancelled = order.status === "Dibatalkan";
        const completeThrough = statusStage[order.status] ?? -1;
        const status = document.querySelector("#orderStatus");
        status.textContent = order.status;
        status.className = `rounded-full px-3 py-1 text-xs font-bold ${cancelled ? "bg-rose-100 text-rose-700" : order.status === "Belum Dibayar" ? "bg-amber-100 text-amber-800" : "bg-teal-50 text-teal-700"}`;
        document.querySelector("#orderHeading").textContent = order.id;
        document.querySelector("#orderSubtotal").textContent = formatRupiah(order.subtotal);
        document.querySelector("#orderShipping").textContent = formatRupiah(order.shippingCost);
        document.querySelector("#orderTotal").textContent = formatRupiah(order.total);
        const recipient = `${order.recipientName || buyer.name || "-"} · ${order.recipientPhone || buyer.phone || "-"}`;
        document.querySelector("#orderRecipient").textContent = recipient;
        document.querySelector("#orderReceiptRecipient").textContent = recipient;
        document.querySelector("#orderAddress").textContent = order.shippingAddress;
        document.querySelector("#orderPayment").textContent = order.paymentMethod;
        const receipt = document.querySelector("#orderReceipt");
        const hasReceipt = Boolean(order.receiptCode) && order.status !== "Dibatalkan";
        receipt.classList.toggle("hidden", !hasReceipt);
        if (hasReceipt) {
            const amount = Number(order.checkoutTotal || order.total);
            document.querySelector("#orderReceiptCode").textContent = order.receiptCode;
            document.querySelector("#orderReceiptAmountLabel").textContent = isCod && order.paymentStatus !== "Dibayar"
                ? "Tagihan saat diterima"
                : "Nominal struk";
            document.querySelector("#orderReceiptAmount").textContent = formatRupiah(amount);
            document.querySelector("#orderReceiptMessage").textContent = isCod && order.paymentStatus !== "Dibayar"
                ? `Bayar ${formatRupiah(amount)} kepada kurir saat pesanan diterima.`
                : `Pembayaran berhasil sebesar ${formatRupiah(amount)}.`;
        }

        const currentIndex = stages.reduce((last, _, index) => index <= completeThrough ? index : last, -1);
        document.querySelector("#orderTimeline").innerHTML = cancelled
            ? `<li class="tracking-step is-cancelled"><span class="tracking-marker">${icon("x", 13)}</span><div class="min-w-0 pt-0.5"><strong class="block text-sm font-bold text-rose-700">Pesanan dibatalkan</strong><span class="mt-1 block text-xs text-slate-500">${formatDateTime(order.history.find(entry => cancelledStatuses.includes(entry.status))?.time || order.createdAt)}</span></div></li>`
            : stages.map((stage, index) => {
                const done = index <= completeThrough;
                const isCurrent = done && index === currentIndex;
                const time = historyTimeFor(stage);
                return `<li class="tracking-step ${done ? "is-done" : ""} ${isCurrent ? "is-current" : ""}">
                    <span class="tracking-marker">${done ? icon("check", 13) : ""}</span>
                    <div class="min-w-0 pt-0.5">
                        <div class="flex flex-wrap items-center gap-2">
                            <strong class="text-sm font-bold ${done ? "text-slate-900" : "text-slate-400"}">${stage}</strong>
                            ${isCurrent ? `<span class="rounded-full bg-teal-50 px-2 py-0.5 text-[10px] font-bold text-teal-700">Tahap saat ini</span>` : ""}
                        </div>
                        <span class="mt-1 block text-xs text-slate-500">${done ? `Waktu: ${formatDateTime(time || order.createdAt)}` : "Menunggu tahapan berikutnya"}</span>
                    </div>
                </li>`;
            }).join("");

        document.querySelector("#orderItems").innerHTML = order.products.map(item => `
            <div class="flex justify-between gap-4 py-3 text-sm"><span class="text-slate-600">${escapeHTML(item.name)} × ${item.quantity}</span><strong class="shrink-0 text-slate-900">${formatRupiah(item.subtotal)}</strong></div>
        `).join("");
        const reviewCard = document.querySelector("#reviewCard");
        reviewCard.classList.toggle("hidden", order.status !== "Selesai");
        if (order.status === "Selesai") {
            const multiProduct = order.products.length > 1;
            const reviewSelect = document.querySelector("#reviewProduct");
            const previousSelection = Number(reviewSelect.value);
            const available = order.products.filter(item => !reviewSubmitted.has(Number(item.productId)));
            document.querySelector("#reviewProductField").classList.toggle("hidden", !multiProduct);
            reviewSelect.innerHTML = order.products.map(item => {
                const productId = Number(item.productId);
                const submitted = reviewSubmitted.has(productId);
                return `<option value="${productId}" ${submitted ? "disabled" : ""}>${escapeHTML(item.name)}${submitted ? " (sudah diulas)" : ""}</option>`;
            }).join("");
            const nextProductId = available.find(item => Number(item.productId) === previousSelection)?.productId
                ?? available[0]?.productId
                ?? order.products[0]?.productId;
            if (nextProductId !== undefined) reviewSelect.value = String(nextProductId);
            const submitted = available.length === 0;
            document.querySelector("#reviewForm").classList.toggle("hidden", submitted);
            document.querySelector("#reviewSubmitted").classList.toggle("hidden", !submitted);
        }

        const actions = document.querySelector("#orderActions");
        actions.innerHTML = "";
        const awaitingPayment = order.status === "Belum Dibayar" && !isCod;
        const awaitingCod = isCod && order.paymentStatus !== "Dibayar" && order.status === "Dikemas";
        if (awaitingPayment) {
            actions.innerHTML = `<a class="rounded-lg bg-teal-700 px-4 py-3 text-center text-sm font-bold text-white hover:bg-teal-800" href="${order.checkoutId ? `payment.html?checkoutId=${encodeURIComponent(order.checkoutId)}` : `payment.html?orderId=${encodeURIComponent(order.id)}`}">Lanjutkan Pembayaran</a>`;
        }
        if (awaitingPayment || awaitingCod) {
            actions.insertAdjacentHTML("beforeend", `<button class="rounded-lg border border-rose-200 px-4 py-3 text-sm font-bold text-rose-700 hover:bg-rose-50" id="cancelOrder">Batalkan Pesanan</button>`);
            document.querySelector("#cancelOrder").addEventListener("click", cancelOrder);
        }
        if (window.lucide) lucide.createIcons();
    }

    async function cancelOrder(event) {
        const canCancel = order.status === "Belum Dibayar" || (isCod && order.status === "Dikemas" && order.paymentStatus !== "Dibayar");
        if (!canCancel) return;
        const updated = {
            ...order, status: "Dibatalkan", paymentStatus: "Dibatalkan",
            history: [...order.history, { status: "Dibatalkan", time: new Date().toISOString() }]
        };
        if (order.stockDeducted && !order.stockRestored) {
            updated.stockDeducted = false;
            updated.stockRestored = true;
        }
        event.currentTarget.disabled = true;
        if (await Store.saveOrder(updated)) {
            order = updated;
            toast("Pesanan dibatalkan");
        }
        renderDetail();
    }

    document.querySelector("#submitReview").addEventListener("click", async event => {
        const comment = document.querySelector("#reviewComment").value.trim();
        const productId = Number(document.querySelector("#reviewProduct").value);
        const reviewError = document.querySelector("#reviewError");
        const showReviewError = message => {
            reviewError.textContent = message;
            reviewError.classList.remove("hidden");
        };
        reviewError.classList.add("hidden");
        if (!productId) return showReviewError("Pilih produk yang ingin diulas.");
        if (reviewSubmitted.has(productId)) return showReviewError("Anda sudah mengirim ulasan untuk produk ini.");
        if (!comment) return showReviewError("Komentar tidak boleh kosong.");
        if (comment.length > 1000) return showReviewError("Komentar maksimal 1000 karakter.");
        const reviews = Store.get("reviews", DATA.reviews);
        // The reviews primary key is INT UNSIGNED; millisecond timestamps overflow it.
        const review = {
            id: crypto.getRandomValues(new Uint32Array(1))[0] || 1,
            productId,
            userName: buyer.name,
            rating: Number(document.querySelector("#reviewRating").value),
            comment,
            date: new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' }),
            image: null
        };
        const button = event.currentTarget;
        button.disabled = true;
        button.textContent = "Mengirim…";
        const saved = await Store.set("reviews", [...reviews, review], [review]);
        button.disabled = false;
        button.textContent = "Kirim Ulasan";
        if (!saved) return;
        reviewSubmitted.add(productId);
        try {
            await Store.refresh();
        } catch (_) {
            // Review is saved; keep the local confirmation even if refreshing the snapshot fails.
        }
        renderDetail();
        toast("Ulasan berhasil dikirim");
    });

    renderDetail();
    }
}
