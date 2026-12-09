if (Auth.requireBuyer()) {
    renderNavbar("orders");
    renderFooter();

    const id = new URLSearchParams(location.search).get("id");
    const orders = Store.get("orders", makeDummyOrders());
    const order = orders.find(item => item.id === id && item.userId === Auth.current().id);
    if (!order) {
        location.replace("orders.html");
    } else {
    const isCod = order.paymentMethod === "COD";
    const stages = isCod
        ? ["Pesanan dibuat", "Pesanan dikemas", "Pesanan dikirim", "Pesanan dalam perjalanan", "Pesanan selesai"]
        : ["Pesanan dibuat", "Pembayaran dikonfirmasi", "Pesanan dikemas", "Pesanan dikirim", "Pesanan dalam perjalanan", "Pesanan selesai"];
    const statusStage = isCod
        ? { "Belum Dibayar": 0, "Dikemas": 1, "Dikirim": 2, "Dalam Perjalanan": 3, "Selesai": 4 }
        : { "Belum Dibayar": 0, "Dikemas": 2, "Dikirim": 3, "Dalam Perjalanan": 4, "Selesai": 5 };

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

        document.querySelector("#orderTimeline").innerHTML = cancelled
            ? `<li class="flex gap-4"><span class="mt-1 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-rose-100 text-rose-700">${icon("x", 13)}</span><div><strong class="text-sm text-slate-900">Pesanan dibatalkan</strong><span class="mt-1 block text-xs text-slate-500">${formatDate(order.createdAt)}</span></div></li>`
            : stages.map((stage, index) => {
                const done = index <= completeThrough;
                const time = order.history.find(entry => entry.status === stage)?.time;
                return `<li class="flex gap-4"><span class="mt-1 h-4 w-4 shrink-0 rounded-full border-2 ${done ? "border-teal-700 bg-teal-700" : "border-slate-300 bg-white"}"></span><div><strong class="text-sm ${done ? "text-slate-900" : "text-slate-400"}">${stage}</strong><span class="mt-1 block text-xs text-slate-500">${done ? `Waktu: ${time ? formatDate(time) : formatDate(order.createdAt)}` : "Menunggu tahapan berikutnya"}</span></div></li>`;
            }).join("");

        document.querySelector("#orderItems").innerHTML = order.products.map(item => `
            <div class="flex justify-between gap-4 py-3 text-sm"><span class="text-slate-600">${escapeHTML(item.name)} × ${item.quantity}</span><strong class="shrink-0 text-slate-900">${formatRupiah(item.subtotal)}</strong></div>
        `).join("");
        document.querySelector("#reviewCard").classList.toggle("hidden", order.status !== "Selesai");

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

    function cancelOrder() {
        const canCancel = order.status === "Belum Dibayar" || (isCod && order.status === "Dikemas" && order.paymentStatus !== "Dibayar");
        if (!canCancel) return;
        const now = new Date().toISOString();
        order.status = "Dibatalkan";
        order.paymentStatus = "Dibatalkan";
        order.history.push({ status: "Pesanan dibatalkan", time: now });
        if (order.stockDeducted && !order.stockRestored) {
            const products = Store.get("products", DATA.products);
            order.products.forEach(item => {
                const product = products.find(entry => entry.id === item.productId);
                if (product) {
                    product.stock += item.quantity;
                    if (order.soldCounted) product.sold = Math.max(0, Number(product.sold || 0) - item.quantity);
                    product.isAvailable = product.stock > 0;
                }
            });
            Store.set("products", products);
            order.stockDeducted = false;
            order.stockRestored = true;
        }
        save();
        renderDetail();
        toast("Pesanan dibatalkan");
    }

    function save() {
        const allOrders = Store.get("orders", makeDummyOrders());
        const index = allOrders.findIndex(item => item.id === order.id);
        if (index >= 0) {
            allOrders[index] = order;
            if (order.checkoutId && order.paymentMethod !== "COD") {
                const activeCheckoutOrders = allOrders.filter(item => item.checkoutId === order.checkoutId && item.status !== "Dibatalkan");
                const checkoutTotal = activeCheckoutOrders.reduce((sum, item) => sum + Number(item.total || 0), 0);
                activeCheckoutOrders.forEach(item => { item.checkoutTotal = checkoutTotal; });
            }
            Store.set("orders", allOrders);
        }
    }

    document.querySelector("#submitReview").addEventListener("click", () => {
        const comment = document.querySelector("#reviewComment").value.trim();
        if (!comment) return toast("Komentar tidak boleh kosong", "alert-circle");
        const reviews = Store.get("reviews", DATA.reviews);
        reviews.push({
            id: Date.now(),
            productId: order.products[0].productId,
            userName: Auth.current().name,
            rating: Number(document.querySelector("#reviewRating").value),
            comment,
            date: new Date().toISOString().slice(0, 10),
            image: null
        });
        Store.set("reviews", reviews);
        toast("Ulasan berhasil dikirim");
    });

    renderDetail();
    }
}
