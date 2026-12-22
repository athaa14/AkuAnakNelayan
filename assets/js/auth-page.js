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
    if (type === "error") toast(message, "alert-circle", 4000);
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

if (isRegister) {
    // input/change events keep password confirmation validation up to date.
    function validatePasswordMatch() {
        const hasBothValues = passwordInput.value && confirmInput.value;
        const matches = !hasBothValues || passwordInput.value === confirmInput.value;
        confirmInput.setCustomValidity(matches ? "" : "Konfirmasi password tidak sama.");
        return matches;
    }

    passwordInput.addEventListener("input", validatePasswordMatch);
    confirmInput.addEventListener("input", () => {
        showAuthMessage("", "");
        validatePasswordMatch();
    });
    confirmInput.addEventListener("change", validatePasswordMatch);
}

// The submit handler validates the form before creating an account or logging in.
authForm.addEventListener("submit", async event => {
    event.preventDefault();
    showAuthMessage("", "");
    if (!authForm.reportValidity()) return;

    const data = Object.fromEntries(new FormData(authForm));
    if (isRegister) {
        const result = await Auth.register(data, isSellerRegistration ? "seller" : "buyer");
        if (result.error) {
            showAuthMessage("error", `Pendaftaran gagal: ${result.error}`);
            return;
        }
        const message = `Berhasil mendaftar sebagai ${roleLabel(result.user.role)} — ${result.user.name}`;
        showAuthMessage("success", message);
        setAuthFlash(message);
        setTimeout(() => redirectAfterAuth(result.user.role), 700);
        return;
    }
    const result = await Auth.login(data.email, data.password);
    if (result.error) {
        showAuthMessage("error", `Login gagal (${data.email}): ${result.error}`);
        return;
    }
    const user = result.user;
    const message = `Berhasil login sebagai ${roleLabel(user.role)} — ${user.name} (${user.email})`;
    showAuthMessage("success", message);
    setAuthFlash(message);
    setTimeout(() => redirectAfterAuth(user.role), 700);
});
