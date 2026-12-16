const adminReady = Auth.requireAdmin();
const adminUser = adminReady ? Auth.current() : null;

if (adminReady) {
    renderAdminNavbar(document.body.dataset.adminActive || "");
    renderFooter();
}

function adminPaid(order) {
    if (order.paymentStatus) return order.paymentStatus === "Dibayar" && order.status !== "Dibatalkan";
    return order.status !== "Belum Dibayar" && order.status !== "Dibatalkan";
}

function adminOrderRevenue(order) {
    return (order.products || []).reduce((sum, item) => sum + Number(item.subtotal || item.price * item.quantity), 0);
}

function adminFindUser(id) {
    return Store.get("users", DATA.users).find(user => user.id === id || String(user.id) === String(id));
}

function adminFindSeller(id) {
    if (id === null || id === undefined) return null;
    return Store.get("sellers", DATA.sellers).find(seller => seller.id === id || String(seller.id) === String(id));
}

function adminSellerName(id) {
    return adminFindSeller(id)?.shopName || "Toko tidak diketahui";
}

function adminProductName(id) {
    return Store.get("products", DATA.products).find(product => product.id === Number(id))?.name || "Produk dihapus";
}

function adminSaveOrder(order, message = "Pesanan diperbarui") {
    const orders = Store.get("orders", []);
    const index = orders.findIndex(item => item.id === order.id);
    if (index < 0) return toast("Pesanan tidak ditemukan", "alert-circle");
    orders[index] = order;
    Store.set("orders", orders);
    toast(message);
}
