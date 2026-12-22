const sellerReady = Auth.requireSeller();
const sellerUser = sellerReady ? Auth.current() : null;
const sellerShop = sellerReady ? Auth.currentSeller() : null;

if (sellerReady && sellerShop) {
    renderSellerNavbar(document.body.dataset.sellerActive || "");
    renderSellerStatusBanner(sellerShop);
    renderFooter();
}

function renderSellerStatusBanner(seller) {
    const notifications = Store.get("sellerNotifications", []);
    const unread = notifications.filter(item => !item.isRead).length;
    const suspended = Boolean(seller?.isSuspended);
    if (!suspended && unread === 0) return;
    const banner = suspended
        ? `<div class="border-b border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900 sm:px-6 lg:px-8"><div class="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2"><p><strong>Toko Anda sedang ditangguhkan.</strong> ${escapeHTML(seller.suspensionReason || "Hubungi administrator untuk informasi lebih lanjut.")} Produk toko tidak tampil di katalog pembeli dan pesanan baru tidak diterima.</p><a class="font-bold underline" href="../seller/seller-notifications.html">Lihat notifikasi</a></div></div>`
        : `<div class="border-b border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 sm:px-6 lg:px-8"><div class="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2"><p><strong>${unread} notifikasi laporan belum dibaca.</strong> Periksa tindak lanjut administrator pada laporan produk/toko Anda.</p><a class="font-bold underline" href="../seller/seller-notifications.html">Lihat notifikasi</a></div></div>`;
    const header = document.querySelector("header");
    if (header) header.insertAdjacentHTML("afterend", banner);
    else document.body.insertAdjacentHTML("afterbegin", banner);
}

const sellerStatusBadge = statusBadge;

function sellerOrderItems(order) {
    return order.products.filter(item => item.sellerId === sellerShop.id || (!item.sellerId && order.sellerId === sellerShop.id));
}

function sellerOrderSubtotal(order) {
    return sellerOrderItems(order).reduce((sum, item) => sum + Number(item.subtotal || item.price * item.quantity), 0);
}

function sellerOrderPaid(order) {
    if (order.paymentStatus) return order.paymentStatus === "Dibayar" && order.status !== "Dibatalkan";
    return order.status !== "Belum Dibayar" && order.status !== "Dibatalkan";
}

function sellerCanAdvance(order) {
    return ["Dikemas", "Dikirim", "Dalam Perjalanan"].includes(order.status);
}

function saveSellerOrder(order, message = "Status pesanan diperbarui") {
    const orders = Store.get("orders", []);
    const index = orders.findIndex(item => item.id === order.id);
    if (index < 0) return toast("Transaksi tidak ditemukan", "alert-circle");
    orders[index] = order;
    Store.set("orders", orders);
    toast(message);
}
