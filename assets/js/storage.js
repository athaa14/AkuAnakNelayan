const Store={
  get(key,fallback){try{const value=localStorage.getItem(key);return value?JSON.parse(value):fallback}catch(_){return fallback}},
  set(key,value){localStorage.setItem(key,JSON.stringify(value))},
  init(){
    if(!localStorage.getItem("products") || !localStorage.getItem("orders")) this.reset(false);
    const products=this.get("products",DATA.products);
    let updated=false;
    const refreshed=products.map(product=>{
      const current=DATA.products.find(item=>item.id===product.id);
      if(!current || (product.image===current.image && JSON.stringify(product.proofImages)===JSON.stringify(current.proofImages)))return product;
      updated=true;
      return {...product,image:current.image,proofImages:current.proofImages};
    });
    if(updated)this.set("products",refreshed);
  },
  reset(confirmReset=true){
    if(confirmReset&&!window.confirm("Reset semua data ke data awal?"))return;
    this.set("products",DATA.products);this.set("sellers",DATA.sellers);this.set("users",DATA.users);this.set("reviews",DATA.reviews);
    this.set("cart",[]);this.set("wishlist",[]);this.set("orders",makeDummyOrders());localStorage.removeItem("currentUser");
  }
};

function makeDummyOrders() {
    const products = DATA.products;
    const statuses = [
        "Dikemas", "Dikirim", "Dalam Perjalanan", "Selesai", "Dikemas", "Selesai",
        "Selesai", "Dikirim", "Dalam Perjalanan", "Selesai", "Belum Dibayar", "Dibatalkan"
    ];
    return statuses.map((status, i) => {
        const sellerId = i % DATA.sellers.length + 1;
        const product = products.find(item => item.sellerId === sellerId);
        const quantity = i % 3 + 1;
        const subtotal = product.price * quantity;
        const day = 20 - i % 6;
        const createdAt = `2026-11-${String(day).padStart(2, "0")}T09:00:00`;
        const history = [{ status: "Pesanan dibuat", time: createdAt }];
        const stages = ["Dikemas", "Dikirim", "Dalam Perjalanan", "Selesai"];
        const stageIndex = stages.indexOf(status);

        if (status !== "Belum Dibayar" && status !== "Dibatalkan") {
            history.push({ status: "Pembayaran dikonfirmasi", time: `2026-11-${String(day).padStart(2, "0")}T10:15:00` });
            for (let step = 0; step <= stageIndex; step++) {
                history.push({
                    status: `Pesanan ${stages[step] === "Dalam Perjalanan" ? "dalam perjalanan" : stages[step].toLowerCase()}`,
                    time: `2026-11-${String(day).padStart(2, "0")}T${String(11 + step).padStart(2, "0")}:20:00`
                });
            }
        }
        if (status === "Dibatalkan") history.push({ status: "Pesanan dibatalkan", time: `2026-11-${String(day).padStart(2, "0")}T12:20:00` });

        return {
            id: `ORD-${String(i + 1).padStart(3, "0")}`,
            userId: 1,
            sellerId,
            products: [{
                productId: product.id,
                sellerId,
                name: product.name,
                price: product.price,
                quantity,
                subtotal
            }],
            shippingAddress: DATA.users[0].address,
            paymentMethod: ["Transfer Bank", "E-Wallet", "COD"][i % 3],
            note: i % 3 === 0 ? "Mohon dikemas dengan es." : "",
            subtotal,
            shippingCost: 10000,
            total: subtotal + 10000,
            status,
            stockDeducted: false,
            createdAt,
            history
        };
    });
}

Store.init();
