if (sellerReady && sellerShop) {
    const form = document.querySelector("#sellerProductForm");
    const error = document.querySelector("#productFormError");
    const imagePreview = document.querySelector("#productImagePreview");
    const productId = Number(new URLSearchParams(location.search).get("id"));
    const products = Store.get("products", DATA.products);
    const original = productId ? products.find(item => item.id === productId && item.sellerId === sellerShop.id) : null;
    const proofImageLimit = Math.max(0, 6 - (Array.isArray(original?.proofImages) ? original.proofImages.length : 0));
    let previewObjectURL = "";

    async function uploadProductImage(file) {
        const body = new FormData();
        body.append("image", file);
        const response = await fetch("../api/upload-image.php", {
            method: "POST",
            credentials: "same-origin",
            headers: { "X-CSRF-Token": Store.csrfToken },
            body
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Gagal mengunggah gambar.");
        return result.image;
    }

    if (productId && !original) {
        error.textContent = "Produk tidak ditemukan atau bukan milik toko Anda.";
        form.querySelectorAll("input,select,textarea,button").forEach(control => control.disabled = true);
    } else {
        const todayWib = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date());
        form.elements.catchDate.max = todayWib;
        form.elements.category.innerHTML = `<option value="">Pilih kategori</option>` + Store.get("categories", DATA.categories).map(category => `<option value="${escapeHTML(category)}">${escapeHTML(category)}</option>`).join("");
        if (original) {
            document.querySelector("#productFormHeading").textContent = "Ubah produk";
            form.elements.name.value = original.name;
            form.elements.category.value = original.category;
            form.elements.price.value = original.price;
            form.elements.stock.value = original.stock;
            form.elements.stockUnit.value = original.stockUnit || "kg";
            form.elements.freshness.value = original.freshness;
            form.elements.catchDate.value = original.catchDate;
            form.elements.catchTime.value = original.catchTime;
            form.elements.catchLocation.value = original.catchLocation;
            form.elements.image.required = false;
            imagePreview.src = original.image;
            imagePreview.classList.remove("hidden");
            form.elements.description.value = original.description;
            form.elements.isPublished.checked = original.isPublished !== false;
        } else {
            form.elements.catchDate.value = todayWib;
            form.elements.catchTime.value = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Jakarta", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date());
            form.elements.catchLocation.value = sellerShop.location;
        }

        form.elements.image.addEventListener("change", () => {
            const file = form.elements.image.files[0];
            if (file) {
                if (previewObjectURL) URL.revokeObjectURL(previewObjectURL);
                previewObjectURL = URL.createObjectURL(file);
                imagePreview.src = previewObjectURL;
                imagePreview.classList.remove("hidden");
            } else if (original?.image) {
                if (previewObjectURL) URL.revokeObjectURL(previewObjectURL);
                previewObjectURL = "";
                imagePreview.src = original.image;
                imagePreview.classList.remove("hidden");
            } else {
                if (previewObjectURL) URL.revokeObjectURL(previewObjectURL);
                previewObjectURL = "";
                imagePreview.removeAttribute("src");
                imagePreview.classList.add("hidden");
            }
        });
        form.elements.proofImages.addEventListener("change", () => {
            form.elements.proofImages.setCustomValidity(
                form.elements.proofImages.files.length > proofImageLimit
                    ? `Maksimal 6 foto dokumentasi untuk satu produk; Anda dapat menambahkan ${proofImageLimit} foto.`
                    : ""
            );
        });

        form.addEventListener("submit", async event => {
            event.preventDefault();
            error.textContent = "";
            if (!form.reportValidity()) return;
            const data = new FormData(form);
            const price = Number(data.get("price"));
            const stock = Number(data.get("stock"));
            const catchDate = String(data.get("catchDate") || "");

            if (!Number.isInteger(price) || price <= 0 || !Number.isInteger(stock) || stock < 0) {
                error.textContent = "Harga harus lebih dari nol dan stok harus bilangan bulat (tidak boleh negatif).";
                return;
            }
            if (!catchDate || catchDate > todayWib) {
                error.textContent = "Tanggal tangkapan tidak boleh lebih dari hari ini.";
                form.elements.catchDate.focus();
                return;
            }
            const submitButton = form.querySelector('button[type="submit"]');
            submitButton.disabled = true;
            submitButton.textContent = "Menyimpan...";
            try {
                let image = original?.image || "";
                const uploadedImage = form.elements.image.files[0];
                if (uploadedImage) image = await uploadProductImage(uploadedImage);
                if (!image) throw new Error("Pilih foto utama produk.");

                const proofImages = Array.isArray(original?.proofImages) ? [...original.proofImages] : [];
                for (const proofFile of form.elements.proofImages.files) {
                    proofImages.push(await uploadProductImage(proofFile));
                }
                if (proofImages.length === 0) proofImages.push(image);

                const nextProduct = {
                    ...(original || {
                        id: Math.max(0, ...products.map(item => Number(item.id) || 0)) + 1,
                        sellerId: sellerShop.id,
                        rating: 0,
                        sold: 0
                    }),
                    name: String(data.get("name")).trim(),
                    category: String(data.get("category")),
                    price,
                    stock,
                    stockUnit: String(data.get("stockUnit")) || "kg",
                    freshness: String(data.get("freshness")),
                    catchDate: String(data.get("catchDate")),
                    catchTime: String(data.get("catchTime")),
                    catchLocation: String(data.get("catchLocation")).trim(),
                    description: String(data.get("description")).trim(),
                    image,
                    proofImages,
                    isAvailable: stock > 0,
                    isPublished: form.elements.isPublished.checked,
                    updatedAt: new Date().toISOString()
                };
                const currentProducts = [...Store.get("products", DATA.products)];
                const index = currentProducts.findIndex(item => item.id === nextProduct.id);
                if (index >= 0) currentProducts[index] = nextProduct;
                else currentProducts.push(nextProduct);
                const saved = await Store.set("products", currentProducts, [nextProduct]);
                if (saved === false) throw new Error("Produk belum tersimpan. Periksa koneksi MySQL lalu coba lagi.");
                toast(original ? "Produk berhasil diperbarui" : "Produk berhasil ditambahkan");
                setTimeout(() => location.href = `seller-product-detail.html?id=${nextProduct.id}`, 350);
            } catch (uploadError) {
                error.textContent = uploadError.message || "Produk tidak dapat disimpan.";
            } finally {
                submitButton.disabled = false;
                submitButton.textContent = "Simpan produk";
            }
        });
    }
}
