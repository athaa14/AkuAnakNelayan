# AkuAnakNelayan

Marketplace hasil laut Pangandaran berbasis HTML, Tailwind CSS, JavaScript murni, PHP 8, dan MySQL. MySQL menjadi sumber data persisten untuk akun, toko, produk, pesanan, ulasan, keranjang, wishlist, kategori, pengaturan, dan konten. Browser tidak menggunakan LocalStorage atau data dummy sebagai fallback.

## Menjalankan

Fitur memerlukan PHP 8+, ekstensi `pdo_mysql` dan `fileinfo`, serta MySQL 8+. Aplikasi terhubung langsung ke MySQL melalui PHP/PDO; phpMyAdmin digunakan untuk membuat dan mengelola database, bukan sebagai server database.

Untuk menyiapkan database melalui phpMyAdmin:

1. Pastikan server MySQL berjalan, lalu buka phpMyAdmin.
2. Buat database bernama `aku_anak_nelayan` dengan collation `utf8mb4_unicode_ci`.
3. Pilih database tersebut, buka tab **Import**, lalu impor file `database/schema.sql`.
4. Sesuaikan `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, dan `DB_PASSWORD` di `.env` dengan kredensial MySQL yang dipakai PHP. Untuk hosting, gunakan host database dari penyedia hosting—bukan URL phpMyAdmin.
5. Jalankan seeder dari root proyek untuk mengisi data awal. Seeder juga membuat tabel yang belum ada:

```cmd
php database/seed.php
```

Seeder hanya dapat dijalankan lewat CLI. Seeder aman diulang: tabel yang belum ada dibuat dan setiap baris demo dimasukkan hanya jika belum ada. Migrasi satu kali juga memperbaiki status tayang produk demo yang dibuat oleh versi seeder sebelumnya; perubahan tersebut tidak diulang setelah penanda migrasi tersimpan. Perubahan skema awal juga tersedia di `database/migrations/001_initial_schema.sql`. Jangan menjalankan seeder melalui URL.

Dengan Laragon, jalankan **Start All**, buka Laragon Terminal, lalu jalankan dari root proyek:

```cmd
cd /d "D:\SATU UNIVERSITY\Semester 3\Web Programming\AnakNelayanFIX"
php -S 127.0.0.1:8000 router.php
```

Buka `http://127.0.0.1:8000/`; aplikasi menampilkan landing page publik yang bisa diakses semua peran. Dari landing page pengunjung dapat masuk atau mendaftar, lalu memilih alur pembeli, penjual, atau admin. Admin memakai nilai `APP_ADMIN_EMAIL` dan `APP_ADMIN_PASSWORD` pada environment server atau `.env`. Ganti password contoh sebelum digunakan dan jangan gunakan kredensial lokal pada jaringan publik. Environment variable server lebih diutamakan daripada `.env`.

Login, registrasi, dan semua data aplikasi menggunakan API PHP dengan session cookie HttpOnly dan token CSRF untuk perubahan data. Jalankan server dari root proyek agar URL API dan session cookie tersedia di `/api/`.

Halaman harus dibuka melalui server PHP; akses `file://` tidak didukung. Jika MySQL atau skema belum siap, aplikasi menampilkan pesan koneksi/skema dan tidak beralih ke data dummy browser.

### Foto Produk

Admin dan penjual dapat mengunggah foto utama produk; penjual juga dapat mengunggah foto dokumentasi tambahan. File JPG, PNG, atau WebP (maksimal 5 MB per file) disimpan di `uploads/products/`, sementara path relatifnya disimpan pada kolom `image` dan `proof_images` di MySQL. Pastikan folder tersebut dapat ditulis oleh PHP. Jika batas PHP lebih kecil, sesuaikan `upload_max_filesize` (minimal `5M`) dan `post_max_size` (minimal `8M`) pada `php.ini` Laragon yang aktif, lalu restart Laragon.

## Akun Demo

- Buyer: `andi@example.com` — password demo `1234`
- Seller: `nelayan@example.com` — password demo `1234`
- Admin: gunakan `APP_ADMIN_EMAIL` dan `APP_ADMIN_PASSWORD` di `.env` (nilai contoh: `admin@example.com` dan `ubah-password-anda`)

Seeder menyimpan password akun demo buyer dan seller sebagai hash password. Akun demo tersebut menggunakan password `1234`; password akun baru disimpan dalam bentuk hash dan diverifikasi server. Admin memakai nilai yang dikonfigurasi melalui environment.

Akun baru dapat dibuat melalui `register.html` sebagai Buyer. Formulir **Daftar sebagai Nelayan** juga membuat akun seller dan toko dalam satu transaksi.

Login menggunakan satu halaman di `login.html` yang terpisah dari folder peran. Setelah berhasil masuk, semua pengguna diarahkan ke landing page `index.php`; dari sana pembeli melanjutkan ke marketplace, penjual ke dasbor penjual, dan admin ke dasbor admin. Role Admin tidak dibuat melalui formulir register publik. Halaman `pembeli/content.html` menampilkan Bantuan, Tentang Kami, Kebijakan Privasi, Syarat dan Ketentuan, Pengiriman, serta Kontak yang isinya dapat diubah dari area admin.

### Akun Admin MySQL

Alamat email dan password admin adalah nilai `APP_ADMIN_EMAIL` dan `APP_ADMIN_PASSWORD` dari environment server atau file `.env`. Password tidak disimpan di source code. Sesi admin dikelola di server PHP dan dilindungi cookie HttpOnly serta token CSRF untuk perubahan data.

## Fitur

- Pencarian, filter kategori/lokasi/kesegaran, dan pengurutan produk
- Detail produk, galeri dokumentasi, penjual, stok, dan ulasan
- Unggah foto produk dan dokumentasi dari perangkat; path file tersimpan di MySQL
- Keranjang, checkout, pengurangan stok, wishlist, profil, dan pesanan
- Pembayaran transfer bank/e-wallet yang disimulasikan dengan kode struk; COD menampilkan tagihan pada detail pesanan
- Tracking status pesanan dengan alur yang terkontrol
- Portal penjual untuk ringkasan penjualan, inventaris, transaksi, laporan penjualan dengan ekspor CSV, dan profil toko
- Area admin untuk dasbor statistik, kelola pengguna, verifikasi penjual, moderasi produk/ulasan, transaksi lintas toko, laporan CSV, kategori, konten, dan pengaturan
- Moderasi produk admin dengan pencarian dan operasi CRUD MySQL melalui PHP/PDO
- Laporan penjualan penjual dengan statistik periode, produk terlaris, tabel transaksi, dan ekspor CSV
- Aksi stok cepat serta hapus produk yang belum pernah terjual pada portal penjual
- Penyimpanan semua domain aplikasi pada MySQL melalui API PHP; seeder hanya memasukkan data demo yang belum ada dan tidak mereset data pengguna
- Validasi form, tombol tampilkan password, pencarian/filter, serta interaksi DOM dan event untuk tugas kuliah

## Struktur

Halaman HTML dikelompokkan di folder `admin/`, `seller/`, dan `pembeli/` berdasarkan awalan nama file. Halaman umum berada di root: `index.php` (landing page), `login.html`, dan `register.html`. Tailwind CSS dimuat melalui CDN; `assets/css/style.css` menyimpan font dan gaya dasar. JavaScript tetap mengelola data dan bagian dinamis seperti kartu produk, keranjang, dan pesanan. Tailwind CDN memerlukan koneksi internet dan cocok untuk prototipe; gunakan proses build Tailwind untuk deployment produksi.

Foto bawaan produk tersimpan di `assets/images/products/`; foto unggahan tersimpan di `uploads/products/`. Sumber dan lisensi foto bawaan dicatat di [CREDITS.md](assets/images/products/CREDITS.md).
