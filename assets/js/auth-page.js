const authForm = document.getElementById("authForm");
const isRegister = authForm.dataset.authMode === "register";
renderNavbar("");
const authError = document.querySelector("#authError");
const authSuccess = document.querySelector("#authSuccess");

function showAuthMessage(type, message) {
    authError.textContent = type === "error" ? message : "";
    authSuccess.textContent = type === "success" ? message : "";
    authError.classList.toggle("hidden", type !== "error");
    authSuccess.classList.toggle("hidden", type !== "success");
}

function redirectAfterAuth(role) {
    location.href = role === "seller"
        ? "../seller/seller-dashboard.html"
        : role === "admin"
            ? "../admin/admin-dashboard.html"
            : "../pembeli/index.html";
}

const passwordInput = authForm.elements.password;
const confirmInput = isRegister ? authForm.elements.confirm : null;
const sellerFields = document.getElementById("sellerFields");
const sellerRegisterLink = document.getElementById("sellerRegisterLink");
// The seller CTA reuses this page and selects its form mode through the URL.
const isSellerRegistration = isRegister && new URLSearchParams(location.search).get("role") === "seller";

if (isRegister) {
    const heading = document.getElementById("authHeading");
    const description = document.getElementById("authDescription");
    const registerButton = document.getElementById("registerButton");

    heading.textContent = isSellerRegistration ? "Daftar sebagai penjual" : "Buat akun pembeli";
    description.textContent = isSellerRegistration
        ? "Lengkapi profil diri dan informasi toko untuk mulai berjualan."
        : "Daftar untuk mulai berbelanja hasil laut Pangandaran.";
    registerButton.textContent = isSellerRegistration ? "Daftar sebagai Penjual" : "Daftar sebagai Pembeli";

    // classList switches between buyer-only fields and the extra seller fields.
    if (isSellerRegistration) {
        sellerFields.classList.remove("hidden");
        sellerFields.classList.add("grid");
        sellerRegisterLink.classList.add("hidden");
    } else {
        sellerFields.classList.add("hidden");
        sellerFields.classList.remove("grid");
        sellerRegisterLink.classList.remove("hidden");
    }

    sellerFields.querySelectorAll("input, textarea").forEach(input => {
        input.required = isSellerRegistration;
    });
}

// Inline onclick buttons use this DOM helper to show or hide password input.
function togglePasswordVisibility(inputId, button) {
    const input = document.getElementById(inputId);
    const isVisible = input.type === "password";
    input.type = isVisible ? "text" : "password";
    button.textContent = isVisible ? "Sembunyikan" : "Tampilkan";
    button.classList.toggle("text-teal-700", isVisible);
    button.setAttribute("aria-pressed", String(isVisible));
}

const submitButton = authForm.querySelector('button[type="submit"]');
const formButtons = [...authForm.querySelectorAll("button")];
const submitLabel = submitButton.textContent;
let submitting = false;

function setFormLoading(loading, label = submitLabel) {
    formButtons.forEach(button => {
        button.disabled = loading;
        if (button === submitButton) button.textContent = label;
    });
}

if (isRegister) {
    const validators = {
        name: [value => value.length > 0, "Nama lengkap wajib diisi."],
        email: [value => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value), "Format email tidak valid."],
        phone: [value => /^[0-9+() -]{8,20}$/.test(value), "Format nomor telepon tidak valid (8–20 karakter)."],
        address: [value => value.length > 0, "Alamat wajib diisi."],
        shopName: [value => value.length > 0, "Nama toko wajib diisi."],
        description: [value => value.trim().length >= 10, "Deskripsi toko minimal 10 karakter."],
        location: [value => value.length > 0, "Lokasi toko wajib diisi."]
    };

    // input/change events keep custom validity and form messages up to date.
    function validatePasswordMatch() {
        const hasBothValues = passwordInput.value && confirmInput.value;
        const matches = !hasBothValues || passwordInput.value === confirmInput.value;
        confirmInput.setCustomValidity(matches ? "" : "Konfirmasi password tidak sama.");
        return matches;
    }

    function validateRegisterFields() {
        Object.entries(validators).forEach(([name, [check, message]]) => {
            const input = authForm.elements[name];
            if (!input || (input.closest("#sellerFields") && !isSellerRegistration)) return;
            input.setCustomValidity(check(input.value.trim()) ? "" : message);
        });
        validatePasswordMatch();
    }

    authForm.addEventListener("input", () => {
        showAuthMessage("", "");
        validateRegisterFields();
    });
    authForm.addEventListener("change", validateRegisterFields);
} else {
    authForm.addEventListener("input", () => showAuthMessage("", ""));
}

// The submit handler validates the form before creating an account or logging in.
authForm.addEventListener("submit", async event => {
    event.preventDefault();
    if (submitting) return;
    showAuthMessage("", "");
    if (isRegister) validateRegisterFields();
    if (!authForm.reportValidity()) return;

    const data = Object.fromEntries(new FormData(authForm));
    const email = String(data.email || "").trim();
    submitting = true;
    setFormLoading(true, isRegister ? "Mendaftarkan…" : "Memproses…");

    let result;
    try {
        result = isRegister
            ? await Auth.register(data, isSellerRegistration ? "seller" : "buyer")
            : await Auth.login(email, data.password);
    } catch (_) {
        result = { error: "Permintaan gagal. Coba lagi." };
    }

    if (result.error) {
        const prefix = isRegister ? `Pendaftaran gagal (${email || "-"}): ` : `Login gagal (${email || "-"}): `;
        showAuthMessage("error", prefix + result.error);
        submitting = false;
        setFormLoading(false);
        return;
    }

    const user = result.user;
    const message = `Berhasil ${isRegister ? "mendaftar" : "login"} sebagai ${roleLabel(user.role)} — ${user.name} (${user.email})`;
    showAuthMessage("success", message);
    setAuthFlash(message);
    setFormLoading(true, "Mengalihkan…");
    setTimeout(() => redirectAfterAuth(user.role), 700);
});
