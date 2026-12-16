const authForm = document.getElementById("authForm");
const isRegister = authForm.dataset.authMode === "register";
const authError = document.querySelector("#authError");
const passwordInput = authForm.elements.password;
const confirmInput = isRegister ? authForm.elements.confirm : null;
const sellerFields = document.getElementById("sellerFields");
// The seller form reuses this page and selects its mode through the URL.
const isSellerRegistration = isRegister && new URLSearchParams(location.search).get("role") === "seller";

// Someone who is already signed in does not need the login form.
if (!isRegister && Auth.current()) {
    location.replace("index.php");
}

if (isRegister) {
    const heading = document.getElementById("authHeading");
    const description = document.getElementById("authDescription");
    const registerButton = document.getElementById("registerButton");
    const buyerModeLink = document.getElementById("buyerModeLink");
    const sellerModeLink = document.getElementById("sellerModeLink");

    heading.textContent = isSellerRegistration ? "Daftar sebagai nelayan" : "Buat akun pembeli";
    description.textContent = isSellerRegistration
        ? "Lengkapi profil diri dan informasi toko untuk mulai berjualan."
        : "Daftar untuk mulai berbelanja hasil laut Pangandaran.";
    registerButton.textContent = isSellerRegistration ? "Daftar sebagai Nelayan" : "Daftar sebagai Pembeli";

    // Segmented control marks the active registration mode.
    const activeMode = "bg-white text-teal-800 shadow-sm";
    const idleMode = "text-slate-500 hover:text-slate-800";
    buyerModeLink.className = `rounded-lg px-3 py-2 text-center transition ${isSellerRegistration ? idleMode : activeMode}`;
    sellerModeLink.className = `rounded-lg px-3 py-2 text-center transition ${isSellerRegistration ? activeMode : idleMode}`;

    // classList switches between buyer-only fields and the extra seller fields.
    if (isSellerRegistration) {
        sellerFields.classList.remove("hidden");
        sellerFields.classList.add("grid");
    } else {
        sellerFields.classList.add("hidden");
        sellerFields.classList.remove("grid");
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
        authError.textContent = "";
        validatePasswordMatch();
    });
    confirmInput.addEventListener("change", validatePasswordMatch);
}

// The submit handler validates the form before creating an account or logging in.
authForm.addEventListener("submit", async event => {
    event.preventDefault();
    authError.textContent = "";
    if (!authForm.reportValidity()) return;

    const data = Object.fromEntries(new FormData(authForm));
    if (isRegister) {
        const result = await Auth.register(data, isSellerRegistration ? "seller" : "buyer");
        if (result.error) {
            authError.textContent = result.error;
            return;
        }
    } else {
        const result = await Auth.login(data.email, data.password);
        if (result.error) {
            authError.textContent = result.error;
            return;
        }
    }

    // Every role lands on the public landing page after signing in.
    location.href = "index.php";
});

if (window.lucide) lucide.createIcons();
