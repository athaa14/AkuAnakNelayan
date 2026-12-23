# ISSUE.md — Daftar Temuan QA Role Pembeli

**Proyek:** AkuAnakNelayan (marketplace hasil laut Pangandaran)
**Lingkup audit:** seluruh halaman & endpoint yang dipakai role **pembeli** — beranda, katalog, detail produk, keranjang, checkout, pembayaran, daftar pesanan, detail/tracking pesanan, profil, favorit, laporan, login/registrasi — beserta `api/data.php`, `api/orders.php`, `api/session.php`, `api/reports.php`, `api/bootstrap.php`, `assets/js/shared.js`, dan `assets/js/storage.js`.
**Metode:** penelaahan kode statis + verifikasi terhadap data MySQL live (`php -S 127.0.0.1:8000 router.php`) dan `curl` ke API.
**Status:** perbaikan High (**B1–B4**), Medium (**B5–B12**), dan Low (**B13–B17**) selesai; semua perubahan di working tree (tanpa commit/push). Catatan tambahan: `api/session.php` kini membedakan akun nonaktif (403 setelah password benar) dari kredensial salah (401), dan akun demo penjual `nelayan@example.com` diaktifkan kembali di MySQL lokal.
**Konvensi severity:** `High` = salah data / mengunci akun / alur utama gagal; `Medium` = error handling, validasi, atau feedback menyesatkan; `Low` = inkonsistensi UI / hardening.

---

## Ringkasan Temuan

| ID | Severity | Fitur | Judul Singkat | Lokasi Utama |
|---|---|---|---|---|
| [x] **B1** | High | Tracking pesanan | Timeline mencocokkan label kalimat dengan status DB → waktu tahap salah | `assets/js/order-detail.js:53,57,65` |
| [x] **B2** | High | Tracking / history | Timezone `order_history` tidak konsisten (PHP UTC vs MySQL WIB) → waktu mundur 7 jam | `api/data.php:671`, `api/orders.php:53,60-61,160-161` |
| [x] **B3** | High | Ulasan | Ulasan multi-produk terkunci per order & tidak mendeteksi ulasan yang sudah ada | `assets/js/order-detail.js:18,73-84,147` |
| [x] **B4** | High | Profil | Email bisa dikosongkan (akun terkunci), validasi longgar, toast sukses hilang saat reload, dobel submit | `api/data.php:463-480`, `assets/js/profile.js:16-33`, `pembeli/profile.html:22-27` |
| [x] **B5** | Medium | Muat halaman | Sesi habis / akun nonaktif (401) langsung redirect ke login | `assets/js/storage.js:101-124`, `api/bootstrap.php:121` |
| [x] **B6** | Medium | Checkout / Pembayaran / Laporan | `response.json()` dilindungi `parseJsonResponse()` & validasi form checkout selaras register | `assets/js/checkout.js:74`, `assets/js/payment.js:93`, `assets/js/shared.js:286`, `assets/js/storage.js:12,56`, `pembeli/checkout.html:22-24` |
| [x] **B7** | Medium | Checkout | Tombol konfirmasi indikator loading `"Memproses…"` / `"Mengalihkan…"` | `assets/js/checkout.js:57-83` |
| [x] **B8** | Medium | Pembayaran | ID checkout/order tidak valid memberi flash error; refresh gagal setelah pay sukses tidak menyesatkan | `assets/js/payment.js:25-28,95-102`, `assets/js/order-detail.js:8-9` |
| [x] **B9** | Medium | Keranjang | Produk invalid bisa dihapus per item; "Sesuaikan keranjang" toast sukses | `assets/js/cart.js:6,10-11,57-59,68-73,79-81` |
| [x] **B10** | Medium | Detail produk | `?id=` invalid/kosong menampilkan "#productNotFound", bukan produk ID 1 | `assets/js/detail.js:4` |
| [x] **B11** | Medium | Daftar pesanan / Checkout / Katalog | Null guard properti produk/penjual mencegah `TypeError` memutus render | `assets/js/orders.js:23,36`, `assets/js/checkout.js:44`, `assets/js/products.js:29`, `assets/js/shared.js:310` |
| [x] **B12** | Medium | Ulasan | Tanggal ulasan lokal WIB (`en-CA`, `Asia/Jakarta`) | `assets/js/order-detail.js:137` |
| [x] **B13** | Low | Filter katalog | `#locationFilter` dibangkitkan dari lokasi unik seller di `assets/js/products.js`; `pembeli/products.html` tidak lagi meng-hardcode opsi. | `pembeli/products.html:29` |
| [x] **B14** | Low | Detail produk | Konstanta `WISHLIST_LABEL_ADD` / `WISHLIST_LABEL_REMOVE` di `assets/js/shared.js` dipakai bersama oleh `productCard()`, `saveWishlistToggle()`, dan `assets/js/detail.js`; label awal di `pembeli/product-detail.html` disamakan serta `aria-label` ikut diperbarui. | `assets/js/detail.js:69`, `assets/js/shared.js:128` |
| [x] **B15** | Low | Profil | `#profileJoinedAt` diisi dari `current.createdAt`; `api/data.php` & `api/session.php` menyertakan `createdAt` pada snapshot user (format ISO WIB), dan `formatDate()` menormalkan timestamp naive MySQL ke `+07:00`. Perbaikan lanjutan: kolom `u.created_at` ditambahkan ke SELECT `users` di `api/data.php` (sebelumnya memicu `Warning: Undefined array key "created_at"` pada snapshot admin/seller → HTTP 200 dengan HTML warning menggagalkan `response.json()`), akses dibuat null-safe, `ini_set('display_errors', '0')` di `api/bootstrap.php`, serta duplikasi teks `"Coba lagi. Coba lagi"` di `startPage()` dihapus. | `pembeli/profile.html:25` |
| [x] **B16** | Low | Gambar produk | `PRODUCT_IMAGE_PLACEHOLDER` (SVG data-URI), `productImageSrc()`, dan `resetProductImage()` di `assets/js/shared.js`; diterapkan di `productCard()`, `userAvatar()`, `cart.js`, `detail.js` (gambar utama, thumbnail, dokumentasi, seller), `orders.js`, `products.js`, `home.js`, dan `profile.js` dengan `onerror` fallback. | `assets/js/orders.js:36`, `assets/js/shared.js` (`productCard`) |
| [x] **B17** | Low | Loading / Toast | Spinner pada status loading `startPage()` di `assets/js/storage.js`; `toast()` kini memakai parameter tipe eksplisit (`"success" | "error" | "info"`) yang menentukan ikon, warna, `role`, dan `aria-live` (legacy nama ikon tetap dipetakan agar caller admin/seller tidak rusak), serta menampilkan stack hingga 3 pesan agar toast sukses tidak tertimpa toast berikutnya. | `assets/js/storage.js:99`, `assets/js/shared.js:300-325` |

---

## Checklist Perbaikan

### High — selesai
- [x] **B1** — Mapping `stageHistoryStatuses` & `cancelledStatuses` di `assets/js/order-detail.js` mencocokkan label seed dan status DB; `historyTimeFor()` dipakai untuk semua tahap.
- [x] **B2** — `api/data.php` memakai `CURRENT_TIMESTAMP` untuk `order_history`; `formatDateTime()` di `assets/js/shared.js` membaca timestamp naive MySQL sebagai WIB (`+07:00`); pembatalan lokal memakai status `"Dibatalkan"`; 4 baris history lama yang terdampak diperbaiki di MySQL lokal.
- [x] **B3** — `reviewSubmitted` berisi `productId` milik buyer dari `reviews` existing; opsi sudah diulas `disabled`, pilihan dipertahankan saat render ulang, submit memakai `#reviewProduct`, dan form hanya selesai bila semua produk di order sudah diulas.
- [x] **B4** — `api/data.php` mewajibkan & memvalidasi `name`/`email`/`phone`/`address` + cek email duplikat & email admin; `pembeli/profile.html` menambah `maxlength`/`pattern`/`required`; `assets/js/profile.js` memakai `reportValidity()`, loading `"Menyimpan…"`, dan `setFlash()` sebelum reload.

### Medium — selesai (diverifikasi di sesi ini)
- [x] **B5** — Sesi habis 401 langsung redirect ke login via `startPage()` catch + `setFlash` + `location.replace` (path relatif); `$api/bootstrap.php:121` 401 message tetap stabil.
- [x] **B6** — `parseJsonResponse(response)` dipakai di `checkout.js:81`, `payment.js:101`, `shared.js:329`; form checkout (`pembeli/checkout.html`) menambah `maxlength="120"` nama, `pattern="[0-9+() -]{8,20}"` telepon, `maxlength="500"` alamat; error JSON guard mencegah "Unexpected token".
- [x] **B7** — Tombol konfirmasi checkout menampilkan status `"Memproses…"` saat disable, `"Mengalihkan…"` saat sukses sebelum redirect, dan `"Konfirmasi Pesanan"` dikembalikan di `catch`.
- [x] **B8** — `payment.js` ID checkout/order tidak valid sekarang memberi `setFlash("Pesanan tidak ditemukan atau telah dibatalkan.", "error")` sebelum `location.replace("orders.html")`; blok `pay` dipisah dari `Store.refresh()` agar sukses bayar tidak berubah jadi pesan gagal saat refresh gagal.
- [x] **B9** — Keranjang menampilkan daftar produk tidak tersedia di banner + tombol hapus per item; tombol "Sesuaikan keranjang" memberi toast sukses `"Keranjang disesuaikan"`; `removeCart(id)` dapat menghapus item invalid tanpa diblokir item lain.
- [x] **B10** — `detail.js` tidak lagi fallback ke produk ID 1 untuk `id` invalid/kosong; blok `#productNotFound` kini tampil bila product null.
- [x] **B11** — Null-guard ditambah di `orders.js:23,36` (products?.[0]), `checkout.js:44` (seller?.shopName), `products.js:29` (seller?.location), `shared.js:697,712` (seller?.location, seller?.ownerName, seller?.image), `detail.js:10` (seller fallback); semua properti diakhali fallback aman.
- [x] **B12** — Tanggal ulasan baru memakai `new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' })` agar tidak mundur sebelum 07.00 WIB; backend `$item['date'] ?? date('Y-m-d')` menyimpan tanggal-only WIB konsisten.

### Low — selesai
- [x] **B13** — `#locationFilter` dibangkitkan dari lokasi unik seller di `assets/js/products.js`; `pembeli/products.html` tidak lagi meng-hardcode opsi.
- [x] **B14** — Konstanta `WISHLIST_LABEL_ADD` / `WISHLIST_LABEL_REMOVE` di `assets/js/shared.js` dipakai bersama oleh `productCard()`, `saveWishlistToggle()`, dan `assets/js/detail.js`; label awal di `pembeli/product-detail.html` disamakan serta `aria-label` ikut diperbarui.
- [x] **B15** — `#profileJoinedAt` diisi dari `current.createdAt`; `api/data.php` & `api/session.php` menyertakan `createdAt` pada snapshot user (format ISO WIB), dan `formatDate()` menormalkan timestamp naive MySQL ke `+07:00`. Perbaikan lanjutan: kolom `u.created_at` ditambahkan ke SELECT `users` di `api/data.php` (sebelumnya memicu `Warning: Undefined array key "created_at"` pada snapshot admin/seller → HTTP 200 dengan HTML warning menggagalkan `response.json()`), akses dibuat null-safe, `ini_set('display_errors', '0')` di `api/bootstrap.php`, serta duplikasi teks `"Coba lagi. Coba lagi"` di `startPage()` dihapus.
- [x] **B16** — `PRODUCT_IMAGE_PLACEHOLDER` (SVG data-URI), `productImageSrc()`, dan `resetProductImage()` di `assets/js/shared.js`; diterapkan di `productCard()`, `userAvatar()`, `cart.js`, `detail.js` (gambar utama, thumbnail, dokumentasi, seller), `orders.js`, `products.js`, `home.js`, dan `profile.js` dengan `onerror` fallback.
- [x] **B17** — Spinner pada status loading `startPage()` di `assets/js/storage.js`; `toast()` kini memakai parameter tipe eksplisit (`"success" | "error" | "info"`) yang menentukan ikon, warna, `role`, dan `aria-live` (legacy nama ikon tetap dipetakan agar caller admin/seller tidak rusak), serta menampilkan stack hingga 3 pesan agar toast sukses tidak tertimpa toast berikutnya.

**Verifikasi Low (B13–B17):**
- `php -l api/data.php`, `php -l api/session.php`, `node --check` seluruh `assets/js/*.js`: lolos.
- Live snapshot `api/data.php` untuk 11 halaman pembeli × 3 peran (buyer/seller/admin): seluruhnya JSON valid HTTP 200 tanpa PHP warning; `currentUser.createdAt` & `users[1].createdAt` = `2026-12-16T13:14:28`; lokasi seller tampil dari MySQL.
- Mock-DOM `shared.js`: label favorit konsisten, `productCard()` memakai placeholder saat gambar kosong; 4 toast berturut-turut menghasilkan stack maksimal 3 pesan dengan tipe `success`/`error`/`info` (`role="status"`/`"alert"`) dan legacy `"alert-circle"` tetap `toast-error`.

**Verifikasi High (B1–B4):**
- `php -l api/data.php`, `node --check` pada `assets/js/order-detail.js`, `assets/js/profile.js`, `assets/js/shared.js`: lolos.
- Timeline `ORD-261222152148-B69854` sekarang monoton: `22.21 → 22.21 → 22.21 → 22.26 → 22.26 → 22.26`; `formatDateTime()` konsisten di `TZ=Asia/Jakarta` dan `TZ=UTC` baik untuk timestamp naive WIB maupun ISO `Z`.
- Mock-DOM `order-detail.js`: ulasan existing pada produk 1 menonaktifkan opsi tersebut, submit mengirim `productId` yang dipilih (produk 7), lalu form berganti ke konfirmasi.
- `curl` PUT `users`: email kosong → 422, nama kosong → 422, telepon pendek → 422, alamat kosong → 422, email duplikat → 409, email admin → 409, email ber-spasi → 200 (dinormalisasi); data buyer dikembalikan ke nilai awal.
- Mock-DOM `profile.js`: `setFlash("Profil berhasil diperbarui")` dipanggil sebelum `location.reload()`, tombol kembali aktif, tanpa toast ganda.

---

## Detail Temuan

### [x] B1 — Timeline tracking salah mencocokkan status history `[High]` ✅ FIXED

**Lokasi:** `assets/js/order-detail.js:53`, `assets/js/order-detail.js:57`, `assets/js/order-detail.js:65`

**Deskripsi:**
`order.history[].status` yang ditulis backend berisi status DB (`'Pesanan dibuat'`, `'Pembayaran dikonfirmasi'`, `'Dikemas'`, `'Dikirim'`, `'Dalam Perjalanan'`, `'Selesai'`, `'Dibatalkan'`). Frontend mendefinisikan `stages` dengan label kalimat (`"Pesanan dikirim"`, `"Pesanan dalam perjalanan"`, `"Pesanan selesai"`) lalu mencari waktu dengan `order.history.find(entry => entry.status === stage)`. Untuk pembatalan juga dicari `'Pesanan dibatalkan'`, padahal backend menulis `'Dibatalkan'`.

**Bukti data live** (`ORD-261222152148-B69854`):
```
Pesanan dibuat           -> 22:21:48  (match)
Pembayaran dikonfirmasi  -> 22:21:59  (match)
Pesanan dikemas          -> 22:21:59  (match)
Pesanan dikirim          -> (NONE -> fallback createdAt 22:21:48)
Pesanan dalam perjalanan -> (NONE -> fallback createdAt 22:21:48)
Pesanan selesai          -> (NONE -> fallback createdAt 22:21:48)
```
History aktual: `Dikirim@15:26:44 | Dalam Perjalanan@15:26:54 | Selesai@15:26:57`. Semua tahap setelah "dikemas" menampilkan waktu dibuat, dan pesanan dibatalkan menampilkan waktu dibuat bukan waktu pembatalan.

**Dampak:** Informasi tracking yang ditampilkan ke pembeli salah seluruhnya untuk tahap pengiriman dan pembatalan; saat presentasi terlihat seolah pesanan selesai pada saat dibuat.

**Saran perbaikan:** petakan status history ke indeks tahap (mis. `{ "Dikirim": 3, "Dalam Perjalanan": 4, "Selesai": 5, "Dibatalkan": ... }`) atau samakan label yang disimpan ke `order_history` dengan `stages` di frontend. Gunakan pencarian status DB untuk waktu pembatalan (`"Dibatalkan"` / `"Pesanan dibatalkan"` konsisten satu format).

**Implementasi (FIXED):** `stageHistoryStatuses` & `cancelledStatuses` di `assets/js/order-detail.js` memetakan status DB maupun label seed; `historyTimeFor()` dipakai di semua tahap; pembatalan lokal mencatat status `"Dibatalkan"`.

---

### [x] B2 — Timestamp `order_history` tidak konsisten timezone `[High]` ✅ FIXED

**Lokasi:** `api/data.php:671` vs `api/orders.php:53`, `api/orders.php:60-61`, `api/orders.php:160-161`, `api/bootstrap.php` (`CURRENT_TIMESTAMP`)

**Deskripsi:**
- `created_at` dan history dari `api/orders.php` ditulis dengan `CURRENT_TIMESTAMP` (MySQL `SYSTEM` = **WIB**).
- `api/data.php:671` saat update status (Dikirim → Selesai, Dibatalkan, dll.) memakai `date('Y-m-d H:i:s')` (PHP default **UTC**, 7 jam lebih lambat).
- `assets/js/order-detail.js:105` saat pembatalan lokal menulis `new Date().toISOString()` (UTC ber-`Z`, dikonversi browser ke WIB dengan benar), sehingga tampilan langsung benar tetapi **berubah mundur 7 jam setelah reload** karena yang terbaca dari DB adalah hasil `date('Y-m-d H:i:s')`.

**Bukti lingkungan:**
```
MySQL NOW(): 2026-12-22 23:14:30 | UTC_TIMESTAMP(): 2026-12-22 16:14:30 | @@session.time_zone: SYSTEM
PHP date():  2026-12-22 16:14:30 | date_default_timezone_get(): UTC
```
Bukti data live pada `ORD-261222152148-B69854`: dibuat `22:21:48`, lalu `Dikirim@15:26:44`, `Dalam Perjalanan@15:26:54`, `Selesai@15:26:57` — tampak lebih awal dari waktu dibuat padahal kejadiannya belakangan.

**Dampak:** Urutan waktu timeline tampak mundur / tidak logis; dan karena `formatDateTime()` menganggap string tanpa `Z` sebagai waktu lokal browser, selisih 7 jam langsung terlihat di WIB.

**Saran perbaikan:** ganti `date('Y-m-d H:i:s')` di `api/data.php:671` dengan `CURRENT_TIMESTAMP` agar konsisten dengan seluruh penulisan lain. Untuk jangka panjang, simpan semua timestamp dalam UTC + format ISO 8601 ber-`Z` atau tetapkan timezone eksplisit di MySQL dan PHP.

**Implementasi (FIXED):** `api/data.php` memakai `CURRENT_TIMESTAMP`; `formatDateTime()` di `assets/js/shared.js` menormalisasi timestamp naive MySQL ke `+07:00` (WIB) agar konsisten dengan ISO `Z` di browser timezone apa pun; 4 baris `order_history` lama yang sudah terlanjur UTC diperbaiki (`+7 jam`) di MySQL lokal.

---

### [x] B3 — Ulasan multi-produk: satu ulasan per order & tidak mendeteksi ulasan lama `[High]` ✅ FIXED

**Lokasi:** `assets/js/order-detail.js:18`, `assets/js/order-detail.js:73-84`, `assets/js/order-detail.js:147`

**Deskripsi:**
1. `reviewSubmitted = new Set()` diisi dengan **`order.id`**, padahal sudah ada pemilih produk `#reviewProduct` untuk pesanan multi-produk. Setelah mengulas produk A, form langsung disembunyikan sehingga **produk B pada order yang sama tidak bisa diulas tanpa reload**.
2. Saat halaman dibuka, `renderDetail()` **tidak memeriksa** `Store.get("reviews")` untuk pasangan `userId + productId`. Order `Selesai` yang produknya sudah diulas tetap memperlihatkan form, lalu baru gagal saat submit dengan 422 `"Anda sudah mengirim ulasan untuk produk ini."`.
3. `renderDetail()` menimpa `innerHTML` `#reviewProduct` setiap kali dipanggil, sehingga pilihan produk yang dipilih user ter-reset (misalnya setelah aksi lain memicu render ulang).
4. `Store.refresh()` di `order-detail.js:149` dibungkus `try/catch` yang menelan error; jika refresh gagal setelah PUT sukses, status `reviewSubmitted` lokal tetap ditandai tapi daftar ulasan di memori bisa stale.

**Repro:**
1. Buyer `andi@example.com` / `1234`, buka order `Selesai` dengan ≥2 produk (`ORD-261222152148-B69854` memiliki produk 7; order multi-produk lain dari checkout keranjang).
2. Kirim ulasan untuk produk pertama → form menghilang total, produk kedua tidak bisa diulas.
3. Reload halaman → form muncul lagi untuk produk yang sudah diulas; submit menghasilkan error 422.

**Dampak:** Fitur ulasan tidak berfungsi sesuai semantik "satu ulasan per produk per pembeli"; user mendapat error yang terasa seperti bug setelah reload.

**Saran perbaikan:** kunci `reviewSubmitted` berdasarkan `productId` (atau `${order.id}:${productId}`), inisialisasi dari `reviews` yang sudah ada milik `Auth.current().id`, tandai/sembunyikan opsi produk yang sudah diulas di `#reviewProduct`, dan jangan menimpa `innerHTML` selector bila tidak berubah.

**Implementasi (FIXED):** `reviewSubmitted` diinisialisasi dari `reviews` milik buyer dengan kunci `productId`; opsi yang sudah diulas diberi `disabled` + label `"(sudah diulas)"`; pilihan pengguna dipertahankan saat render ulang; form tersembunyi hanya bila semua produk di order sudah diulas; submit memakai `#reviewProduct`.

---

### [x] B4 — Profil: email bisa dikosongkan (akun terkunci), validasi longgar, toast hilang, dobel submit `[High]` ✅ FIXED

**Lokasi:** `api/data.php:463-480`, `assets/js/profile.js:16-33`, `pembeli/profile.html:22-27`

**Deskripsi:**
1. **Kunci akun:** di `api/data.php:471`, validasi email hanya berjalan jika `$email !== ''`. Jika user mengosongkan field email lalu menyimpan, `UPDATE users SET email=''` dieksekusi. Karena login mencari akun berdasarkan email (`api/session.php`), **akun tersebut tidak dapat login lagi**.
2. **Validasi server longgar:** `name`, `phone`, `address` tidak divalidasi sama sekali (hanya `substr`/`trim`), sehingga bisa tersimpan kosong meski `Auth.register()` menolaknya (`name` 1–120 karakter, `phone` 8–20 karakter, `address` ≤500). Duplikat email juga hanya menghasilkan error generik 409/422 tanpa pesan spesifik seperti pada register (`'Email sudah digunakan…'`).
3. **Pesan sukses hilang:** `profile.js:32-33` memanggil `toast("Profil berhasil diperbarui")` lalu `setTimeout(() => location.reload(), 500)` → toast ikut hilang saat reload, inkonsisten dengan mekanisme `setFlash()`/`showFlash()` yang sudah dipakai checkout.
4. **Tidak ada loading guard:** tombol "Simpan Perubahan" tidak di-disable saat submit; klik cepat dua kali memicu dua PUT `users`, yang kedua ditolak `"Tunggu hingga penyimpanan selesai."`.
5. **Validasi HTML lemah:** `pembeli/profile.html:22-24` hanya memakai `required`, tanpa `maxlength` (120) / `pattern` telepon yang selaras dengan `pembeli/register.html`.

**Repro (poin 1):** login buyer → profil → hapus isi email → Simpan Perubahan → logout → login dengan email lama gagal (`401`), dan email kosong tidak bisa dipakai login.

**Dampak:** Risiko highest-impact di demo: satu kesalahan input bisa mengunci akun buyer secara permanen di DB.

**Saran perbaikan:** validasi server wajib untuk `name` (≤120, tidak kosong), `email` (wajib, format valid, ≤190, cek duplikat dengan 409 spesifik), `phone` (8–20 karakter), `address` (≤500). Di frontend: `setFlash("Profil berhasil diperbarui")` sebelum `location.reload()`, disable tombol + label `"Menyimpan…"`, samakan `pattern`/`maxlength` dengan `register.html`.

**Implementasi (FIXED):** validasi penuh + cek email duplikat/admin di `api/data.php` (`users` PUT) dengan rollback transaksi; `pembeli/profile.html` menambah `maxlength`/`pattern`/`required`; `assets/js/profile.js` memakai `reportValidity()`, loading `"Menyimpan…"` + disable tombol, dan `setFlash("Profil berhasil diperbarui")` sebelum reload.

---

### B5 — Sesi habis / akun nonaktif (401) tidak langsung redirect ke login `[Medium]`

**Lokasi:** `assets/js/storage.js:101-124`, `api/bootstrap.php:121`

**Deskripsi:**
Saat `GET /api/data.php` mengembalikan `401` (`"Akun tidak aktif atau sesi telah berakhir. Silakan masuk kembali."`), `startPage()` menampilkan `"Halaman tidak dapat dimuat. … Coba lagi"` alih-alih mengarahkan ke `pembeli/login.html`. User baru diarahkan ke login setelah mengklik "Coba lagi" (reload kedua), dan itu pun hanya karena `Auth.requireBuyer()` di script halaman.

**Dampak:** Pengalaman sesi kedaluwarsa membingungkan; tombol "Coba lagi" tidak menyelesaikan masalah tanpa reload kedua.

**Saran perbaikan:** di `startPage()` catch, jika `response.status === 401`, simpan flash `"Sesi berakhir. Silakan masuk kembali."` lalu `location.replace("login.html")` (dengan path relatif yang benar untuk halaman pembeli).

---

### B6 — `response.json()` tanpa guard & validasi checkout lebih longgar `[Medium]`

**Lokasi:** `assets/js/checkout.js:74`, `assets/js/payment.js:93`, `assets/js/shared.js:286`, `assets/js/storage.js:12,56`, `pembeli/checkout.html:22-24`

**Deskripsi:**
- `await response.json()` langsung dipanggil tanpa try/catch terpisah. Jika server/proxy mengembalikan HTML (502/504/500), `catch` menampilkan pesan error mentah browser seperti `"Unexpected token '<', \"<html>\"... is not valid JSON"`. Pola aman ini sudah diterapkan di `assets/js/auth.js:15-21` (`postSession()`), tetapi belum di `checkout.js`, `payment.js`, `shared.js` (laporan), dan `storage.js`.
- Form checkout (`pembeli/checkout.html:22-24`) hanya `required` untuk `name`, `phone`, `address`; tidak ada `maxlength`/`pattern` yang selaras dengan `Auth.register()` dan `api/orders.php`, sehingga input invalid baru ketahuan setelah 422 dari server tanpa highlight per field.

**Dampak:** Error teknis yang membingungkan saat gangguan jaringan/server; validasi terlambat di checkout.

**Saran perbaikan:** ekstrak helper `parseJsonResponse(response)` yang mengembalikan `{ result }` atau `{ error: "Respons server tidak valid (HTTP …)" }`, pakai di semua pemanggil; tambahkan `maxlength="120"`, `pattern="[0-9+ -]{8,20}"`, `maxlength="500"` pada form checkout.

---

### B7 — Checkout: tombol di-disable tanpa indikator loading `[Medium]`

**Lokasi:** `assets/js/checkout.js:57-83`

**Deskripsi:**
Saat klik "Konfirmasi Pesanan", tombol langsung `disabled = true` tanpa mengubah teks menjadi `"Memproses…"`, dan saat sukses langsung `location.href = ...` tanpa status `"Mengalihkan…"`. Berbeda dengan `auth-page.js` dan `order-detail.js` yang sudah memberikan label loading.

**Dampak:** Selama request berlangsung (terutama di koneksi lambat) tampak seperti tombol mati / halaman tidak merespons.

**Saran perbaikan:** set `button.textContent = "Memproses…"` saat disable, `"Mengalihkan…"` saat sukses sebelum redirect, dan kembalikan label `"Konfirmasi Pesanan"` di `catch`.

---

### B8 — Pembayaran / detail order: redirect diam-diam & error setelah pay sukses `[Medium]`

**Lokasi:** `assets/js/payment.js:25-28`, `assets/js/payment.js:95-102`, `assets/js/order-detail.js:8-9`

**Deskripsi:**
1. Jika `checkoutId`/`orderId` di URL tidak ditemukan (typo, order dibatalkan, atau link lama), `payment.js` langsung `location.replace("orders.html")` **tanpa pesan error**. `order-detail.js` juga langsung `location.replace("orders.html")` untuk ID tidak valid.
2. Di `payment.js:95`, setelah API `pay` berhasil, `await Store.refresh()` ikut berada di dalam `try`. Jika refresh gagal (jaringan putus sesaat), `catch` menampilkan `"Pembayaran gagal"` dan mengaktifkan tombol lagi, **padahal DB sudah `Dibayar`**. Klik ulang aman karena API membalas `alreadyPaid`, namun feedback menyesatkan.

**Dampak:** User tidak tahu mengapa diarahkan kembali; pada poin 2 user bisa mengira pembayaran gagal padahal berhasil.

**Saran perbaikan:** `setFlash("Pesanan tidak ditemukan atau telah dibatalkan.", "error")` sebelum redirect; pisahkan blok `try` API `pay` dengan `Store.refresh()`, dan bila refresh gagal tampilkan konfirmasi sukses dari `result` + opsi muat ulang.

---

### B9 — Keranjang: produk hilang dari katalog tidak bisa dibersihkan & aksi "Sesuaikan" tanpa feedback `[Medium]`

**Lokasi:** `assets/js/cart.js:6`, `assets/js/cart.js:10-11`, `assets/js/cart.js:57-59`, `assets/js/cart.js:68-73`, `assets/js/cart.js:79-81`

**Deskripsi:**
`getProduct()` memakai `catalogProducts()`, sehingga produk yang di-unpublish atau toko yang di-suspend tidak dirender di keranjang namun **tetap ada di tabel `cart`**. Ketika user menekan `+`/`−` atau "Hapus" pada item lain, pengecekan `cart.some(entry => !validPurchaseQty(getProduct(entry.productId), entry.quantity))` menolak dengan `"Sesuaikan keranjang terlebih dahulu"`. Satu-satunya jalan adalah tombol "Sesuaikan keranjang", yang memang membersihkan item invalid tetapi **tidak menampilkan toast sukses**; peringatan juga hanya_GENERIC `"Stok berubah…"` tanpa menyebut produk yang dihapus/disesuaikan.

**Dampak:** User terjebak harus mencari tombol kecil di banner peringatan; tidak ada konfirmasi bahwa perubahan berhasil tersimpan.

**Saran perbaikan:** tampilkan daftar produk yang tidak tersedia di banner + tombol hapus per item; beri `successMessage` pada `adjustCartStock()` (mis. `"Keranjang disesuaikan"`); izinkan `removeCart(id)` menghapus item invalid tanpa diblokir item lain.

---

### B10 — Detail produk: `?id=` tidak valid diam-diam menampilkan produk ID 1 `[Medium]`

**Lokasi:** `assets/js/detail.js:4`

**Deskripsi:**
```js
const id = Number(new URLSearchParams(location.search).get("id")) || 1;
```
Ketika parameter `id` hilang, kosong, atau bukan angka (`?id=abc`), `Number(...)` menghasilkan `NaN`/`0` lalu jatuh ke fallback `1`, sehingga halaman **`product-detail.html` menampilkan produk ID 1** dan bukannya blok `#productNotFound` yang sudah tersedia di `assets/js/detail.js:6-9`.

**Dampak:** Salah konten / navigasi menyesatkan bila link rusak atau dihapus; blok "Produk tidak ditemukan" jadi tidak pernah terpakai untuk URL invalid.

**Saran perbaikan:** `const id = Number(new URLSearchParams(location.search).get("id"));` lalu biarkan `if (!product)` menampilkan `#productNotFound`.

---

### B11 — Akses properti tanpa null guard berisiko `TypeError` `[Medium]`

**Lokasi:** `assets/js/orders.js:23`, `assets/js/orders.js:36`, `assets/js/checkout.js:44`, `assets/js/products.js:29`, `assets/js/shared.js:310` (dan `productCard`)

**Deskripsi:**
Beberapa titik mengakses properti langsung tanpa pengecekan:
- `orders.js:23`: `order.products[0].productId` → crash jika `products` kosong.
- `orders.js:36`: `order.products[0].name` (sementara `product?.image` sudah pakai optional chaining).
- `checkout.js:44`: `getSeller(sellerId).shopName` → `getSeller()` mengembalikan `null` bila penjual dihapus/nonaktif.
- `products.js:29`: `getSeller(p.sellerId).location` → sama.
- `shared.js:310`: `seller.location` pada kartu produk.

`payment.js:42` sudah memakai `seller?.shopName || "Toko"` — pola ini belum diterapkan konsisten di tempat lain.

**Dampak:** Satu inkonsistensi data (produk/penjual dihapus) dapat melempar `TypeError` dan memutus seluruh render halaman, bukan hanya satu kartu/baris.

**Saran perbaikan:** gunakan optional chaining + fallback (`order.products?.[0]?.name || "-"`, `seller?.shopName || "Toko"`, `seller?.location || "-"`), dan lewati/ tampilkan placeholder pada item yang referensinya hilang.

---

### B12 — Tanggal ulasan memakai UTC `[Medium]`

**Lokasi:** `assets/js/order-detail.js:137`

**Deskripsi:**
`date: new Date().toISOString().slice(0, 10)` mengambil tanggal UTC. Di Indonesia (UTC+7), antara **00.00–07.00 WIB** tanggal yang tersimpan mundur satu hari, lalu ditampilkan lewat `formatDate(review.date)` di detail produk.

**Dampak:** Ulasan bertanggal kemarin saat dikirim dini hari WIB.

**Saran perbaikan:** kirim tanggal dari sisi server dengan timezone yang sama dengan `CURRENT_TIMESTAMP` (`DATE(CURRENT_TIMESTAMP)` di `api/data.php` saat insert review), atau format tanggal lokal WIB secara eksplisit.

---

### [x] B13 — Filter lokasi katalog di-hardcode `[Low]` ✅ FIXED

**Lokasi:** `pembeli/products.html:29`

**Deskripsi:** `#locationFilter` hanya berisi 5 opsi tetap. Lokasi penjual baru yang ditambahkan di MySQL tidak pernah muncul sebagai opsi filter, walaupun `products.js:29` memfilter berdasarkan `getSeller(p.sellerId).location`.

**Saran perbaikan:** generate opsi `#locationFilter` dari `new Set(Store.get("sellers", DATA.sellers).map(s => s.location))` saat render awal.

---

### [x] B14 — Label tombol favorit tidak konsisten `[Low]` ✅ FIXED

**Lokasi:** `assets/js/detail.js:69` vs `assets/js/shared.js:128`

**Deskripsi:** Detail produk memakai `"Tambahkan ke Favorit"`, sedangkan kartu produk di katalog/beranda memakai `"Tambah ke Favorit"`.

**Saran perbaikan:** samakan ke satu konstanta string bersama.

**Implementasi (FIXED):** `WISHLIST_LABEL_ADD` / `WISHLIST_LABEL_REMOVE` di `assets/js/shared.js` dipakai oleh `productCard()`, `saveWishlistToggle()`, dan `assets/js/detail.js`; `pembeli/product-detail.html` disamakan; `aria-label` tombol ikut diperbarui saat toggle.

---

### [x] B15 — "Tanggal bergabung" di-hardcode di profil `[Low]` ✅ FIXED

**Lokasi:** `pembeli/profile.html:25`

**Deskripsi:** Field disabled menampilkan nilai statis `value="24 November 2026"` untuk semua akun, bukan `createdAt` dari data user.

**Saran perbaikan:** isi dari `current.createdAt` (jika tersedia di snapshot) lewat `profile.js`, atau sembunyikan field bila data tidak tersedia.

---

### [x] B16 — Gambar produk kosong saat referensi hilang `[Low]` ✅ FIXED

**Lokasi:** `assets/js/orders.js:36`, `assets/js/shared.js` (`productCard`), `assets/js/cart.js:16`

**Deskripsi:** `orders.js:36` memakai `src="${escapeHTML(product?.image || "")}"`. Atribut `src=""` memicu request ke URL halaman saat ini dan menampilkan ikon gambar rusak bila produk dihapus/unpublish. `detail.js:32` dan `profile.js:6` juga langsung menetapkan `src` tanpa fallback.

**Saran perbaikan:** sediakan placeholder SVG/data-URI lokal (mis. `assets/images/placeholder-product.svg`) dan `onerror` fallback untuk semua `<img>` produk/toko.

---

---

## Catatan Perbaikan (Sesi Ini)

- **B5**: `startPage()` sekarang mendeteksi error `status===401`, menyimpan flash sesi berakhir, dan redirect ke `login.html` (path relatif untuk halaman pembeli).
- **B6**: ditambah helper `parseJsonResponse()`; dipakai di `storage.js` (refresh/PUT), `checkout.js`, `payment.js`, `shared.js` (laporan). Form checkout diselaraskan dengan validasi (`maxlength`, `pattern` telepon, batas catatan).
- **B7**: tombol konfirmasi checkout sekarang menampilkan status `Memproses…` / `Mengalihkan…` dan dipulihkan saat gagal.
- **B8**: payment/order-detail redirect ID tidak valid sekarang memberi flash error; blok `pay` dipisah dari `Store.refresh()` agar sukses bayar tidak berubah jadi pesan gagal saat refresh gagal.
- **B9**: keranjang menampilkan item tidak tersedia dengan tombol hapus per item, tombol "Sesuaikan keranjang" memberi toast sukses, dan penghapusan item tidak diblokir oleh item invalid lain.
- **B10**: `detail.js` tidak lagi fallback ke produk ID 1 untuk `id` invalid/kosong; blok "Produk tidak ditemukan" kini bisa tampil.
- **B11**: null-guard ditambah di `orders.js`, `products.js`, `checkout.js`, `shared.js` (`productCard`), dan `detail.js` untuk seller/produk/item yang hilang.
- **B12**: tanggal ulasan baru memakai tanggal lokal WIB (`en-CA`, `Asia/Jakarta`) agar tidak mundur sebelum 07.00 WIB.
- **B13**: opsi filter lokasi katalog dibangkitkan dari data seller (`Store.get("sellers")`) bukan hardcode HTML.
- **B15**: field "Tanggal bergabung" profil diisi dari `current.createdAt` (atau `-` bila tidak ada) lewat `profile.js`; `createdAt` kini tersedia di snapshot `api/data.php` & `api/session.php`.
- **B16**: placeholder SVG data-URI + `onerror` fallback dipakai di seluruh gambar produk/toko/avatar/beranda pada role pembeli.

---

### [x] B17 — Loading generik & toast menimpa / tipe dari nama ikon `[Low]` ✅ FIXED

**Lokasi:** `assets/js/storage.js:99`, `assets/js/shared.js:300-325`

**Deskripsi:**
- `startPage()` menampilkan teks polos `"Memuat halaman…"` tanpa indikator visual (spinner/skeleton).
- `toast()` memakai satu elemen `.toast` yang reused; pemanggilan berturut-turut langsung menimpa pesan sebelumnya (mis. `"Pembayaran berhasil"` langsung tertimpa error refresh pada B8).
- Tipe/role toast (`toast-success` vs `toast-error`, `role="alert"` vs `"status"`) ditentukan dari nama ikon (`["alert-circle","x-circle"].includes(iconName)`), bukan parameter eksplisit — rapuh bila nama ikon diubah.

**Saran perbaikan:** tambahkan spinner pada status loading; antrekan toast atau beri jeda/stack bila ada pesan aktif; ubah signature menjadi `toast(message, type = "success", iconName)` agar penentuan tipe tidak bergantung pada ikon.

**Implementasi (FIXED):** spinner ditambahkan di status `startPage()` (`assets/js/storage.js`); `toast(message, type = "success", duration = 2600)` menentukan ikon/warna/`role`/`aria-live` dari tipe eksplisit (`success`/`error`/`info`), dengan pemetaan kompatibel untuk caller lama yang mengirim nama ikon; toast ditampilkan dalam `.toast-stack` (maks. 3) sehingga pesan beruntun tidak saling menimpa.

---

## Arsip: Temuan Sebelumnya yang Sudah Diperbaiki

Untuk referensi lengkap, berikut temuan QA sebelumnya yang **sudah ditangani** di working tree (tidak termasuk dalam daftar aktif di atas):

| ID | Fitur | Perbaikan |
|---|---|---|
| **H1** | Ulasan (PUT) | Validasi rating 1–5 & komentar wajib (≤1000), cek pesanan selesai & duplikat (422) dengan rollback di `api/data.php`; `#reviewProductField`/`#reviewProduct`, `#reviewError`, loading `"Mengirim…"`, `Store.refresh()` di `order-detail.js` |
| **H2** | Flash lintas halaman | `setFlash`/`showFlash` + alias `setAuthFlash`/`showAuthFlash` di `shared.js`/`storage.js`, dipakai `checkout.js` sebelum redirect |
| **H3** | Error toast | Penghapusan `escapeHTML()` pada pesan `toast()` (teks tetap aman lewat `textContent`) |
| **A1–A12** | Login & Register | Loading/disable/submitting guard, single inline error `#authError`, network/JSON error akurat via `postSession()`, validasi per field + sinkronisasi `pattern`/`maxlength`, 409 duplikat email spesifik, pesan sukses konsisten, trim email, clear error on input, flash 60 detik, aksesibilitas toast, toggle password saat submit, demo credentials tetap tampil |

---

## Catatan Verifikasi

- `php -l api/data.php api/session.php` dan `node --check` pada JS yang diedit: **lolos**.
- Uji `curl` lokal: ulasan 422 (pesanan belum selesai / duplikat), 409 email duplikat, 422 nama/telepon/deskripsi toko tidak valid, 200 login email ber-spasi, 401 password salah.
- Data live dipakai untuk membuktikan **B1** dan **B2** (query `orders` + `order_history` pada akun `andi@example.com`).
- Perbaikan apa pun hendaknya tetap menjaga: MySQL sebagai satu-satunya sumber data persisten, tanpa LocalStorage fallback, tanpa teks "simulasi"/"demonstrasi", dan perubahan dibiarkan di working tree sampai ada perintah commit/push eksplisit.

---

## Temuan QA Role Penjual

**Lingkup audit:** seluruh halaman & endpoint role **penjual** — `seller/seller-*.html`, `assets/js/seller-*.js`, `assets/js/seller-common.js`, serta alur `api/data.php` (products/sellers/users/orders snapshot & persist), `api/orders.php` (batasan role), `api/reports.php` (markRead/markAllRead), `api/upload-image.php`.
**Metode:** penelaahan kode statis + verifikasi snapshot/API live sebagai seller (`karanglaut@example.com` / `1234`, `sellerId=2`) pada `http://localhost:8000`.
**Status:** S1–S2 (High) diperbaiki; S3–S13 belum diperbaiki.

### Ringkasan Temuan Penjual

| ID | Severity | Fitur | Judul Singkat | Lokasi Utama |
|---|---|---|---|---|
| [x] **S1** | High | Detail transaksi | Riwayat status memakai `formatDateTime()` sehingga jam tampil | `assets/js/seller-order-detail.js:47` |
| [x] **S2** | High | Dasbor | Header tabel transaksi terbaru ditambah kolom Pembeli (selaras 7 kolom) | `seller/seller-dashboard.html:37`, `assets/js/seller-dashboard.js:141-156` |
| [ ] **S3** | Medium | Detail transaksi | Update status tanpa loading guard/handling gagal; tetap toast sukses saat save gagal | `assets/js/seller-order-detail.js:70-90` |
| [ ] **S4** | Medium | Form produk | `response.json()` upload gambar tanpa guard JSON/HTTP → error mentah saat server balas non-JSON | `assets/js/seller-product-form.js:13-23` |
| [ ] **S5** | Medium | Notifikasi | `response.json()` aksi notifikasi tanpa guard JSON → error mentah saat respons non-JSON | `assets/js/seller-notifications.js:1-12` |
| [ ] **S6** | Medium | Profil toko | Simpan profil tanpa loading/disable, toast hilang saat reload, dan partial-save (toko tersimpan tapi user gagal) | `assets/js/seller-profile.js:30-73` |
| [ ] **S7** | Medium | Produk / Dasbor / Laporan | Gambar produk tanpa placeholder+`onerror` fallback (`src` kosong/URL rusak jadi ikon rusak) | `assets/js/seller-products.js:57`, `assets/js/seller-dashboard.js:125`, `assets/js/seller-order-detail.js:44` |
| [ ] **S8** | Medium | Form produk | ID produk baru dibuat dari `Math.max(...snapshot)` sisi klien (race/collision lintas sesi) | `assets/js/seller-product-form.js:109-117` |
| [ ] **S9** | Medium | Ekspor CSV | Nama produk di-escape sebagai HTML (`escapeHTML`) sehingga CSV memuat `&amp;`/entitas HTML | `assets/js/seller-dashboard.js:100-115`, `assets/js/seller-reports.js:93-109` |
| [ ] **S10** | Medium | Dasbor / Laporan | Nama file CSV memakai tanggal UTC (`toISOString`) — bisa salah hari sekitar 00.00–07.00 WIB | `assets/js/seller-dashboard.js:116-121`, `assets/js/seller-reports.js:111-116` |
| [ ] **S11** | Medium | Akses toko suspend | Saat toko ditangguhkan aksi UI masih bisa dicoba; form/tombol tidak dinonaktifkan secara proaktif | `assets/js/seller-common.js:12-24`, `assets/js/seller-product-form.js`, `assets/js/seller-products.js`, `assets/js/seller-profile.js` |
| [ ] **S12** | Low | Laporan | Markup/subtitle periode laporan kurang rapi (`#reportSubtitle` di header) dan nilai "Semua waktu" tampil sebagai label kosong di beberapa konteks | `seller/seller-reports.html:20-22`, `assets/js/seller-reports.js:67-78` |
| [ ] **S13** | Low | Notifikasi | Tombol "Tandai dibaca" gagal hanya toast error generik; tidak ada guard JSON/401 redirect khusus | `assets/js/seller-notifications.js:55-77` |

### Detail Temuan Penjual

#### [x] S1 — Riwayat status transaksi kehilangan waktu `[High]` ✅ FIXED

**Lokasi:** `assets/js/seller-order-detail.js:47`

**Deskripsi:** Riwayat status dirender dengan `formatDate(event.time)` sehingga hanya menampilkan tanggal (tanpa jam/menit). Buyer (`assets/js/order-detail.js`) memakai `formatDateTime()` untuk timeline.

**Dampak:** Penjual tidak bisa melihat jam perpindahan status; urutan event pada hari yang sama tampak ambigu dan tidak konsisten dengan halaman pembeli.

**Saran perbaikan:** ganti ke `formatDateTime(event.time)`.

**Implementasi (FIXED):** `seller-order-detail.js` sekarang merender waktu riwayat dengan `formatDateTime(event.time)`, konsisten dengan timeline pembeli.

#### [x] S2 — Tabel "Transaksi terbaru" dasbor kolomnya tidak selaras `[High]` ✅ FIXED

**Lokasi:** `assets/js/seller-dashboard.js:141-156`

**Deskripsi:** Header tabel mendefinisikan 6 kolom (`Pesanan, Tanggal, Produk, Nilai toko, Status, aksi`), tetapi baris data menyisipkan kolom **Pembeli** (`buyer?.name`) sehingga total 7 sel. Akibatnya data bergeser (Pembeli masuk ke kolom Produk, dst.).

**Dampak:** Informasi transaksi terbaru salah kolom/membingungkan di dasbor.

**Saran perbaikan:** tambahkan header `Pembeli` setelah `Tanggal` (atau hapus sel buyer) agar jumlah header dan sel konsisten.

**Implementasi (FIXED):** header `Pembeli` ditambahkan di `seller/seller-dashboard.html` (min-width tabel disesuaikan ke `860px`); jumlah header kini 7 dan selaras dengan 7 `<td>` + `colspan=7` pada state kosong.

#### [ ] S3 — Update status pesanan tanpa loading/penanganan gagal yang jelas `[Medium]`

**Lokasi:** `assets/js/seller-order-detail.js:70-90`

**Deskripsi:** Tombol status hanya di-disable, teks tidak berubah ke "Menyimpan…/Mengalihkan…". Setelah `Store.saveOrder()` mengembalikan `false` (gagal simpan), kode tetap menampilkan toast sukses `"Status pesanan diperbarui"` bila hasil truthy saja tidak dicek dengan benar; saat gagal toast error berasal dari `Store.set` tapi UI tetap merender state lokal yang sudah diubah.

**Dampak:** Penjual bisa melihat status berubah di UI padahal penyimpanan gagal / membingungkan saat jaringan lambat.

**Saran perbaikan:** set label loading, hanya terapkan `order = updated` + toast sukses bila `saveOrder` sukses; saat gagal render ulang dari state store/server dan pulihkan tombol.

#### [ ] S4 — Upload gambar produk tidak tahan respons non-JSON `[Medium]`

**Lokasi:** `assets/js/seller-product-form.js:13-23`

**Deskripsi:** `uploadProductImage()` langsung `await response.json()` tanpa `parseJsonResponse()`/try-catch. Saat PHP error/HTML 502/413 mengembalikan non-JSON, error yang tampil jadi pesan parse mentah.

**Dampak:** Pesan error teknis membingungkan saat upload gagal.

**Saran perbaikan:** gunakan `parseJsonResponse(response)` (shared helper) dan tampilkan pesan ramah.

#### [ ] S5 — Aksi notifikasi penjual tidak tahan respons non-JSON `[Medium]`

**Lokasi:** `assets/js/seller-notifications.js:1-12`

**Deskripsi:** `postReportAction()` memanggil `response.json()` langsung lalu cek `response.ok`. Respons non-JSON (session expired HTML, 502) menghasilkan exception parse mentah.

**Dampak:** Tombol tandai dibaca/gagal menampilkan error teknis; tidak konsisten dengan B6 buyer.

**Saran perbaikan:** pakai `parseJsonResponse()` dan pertahankan pesan error server bila ada.

#### [ ] S6 — Simpan profil toko: tanpa loading, toast hilang, risiko partial-save `[Medium]`

**Lokasi:** `assets/js/seller-profile.js:30-73`

**Deskripsi:** Submit tidak men-disable tombol/menampilkan loading. Setelah sukses memakai `toast(...)` lalu `setTimeout(() => location.reload(), 400)` sehingga toast hilang (pola lama B4). Simpan dilakukan dua langkah (`sellers` lalu `users`); bila langkah kedua gagal, seller sudah tersimpan dan UI menampilkan error — state parsial.

**Dampak:** Double submit mungkin terjadi; user kehilangan feedback sukses; bisa ada ketidakkonsistenan profil toko vs profil user.

**Saran perbaikan:** tambah loading/disable, gunakan `setFlash()` sebelum reload, dan pertimbangkan urutan/penanganan rollback pesan yang lebih jelas (atau endpoint atomik).

#### [ ] S7 — Gambar seller tanpa fallback placeholder `[Medium]`

**Lokasi:** `assets/js/seller-products.js:57`, `assets/js/seller-dashboard.js:125`, `assets/js/seller-order-detail.js:44`, `assets/js/seller-product-detail.js:10-33`

**Deskripsi:** Halaman seller masih merender `<img src="...">` langsung tanpa `productImageSrc()`/`onerror="resetProductImage(this)"` (B16 baru diterapkan sisi pembeli).

**Dampak:** Gambar kosong/rusak tampil ikon broken image pada dasbor/produk/detail order/detail produk.

**Saran perbaikan:** gunakan helper placeholder yang sudah ada (`productImageSrc`, `resetProductImage`).

#### [ ] S8 — ID produk baru ditentukan dari snapshot klien `[Medium]`

**Lokasi:** `assets/js/seller-product-form.js:109-117`

**Deskripsi:** Produk baru memakai `id: Math.max(0, ...products.map(item => Number(item.id) || 0)) + 1` dari data snapshot yang terlihat klien. Snapshot seller tidak mencakup produk unpublished milik seller lain; juga ada risiko race saat dua sesi menambah produk bersamaan.

**Dampak:** Potensi tabrakan ID/ perilaku tidak terduga pada create bersamaan (meski server menolak konflik kepemilikan, UX tetap buruk).

**Saran perbaikan:** biarkan server/DB menentukan ID untuk produk baru (endpoint create khusus) atau kirim tanpa ID klien.

#### [ ] S9 — CSV ekspor memakai escaping HTML `[Medium]`

**Lokasi:** `assets/js/seller-dashboard.js:100-115`, `assets/js/seller-reports.js:93-109`

**Deskripsi:** Nama produk dimasukkan ke CSV dengan `escapeHTML(item.name)`, yang ditujukan untuk HTML. CSV akan berisi entitas seperti `&amp;` alih-alih `&`.

**Dampak:** Data CSV korup untuk nama produk yang mengandung karakter HTML.

**Saran perbaikan:** hapus `escapeHTML()` pada nilai CSV; cukup pertahankan escaping kutip ganda CSV (`"` -> `""`).

#### [ ] S10 — Nama file CSV berbasis tanggal UTC `[Medium]`

**Lokasi:** `assets/js/seller-dashboard.js:116-121`, `assets/js/seller-reports.js:111-116`

**Deskripsi:** Nama file memakai `new Date().toISOString().slice(0,10)` (UTC). Pada 00.00–06.59 WIB tanggal mundur satu hari.

**Dampak:** Nama file laporan bisa tertanggal kemarin untuk unduhan dini hari WIB.

**Saran perbaikan:** format tanggal lokal WIB (`en-CA`, `Asia/Jakarta`) seperti perbaikan B12.

#### [ ] S11 — UI toko ditangguhkan belum menonaktifkan aksi berisiko `[Medium]`

**Lokasi:** `assets/js/seller-common.js:12-24`, `assets/js/seller-product-form.js`, `assets/js/seller-products.js`, `assets/js/seller-profile.js`

**Deskripsi:** Banner suspend tampil, dan backend memang memblokir mutasi seller/produk (`assertSellerActive`). Namun tombol/form (tambah/ubah/hapus/restock/publish/profil) tetap aktif sehingga user baru mendapat error setelah submit.

**Dampak:** UX membingungkan; user mengira bisa menyimpan lalu gagal.

**Saran perbaikan:** saat `seller.isSuspended`, disable tombol mutasi dan tampilkan keterangan jelas; tetap pertahankan guard backend.

#### [ ] S12 — Detail laporan periode/markup subtitle kurang rapi `[Low]`

**Lokasi:** `seller/seller-reports.html:20-22`, `assets/js/seller-reports.js:67-78`

**Deskripsi:** `#reportSubtitle` ditempatkan setelah blok aksi di dalam header dengan struktur yang agak tidak konsisten; saat opsi "Semua waktu" dipilih subtitle menampilkan "Seluruh transaksi..." (OK) tapi label/value select perlu dipastikan konsisten dengan `rangeSelect.value` (`"all"`).

**Dampak:** Minor UX/kerapian tampilan.

**Saran perbaikan:** rapikan posisi subtitle dan pastikan teks periode konsisten untuk semua opsi.

#### [ ] S13 — Error handling notifikasi seller kurang spesifik `[Low]`

**Lokasi:** `assets/js/seller-notifications.js:55-77`

**Deskripsi:** Error fetch/JSON/non-auth ditampilkan sebagai toast generik dari `error.message`; tidak ada redirect 401 ke login seperti halaman lain.

**Dampak:** Saat sesi habis, penjual melihat error generik alih-alih diarahkan login.

**Saran perbaikan:** tangani 401 dengan flash+redirect; gunakan `parseJsonResponse()`.

### Catatan Verifikasi Penjual

- Snapshot live seller (`karanglaut@example.com`, sellerId=2): semua halaman `seller-*.html` mengembalikan JSON valid (`keys=14`), `currentUser.role=seller`, `sellerNotifications`/`reports` tersedia.
- `seller-dashboard.html` snapshot pertama pada uji curl menunjukkan body JSON valid; pengecekan manual field tetap menunjukkan `currentUser` ada (anomali tampilan skrip ringkas awal, bukan respon rusak).
- Ditemukan mismatch kolom dasbor secara statis: 6 `<th>` vs 7 `<td>` pada baris transaksi terbaru. **(S2 diperbaiki)**
- Ditemukan pemakaian `formatDate(event.time)` pada riwayat order seller (seharusnya `formatDateTime`). **(S1 diperbaiki)**
- Verifikasi perbaikan S1/S2: `node --check` lolos untuk `seller-order-detail.js` & `seller-dashboard.js`; header tabel kini 7 kolom = 7 sel data (`Pesanan,Tanggal,Pembeli,Produk,Nilai toko,Status,aksi`) dan empty state `colspan=7`; riwayat seller memakai `formatDateTime(event.time)`.
- Tidak ada commit/push untuk temuan ini; daftar ini hanya dokumentasi QA.
