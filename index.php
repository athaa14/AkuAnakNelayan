<?php
declare(strict_types=1);

/*
 * Public landing page.
 *
 * This is the entry point for every visitor, regardless of role. The header,
 * footer, signed-in greeting and featured catch are rendered by
 * assets/js/landing.js so the page stays static and cacheable.
 */

$uri = (string)(parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/');

// Keep old bookmarks working after the auth pages moved out of pembeli/.
$legacyAuthPages = [
    '/pembeli/login.html' => '/login.html',
    '/pembeli/register.html' => '/register.html',
];
if (isset($legacyAuthPages[$uri])) {
    header('Location: ' . $legacyAuthPages[$uri], true, 301);
    exit;
}

// Unknown routes fall back to index.php through nginx; answer them with a
// real 404 instead of silently rendering the landing page.
if ($uri !== '/' && $uri !== '/index.php') {
    http_response_code(404);
    exit;
}
?>
<!doctype html>
<html lang="id">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="description" content="AkuAnakNelayan menghubungkan nelayan pesisir Pangandaran dengan pembeli hasil laut segar.">
    <title>AkuAnakNelayan - Marketplace Hasil Laut Pangandaran</title>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="assets/css/style.css">
    <script src="https://cdn.tailwindcss.com"></script>
</head>
<body class="flex min-h-screen flex-col bg-slate-50 font-sans text-slate-800">
    <main class="flex-1">
        <section class="bg-slate-900">
            <div class="mx-auto grid max-w-7xl items-center gap-12 px-4 py-12 sm:px-6 md:grid-cols-[1.05fr_.95fr] md:py-20 lg:px-8">
                <div>
                    <span class="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-[11px] font-extrabold uppercase tracking-[.16em] text-teal-200">
                        <i data-lucide="waves" class="h-3.5 w-3.5"></i>
                        Marketplace hasil laut Pangandaran
                    </span>
                    <h1 class="mt-5 max-w-2xl font-heading text-4xl font-extrabold leading-[1.08] text-white sm:text-5xl lg:text-6xl">
                        Dari jaring nelayan, <span class="text-teal-300">langsung ke meja Anda.</span>
                    </h1>
                    <p class="mt-5 max-w-xl leading-7 text-slate-300">
                        AkuAnakNelayan mempertemukan nelayan pesisir Pangandaran dengan pembeli. Lihat stok, waktu tangkap, dan dokumentasi hasil laut sebelum memesan.
                    </p>
                    <div id="landingGreeting" class="mt-6 hidden max-w-md items-center gap-3 rounded-2xl border border-white/15 bg-white/5 px-4 py-3"></div>
                    <div class="mt-7 flex flex-col gap-3 sm:flex-row">
                        <a id="landingPrimary" class="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-500 px-6 py-3.5 font-bold text-slate-950 shadow-lg shadow-teal-500/20 transition hover:bg-teal-400" href="pembeli/products.html">
                            Mulai belanja <i data-lucide="arrow-right" class="h-4 w-4"></i>
                        </a>
                        <a id="landingSecondary" class="inline-flex items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/5 px-6 py-3.5 font-bold text-white transition hover:border-white" href="register.html?role=seller">
                            <i data-lucide="anchor" class="h-4 w-4"></i> Saya nelayan, mau berjualan
                        </a>
                    </div>
                    <dl class="mt-9 grid max-w-lg grid-cols-3 gap-3">
                        <div class="rounded-2xl border border-white/10 bg-white/5 p-3 text-center">
                            <dt class="text-[11px] font-bold uppercase tracking-wide text-slate-400">Produk aktif</dt>
                            <dd id="statProducts" class="mt-1 font-heading text-2xl font-extrabold text-white">-</dd>
                        </div>
                        <div class="rounded-2xl border border-white/10 bg-white/5 p-3 text-center">
                            <dt class="text-[11px] font-bold uppercase tracking-wide text-slate-400">Nelayan</dt>
                            <dd id="statSellers" class="mt-1 font-heading text-2xl font-extrabold text-white">-</dd>
                        </div>
                        <div class="rounded-2xl border border-white/10 bg-white/5 p-3 text-center">
                            <dt class="text-[11px] font-bold uppercase tracking-wide text-slate-400">Kategori</dt>
                            <dd id="statCategories" class="mt-1 font-heading text-2xl font-extrabold text-white">-</dd>
                        </div>
                    </dl>
                </div>
                <div class="relative">
                    <img class="h-64 w-full rounded-[28px] object-cover shadow-2xl sm:h-80 md:h-[440px]" src="assets/images/products/pantai.jpg" alt="Perahu nelayan di pesisir Pangandaran">
                    <div class="absolute -bottom-6 left-4 right-4 rounded-2xl border border-slate-100 bg-white/95 p-4 shadow-xl backdrop-blur sm:left-6 sm:right-auto sm:max-w-xs">
                        <div class="flex items-center gap-3">
                            <span class="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-teal-50 text-teal-700"><i data-lucide="fish" class="h-5 w-5"></i></span>
                            <div>
                                <strong class="block text-sm text-slate-900">Tangkapan harian</strong>
                                <span class="text-xs text-slate-500">Diperbarui langsung oleh nelayan</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </section>

        <section id="peran" class="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
            <div class="max-w-2xl">
                <span class="text-xs font-extrabold uppercase tracking-[.18em] text-teal-700">Satu tempat, dua peran</span>
                <h2 class="mt-2 font-heading text-2xl font-extrabold text-slate-900 sm:text-3xl">Pilih cara Anda memakai AkuAnakNelayan</h2>
                <p class="mt-3 text-sm leading-6 text-slate-600">Pembeli menemukan hasil laut segar, nelayan memasarkan tangkapan tanpa rantai panjang.</p>
            </div>
            <div class="mt-8 grid gap-5 lg:grid-cols-2">
                <article class="flex flex-col rounded-3xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-teal-300 hover:shadow-lg sm:p-8">
                    <span class="grid h-12 w-12 place-items-center rounded-2xl bg-teal-50 text-teal-700"><i data-lucide="shopping-basket" class="h-6 w-6"></i></span>
                    <h3 class="mt-5 font-heading text-xl font-extrabold text-slate-900">Untuk pembeli</h3>
                    <p class="mt-2 text-sm leading-6 text-slate-600">Belanja hasil laut dengan informasi yang jelas dan dapat dipercaya.</p>
                    <ul class="mt-5 grid gap-2.5 text-sm text-slate-600">
                        <li class="flex items-center gap-2.5"><i data-lucide="check" class="h-4 w-4 shrink-0 text-teal-700"></i>Cari ikan, udang, cumi, kepiting, dan kerang</li>
                        <li class="flex items-center gap-2.5"><i data-lucide="check" class="h-4 w-4 shrink-0 text-teal-700"></i>Lihat stok, kesegaran, dan waktu tangkap</li>
                        <li class="flex items-center gap-2.5"><i data-lucide="check" class="h-4 w-4 shrink-0 text-teal-700"></i>Pesan, bayar, dan pantau status pesanan</li>
                    </ul>
                    <div class="mt-auto flex flex-col gap-2 pt-7 sm:flex-row">
                        <a class="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-teal-700 px-5 py-3 font-bold text-white transition hover:bg-teal-800" href="pembeli/products.html">Belanja sekarang</a>
                        <a class="inline-flex flex-1 items-center justify-center rounded-xl border border-slate-300 px-5 py-3 font-bold text-slate-700 transition hover:border-teal-700 hover:text-teal-700" id="buyerRoleLogin" href="login.html">Masuk pembeli</a>
                    </div>
                </article>
                <article class="flex flex-col rounded-3xl border border-slate-200 bg-slate-900 p-6 text-white shadow-sm transition hover:shadow-lg sm:p-8">
                    <span class="grid h-12 w-12 place-items-center rounded-2xl bg-white/10 text-teal-300"><i data-lucide="anchor" class="h-6 w-6"></i></span>
                    <h3 class="mt-5 font-heading text-xl font-extrabold">Untuk nelayan</h3>
                    <p class="mt-2 text-sm leading-6 text-slate-300">Buka toko sendiri dan jangkau pembeli di luar pasar dan pengepul.</p>
                    <ul class="mt-5 grid gap-2.5 text-sm text-slate-200">
                        <li class="flex items-center gap-2.5"><i data-lucide="check" class="h-4 w-4 shrink-0 text-teal-300"></i>Toko dan profil nelayan milik sendiri</li>
                        <li class="flex items-center gap-2.5"><i data-lucide="check" class="h-4 w-4 shrink-0 text-teal-300"></i>Unggah stok, harga, dan foto tangkapan</li>
                        <li class="flex items-center gap-2.5"><i data-lucide="check" class="h-4 w-4 shrink-0 text-teal-300"></i>Kelola pesanan dan laporan penjualan</li>
                    </ul>
                    <div class="mt-auto flex flex-col gap-2 pt-7 sm:flex-row">
                        <a class="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-teal-500 px-5 py-3 font-bold text-slate-950 transition hover:bg-teal-400" id="sellerRolePrimary" href="register.html?role=seller">Daftar sebagai nelayan</a>
                        <a class="inline-flex flex-1 items-center justify-center rounded-xl border border-white/25 px-5 py-3 font-bold text-white transition hover:border-white" id="sellerRoleLogin" href="login.html">Masuk penjual</a>
                    </div>
                </article>
            </div>
        </section>

        <section class="mx-auto max-w-7xl px-4 pb-14 sm:px-6 lg:px-8">
            <div class="mb-6 flex flex-wrap items-end justify-between gap-4">
                <div>
                    <span class="text-xs font-extrabold uppercase tracking-[.18em] text-teal-700">Kategori</span>
                    <h2 class="mt-2 font-heading text-2xl font-extrabold text-slate-900 sm:text-3xl">Belanja berdasarkan hasil laut</h2>
                </div>
                <a class="shrink-0 font-bold text-teal-700 hover:text-teal-900" href="pembeli/products.html">Lihat semua &rarr;</a>
            </div>
            <div class="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                <a class="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:border-teal-300 hover:shadow-md" href="pembeli/products.html?category=Ikan">
                    <img class="h-24 w-full object-cover" src="assets/images/products/tuna.jpg" alt="" loading="lazy">
                    <span class="block px-3 py-3 text-sm font-bold text-slate-800 group-hover:text-teal-700">Ikan</span>
                </a>
                <a class="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:border-teal-300 hover:shadow-md" href="pembeli/products.html?category=Udang">
                    <img class="h-24 w-full object-cover" src="assets/images/products/tiger-shrimp.jpg" alt="" loading="lazy">
                    <span class="block px-3 py-3 text-sm font-bold text-slate-800 group-hover:text-teal-700">Udang</span>
                </a>
                <a class="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:border-teal-300 hover:shadow-md" href="pembeli/products.html?category=Cumi-cumi">
                    <img class="h-24 w-full object-cover" src="assets/images/products/cuttlefish.jpg" alt="" loading="lazy">
                    <span class="block px-3 py-3 text-sm font-bold text-slate-800 group-hover:text-teal-700">Cumi-cumi</span>
                </a>
                <a class="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:border-teal-300 hover:shadow-md" href="pembeli/products.html?category=Kepiting">
                    <img class="h-24 w-full object-cover" src="assets/images/products/blue-swimmer-crab.jpg" alt="" loading="lazy">
                    <span class="block px-3 py-3 text-sm font-bold text-slate-800 group-hover:text-teal-700">Kepiting</span>
                </a>
                <a class="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:border-teal-300 hover:shadow-md" href="pembeli/products.html?category=Kerang">
                    <img class="h-24 w-full object-cover" src="assets/images/products/green-mussel.jpg" alt="" loading="lazy">
                    <span class="block px-3 py-3 text-sm font-bold text-slate-800 group-hover:text-teal-700">Kerang</span>
                </a>
                <a class="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:border-teal-300 hover:shadow-md" href="pembeli/products.html?category=Hasil%20Laut%20Lainnya">
                    <img class="h-24 w-full object-cover" src="assets/images/products/squid-catch.jpg" alt="" loading="lazy">
                    <span class="block px-3 py-3 text-sm font-bold text-slate-800 group-hover:text-teal-700">Lainnya</span>
                </a>
            </div>
        </section>

        <section class="mx-auto max-w-7xl px-4 pb-14 sm:px-6 lg:px-8">
            <div class="mb-6 flex flex-wrap items-end justify-between gap-4">
                <div>
                    <span class="text-xs font-extrabold uppercase tracking-[.18em] text-teal-700">Baru ditangkap</span>
                    <h2 class="mt-2 font-heading text-2xl font-extrabold text-slate-900 sm:text-3xl">Tangkapan terbaru</h2>
                </div>
                <a class="shrink-0 font-bold text-teal-700 hover:text-teal-900" href="pembeli/products.html">Jelajahi produk &rarr;</a>
            </div>
            <div id="landingProducts" class="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4"></div>
        </section>

        <section id="cara-kerja" class="border-y border-slate-200 bg-white">
            <div class="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
                <div class="max-w-2xl">
                    <span class="text-xs font-extrabold uppercase tracking-[.18em] text-teal-700">Cara kerja</span>
                    <h2 class="mt-2 font-heading text-2xl font-extrabold text-slate-900 sm:text-3xl">Tiga langkah dari laut ke rumah</h2>
                </div>
                <div class="mt-8 grid gap-5 md:grid-cols-3">
                    <article class="rounded-2xl border border-slate-200 bg-slate-50 p-6">
                        <span class="grid h-11 w-11 place-items-center rounded-xl bg-white text-teal-700 shadow-sm"><i data-lucide="store" class="h-5 w-5"></i></span>
                        <p class="mt-4 text-xs font-bold uppercase tracking-wide text-slate-400">Langkah 1</p>
                        <h3 class="mt-1 font-heading text-lg font-extrabold text-slate-900">Nelayan membuka toko</h3>
                        <p class="mt-2 text-sm leading-6 text-slate-600">Daftar sekali, lengkapi profil dan lokasi toko, lalu mulai berjualan.</p>
                    </article>
                    <article class="rounded-2xl border border-slate-200 bg-slate-50 p-6">
                        <span class="grid h-11 w-11 place-items-center rounded-xl bg-white text-teal-700 shadow-sm"><i data-lucide="camera" class="h-5 w-5"></i></span>
                        <p class="mt-4 text-xs font-bold uppercase tracking-wide text-slate-400">Langkah 2</p>
                        <h3 class="mt-1 font-heading text-lg font-extrabold text-slate-900">Unggah hasil tangkapan</h3>
                        <p class="mt-2 text-sm leading-6 text-slate-600">Isi stok, harga, kesegaran, waktu tangkap, dan foto dokumentasi.</p>
                    </article>
                    <article class="rounded-2xl border border-slate-200 bg-slate-50 p-6">
                        <span class="grid h-11 w-11 place-items-center rounded-xl bg-white text-teal-700 shadow-sm"><i data-lucide="truck" class="h-5 w-5"></i></span>
                        <p class="mt-4 text-xs font-bold uppercase tracking-wide text-slate-400">Langkah 3</p>
                        <h3 class="mt-1 font-heading text-lg font-extrabold text-slate-900">Pembeli memesan</h3>
                        <p class="mt-2 text-sm leading-6 text-slate-600">Pilih produk, checkout, lalu pantau status pesanan sampai selesai.</p>
                    </article>
                </div>
            </div>
        </section>

        <section class="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
            <div class="overflow-hidden rounded-3xl bg-slate-900 px-6 py-10 text-center text-white sm:px-10 sm:py-14">
                <span class="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-white/10 text-teal-300"><i data-lucide="waves" class="h-6 w-6"></i></span>
                <h2 class="mx-auto mt-5 max-w-2xl font-heading text-2xl font-extrabold sm:text-3xl" id="landingCtaTitle">Bawa hasil laut Pangandaran ke lebih banyak pembeli</h2>
                <p class="mx-auto mt-3 max-w-xl text-sm leading-6 text-slate-300" id="landingCtaText">Bergabung sebagai nelayan atau mulai belanja hari ini. Satu akun untuk semua peran.</p>
                <div class="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
                    <a class="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-500 px-6 py-3.5 font-bold text-slate-950 transition hover:bg-teal-400" id="landingCtaPrimary" href="register.html">Buat akun</a>
                    <a class="inline-flex items-center justify-center rounded-xl border border-white/25 px-6 py-3.5 font-bold text-white transition hover:border-white" id="landingCtaSecondary" href="login.html">Masuk</a>
                </div>
            </div>
        </section>
    </main>
    <script src="https://unpkg.com/lucide@0.468.0/dist/umd/lucide.min.js"></script>
    <script src="assets/js/data.js"></script>
    <script src="assets/js/storage.js"></script>
    <script src="assets/js/auth.js"></script>
    <script src="assets/js/shared.js"></script>
    <script src="assets/js/landing.js"></script>
</body>
</html>
