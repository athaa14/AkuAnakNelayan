if (adminReady) {
    const search = document.querySelector("#productSearch");
    const sellerFilter = document.querySelector("#sellerFilter");
    const categoryFilter = document.querySelector("#categoryFilter");
    const stockFilter = document.querySelector("#stockFilter");
    const publishFilter = document.querySelector("#publishFilter");
    const rows = document.querySelector("#productRows");
    const empty = document.querySelector("#productsEmpty");
    const tableWrap = document.querySelector("#productTableWrap");
    const pageError = document.querySelector("#productsError");
    const dialog = document.querySelector("#productDialog");
    const form = document.querySelector("#productForm");
    const formError = document.querySelector("#productFormError");
    const imagePreview = document.querySelector("#productImagePreview");
    let products = [];
    let csrfToken = "";
    let searchTimer;
    let previewObjectURL = "";

    sellerFilter.innerHTML = `<option value="Semua">Semua toko</option>` + Store.get("sellers", DATA.sellers).map(seller => `<option value="${escapeHTML(String(seller.id))}">${escapeHTML(seller.shopName)}</option>`).join("");
    categoryFilter.innerHTML = `<option value="Semua">Semua kategori</option>` + Store.get("categories", DATA.categories).map(category => `<option value="${escapeHTML(category)}">${escapeHTML(category)}</option>`).join("");
    form.elements.sellerId.innerHTML = Store.get("sellers", DATA.sellers).map(seller => `<option value="${escapeHTML(String(seller.id))}">${escapeHTML(seller.shopName)}</option>`).join("");
    form.elements.category.innerHTML = Store.get("categories", DATA.categories).map(category => `<option value="${escapeHTML(category)}">${escapeHTML(category)}</option>`).join("");

    async function apiRequest(url, options = {}) {
        const headers = { "Content-Type": "application/json", ...(options.headers || {}) };
        if (options.method && options.method !== "GET") headers["X-CSRF-Token"] = csrfToken;
        const response = await fetch(url, { credentials: "same-origin", ...options, headers });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Permintaan ke server gagal.");
        return result;
    }

    async function uploadProductImage(file) {
        const body = new FormData();
        body.append("image", file);
        const response = await fetch("../api/upload-image.php", {
            method: "POST",
            credentials: "same-origin",
            headers: { "X-CSRF-Token": csrfToken },
            body
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Gagal mengunggah gambar.");
        return result.image;
    }

    function showError(message) {
        pageError.textContent = message;
        pageError.classList.remove("hidden");
    }

    function stockStatus(product) {
        const stock = Number(product.stock) || 0;
        if (stock <= 0) return ["Habis", "bg-rose-100 text-rose-700"];
        if (stock <= 5) return ["Menipis", "bg-amber-100 text-amber-800"];
        return ["Tersedia", "bg-emerald-50 text-emerald-700"];
    }

    function renderProducts() {
        const list = products.filter(product => {
            const matchesSeller = sellerFilter.value === "Semua" || String(product.sellerId) === sellerFilter.value;
            const matchesCategory = categoryFilter.value === "Semua" || product.category === categoryFilter.value;
            const [statusLabel] = stockStatus(product);
            const matchesStock = stockFilter.value === "Semua" || stockFilter.value === statusLabel;
            const published = product.isPublished !== false;
            const matchesPublish = publishFilter.value === "Semua" || (publishFilter.value === "Aktif" ? published : !published);
            return matchesSeller && matchesCategory && matchesStock && matchesPublish;
        });

        empty.classList.toggle("hidden", list.length > 0);
        tableWrap.classList.toggle("hidden", list.length === 0);
        rows.innerHTML = list.map(product => {
            const published = product.isPublished !== false;
            const [label, color] = stockStatus(product);
            return `<tr>
                <td class="px-4 py-4"><div class="flex items-center gap-3"><img class="h-12 w-12 rounded-lg object-cover" src="${escapeHTML(product.image)}" alt=""><span class="min-w-0"><strong class="block truncate text-sm text-slate-900">${escapeHTML(product.name)}</strong><span class="text-xs text-slate-500">${formatDate(product.catchDate)}</span></span></div></td>
                <td class="px-4 py-4 text-slate-600">${escapeHTML(adminSellerName(product.sellerId))}</td>
                <td class="px-4 py-4 text-slate-600">${escapeHTML(product.category)}</td>
                <td class="whitespace-nowrap px-4 py-4 font-semibold text-slate-800">${formatRupiah(product.price)}</td>
                <td class="whitespace-nowrap px-4 py-4 text-slate-700">${escapeHTML(String(product.stock))} ${escapeHTML(product.stockUnit || "kg")}</td>
                <td class="px-4 py-4"><span class="inline-flex rounded-full px-3 py-1 text-xs font-bold ${published ? "bg-teal-50 text-teal-700" : "bg-slate-100 text-slate-600"}">${published ? "Tayang" : "Disembunyikan"}</span></td>
                <td class="px-4 py-4"><span class="inline-flex rounded-full px-3 py-1 text-xs font-bold ${color}">${label}</span></td>
                <td class="px-4 py-4"><div class="flex flex-wrap gap-2"><button class="editProduct rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 hover:border-teal-700 hover:text-teal-700" data-id="${product.id}">Ubah</button><button class="togglePublish rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-600 hover:border-teal-700 hover:text-teal-700" data-id="${product.id}">${published ? "Sembunyikan" : "Tampilkan"}</button><button class="deleteProduct rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-50" data-id="${product.id}">Hapus</button></div></td>
            </tr>`;
        }).join("");
        if (window.lucide) lucide.createIcons();
    }

    async function loadProducts() {
        pageError.classList.add("hidden");
        try {
            const query = search.value.trim();
            const result = await apiRequest(`../api/products.php?q=${encodeURIComponent(query)}`);
            if (query !== search.value.trim()) return;
            products = result.products;
            if (!query) Store.cache("products", products);
            renderProducts();
        } catch (error) {
            showError(`${error.message} Pastikan MySQL dan server PHP sudah berjalan.`);
        }
    }

    function openProductForm(product = null) {
        form.reset();
        formError.textContent = "";
        form.dataset.expectedStock = product?.stock ?? "";
        form.dataset.currentImage = product?.image || "";
        form.elements.image.required = !product;
        imagePreview.removeAttribute("src");
        imagePreview.classList.add("hidden");
        if (previewObjectURL) URL.revokeObjectURL(previewObjectURL);
        previewObjectURL = "";
        document.querySelector("#productDialogTitle").textContent = product ? "Ubah produk" : "Tambah produk";
        form.elements.catchDate.value = product?.catchDate || jakartaDateTime().date;
        form.elements.catchTime.value = product?.catchTime || jakartaDateTime().time;
        if (product) {
            ["name", "sellerId", "category", "price", "stock", "stockUnit", "freshness", "catchLocation", "description"].forEach(name => {
                form.elements[name].value = product[name] ?? "";
            });
            imagePreview.src = product.image;
            imagePreview.classList.remove("hidden");
            form.elements.isPublished.checked = product.isPublished !== false;
        }
        form.dataset.productId = product ? String(product.id) : "";
        dialog.showModal();
    }

    function productPayload(image) {
        const data = Object.fromEntries(new FormData(form));
        return {
            name: String(data.name).trim(),
            sellerId: Number(data.sellerId),
            category: data.category,
            price: Number(data.price),
            stock: Number(data.stock),
            stockUnit: data.stockUnit,
            freshness: data.freshness,
            catchDate: data.catchDate,
            catchTime: data.catchTime,
            catchLocation: String(data.catchLocation).trim(),
            image,
            description: String(data.description || "").trim(),
            isPublished: form.elements.isPublished.checked
        };
    }

    document.querySelector("#addProduct").addEventListener("click", () => openProductForm());
    document.querySelector("#cancelProduct").addEventListener("click", () => dialog.close());
    form.elements.image.addEventListener("change", () => {
        const file = form.elements.image.files[0];
        if (previewObjectURL) URL.revokeObjectURL(previewObjectURL);
        previewObjectURL = file ? URL.createObjectURL(file) : "";
        if (previewObjectURL) {
            imagePreview.src = previewObjectURL;
            imagePreview.classList.remove("hidden");
        } else if (form.dataset.currentImage) {
            imagePreview.src = form.dataset.currentImage;
            imagePreview.classList.remove("hidden");
        } else {
            imagePreview.removeAttribute("src");
            imagePreview.classList.add("hidden");
        }
    });
    form.addEventListener("submit", async event => {
        event.preventDefault();
        formError.textContent = "";
        if (!form.reportValidity()) return;

        const id = form.dataset.productId;
        const submitButton = form.querySelector('button[type="submit"]');
        submitButton.disabled = true;
        submitButton.textContent = "Menyimpan...";
        let image = form.dataset.currentImage || "";
        try {
            const file = form.elements.image.files[0];
            if (file) image = await uploadProductImage(file);
            if (!image) throw new Error("Pilih foto produk.");

            const payload = productPayload(image);
            if (id) payload.expectedStock = Number(form.dataset.expectedStock);
            if (!Number.isInteger(payload.price) || payload.price <= 0 || !Number.isFinite(payload.stock) || payload.stock < 0) {
                formError.textContent = "Harga harus lebih dari nol dan stok tidak boleh negatif.";
                return;
            }
            await apiRequest(id ? `../api/products.php?id=${encodeURIComponent(id)}` : "../api/products.php", {
                method: id ? "PUT" : "POST",
                body: JSON.stringify(payload)
            });
            dialog.close();
            toast(id ? "Produk berhasil diperbarui" : "Produk berhasil ditambahkan");
            await loadProducts();
        } catch (error) {
            formError.textContent = error.message;
        } finally {
            submitButton.disabled = false;
            submitButton.textContent = "Simpan";
        }
    });

    rows.addEventListener("click", async event => {
        const button = event.target.closest("button");
        if (!button) return;
        const product = products.find(item => String(item.id) === button.dataset.id);
        if (!product) return;
        try {
            if (button.classList.contains("editProduct")) {
                openProductForm(product);
                return;
            }
            if (button.classList.contains("togglePublish")) {
                const catalog = Store.draft("products");
                const isPublished = product.isPublished === false;
                const cached = catalog.find(item => item.id === product.id);
                if (cached) cached.isPublished = isPublished;
                if (!await Store.set("products", catalog, { publishId: product.id, isPublished })) return;
                toast("Status publikasi diperbarui");
            } else if (button.classList.contains("deleteProduct") && window.confirm("Hapus produk ini secara permanen?")) {
                await apiRequest(`../api/products.php?id=${encodeURIComponent(product.id)}`, { method: "DELETE" });
                toast("Produk dihapus");
            } else {
                return;
            }
            await loadProducts();
        } catch (error) {
            showError(error.message);
        }
    });

    [sellerFilter, categoryFilter, stockFilter, publishFilter].forEach(control => control.addEventListener("change", renderProducts));
    search.addEventListener("input", () => {
        window.clearTimeout(searchTimer);
        searchTimer = window.setTimeout(loadProducts, 250);
    });

    apiRequest("../api/session.php")
        .then(session => {
            if (!session.authenticated) throw new Error("Sesi admin database berakhir. Silakan masuk kembali.");
            csrfToken = session.csrfToken;
            Store.csrfToken = csrfToken;
            return loadProducts();
        })
        .catch(error => showError(`${error.message} Masuk melalui halaman login untuk mengelola produk.`));
}
