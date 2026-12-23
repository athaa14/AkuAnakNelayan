if (sellerReady && sellerShop) {
    const form = document.querySelector("#sellerProfileForm");
    const error = document.querySelector("#sellerProfileError");
    const image = document.querySelector("#sellerProfilePreview");
    const currentUser = Auth.current();
    let previewObjectURL = "";
    const initialImage = sellerShop.image || currentUser.profileImage || "";
    image.src = initialImage;
    image.alt = sellerShop.shopName;
    document.querySelector("#sellerProfileShopName").textContent = sellerShop.shopName;
    document.querySelector("#sellerProfileEmail").textContent = currentUser.email;
    form.elements.shopName.value = sellerShop.shopName;
    form.elements.ownerName.value = sellerShop.ownerName;
    form.elements.phone.value = sellerShop.phone || currentUser.phone;
    bindPhoneValidation(form.elements.phone);
    form.elements.location.value = sellerShop.location;
    form.elements.description.value = sellerShop.description || "";
    document.querySelector("#sellerProfileEmailInput").value = currentUser.email;

    form.elements.image.addEventListener("change", () => {
        const file = form.elements.image.files[0];
        if (file) {
            if (previewObjectURL) URL.revokeObjectURL(previewObjectURL);
            previewObjectURL = URL.createObjectURL(file);
            image.src = previewObjectURL;
        } else {
            if (previewObjectURL) URL.revokeObjectURL(previewObjectURL);
            previewObjectURL = "";
            image.src = initialImage;
        }
    });

    async function uploadProfileImage(file) {
        const body = new FormData();
        body.append("image", file);
        const response = await fetch("../api/upload-image.php", {
            method: "POST",
            credentials: "same-origin",
            headers: { "X-CSRF-Token": Store.csrfToken },
            body
        });
        const result = await parseJsonResponse(response);
        if (!response.ok) throw new Error(result.error || "Gagal mengunggah foto profil.");
        return result.image;
    }

    form.addEventListener("submit", async event => {
        event.preventDefault();
        error.textContent = "";
        if (!form.reportValidity()) return;
        const data = new FormData(form);
        const submitButton = form.querySelector('button[type="submit"]');
        submitButton.disabled = true;
        submitButton.textContent = "Menyimpan...";
        try {
            let photo = initialImage;
            const uploadedImage = form.elements.image.files[0];
            if (uploadedImage) {
                photo = await uploadProfileImage(uploadedImage);
            }
            if (!photo) throw new Error("Foto profil toko wajib diisi.");

            const updatedSeller = {
                ...sellerShop,
                shopName: String(data.get("shopName")).trim(),
                ownerName: String(data.get("ownerName")).trim(),
                phone: String(data.get("phone")).trim(),
                location: String(data.get("location")).trim(),
                description: String(data.get("description")).trim(),
                image: photo
            };
            const sellers = [...Store.get("sellers", DATA.sellers)];
            const sellerIndex = sellers.findIndex(item => item.id === sellerShop.id && item.ownerUserId === currentUser.id);
            if (sellerIndex < 0) {
                throw new Error("Profil toko tidak ditemukan.");
            }
            sellers[sellerIndex] = updatedSeller;
            const users = [...Store.get("users", DATA.users)];
            const userIndex = users.findIndex(item => item.id === currentUser.id);
            if (userIndex < 0) {
                throw new Error("Profil pengguna tidak ditemukan.");
            }
            const changes = { name: updatedSeller.ownerName, phone: updatedSeller.phone, profileImage: updatedSeller.image };
            users[userIndex] = { ...users[userIndex], ...changes };
            if (!await Store.set("sellers", sellers, [updatedSeller])) throw new Error("Profil toko belum tersimpan. Coba lagi.");
            if (!await Store.set("users", users, [users[userIndex]])) {
                throw new Error("Profil toko tersimpan, tetapi profil pengguna belum diperbarui. Coba simpan kembali.");
            }
            Store.cache("currentUser", { ...currentUser, ...changes });
            setFlash("Profil toko berhasil diperbarui");
            setTimeout(() => location.reload(), 400);
        } catch (submitError) {
            error.textContent = submitError.message || "Profil toko tidak dapat disimpan.";
        } finally {
            submitButton.disabled = false;
            submitButton.textContent = "Simpan profil";
        }
    });
}
