# AkuAnakNelayan

Marketplace hasil laut Pangandaran berbasis HTML, Tailwind CSS, JavaScript murni, PHP 8, dan MySQL. MySQL menjadi sumber data persisten untuk akun, toko, produk, pesanan, ulasan, keranjang, wishlist, kategori, pengaturan, dan konten. Browser tidak menggunakan LocalStorage atau data dummy sebagai fallback.

## Menjalankan

Fitur memerlukan PHP 8+, ekstensi `pdo_mysql` dan `fileinfo`, serta MySQL 8+. Sesuaikan `.env` di root proyek dengan pengaturan MySQL lokal, menggunakan `.env.example` sebagai acuan. `.env` berisi rahasia dan tidak dimasukkan ke Git. Buat database dengan menjalankan `database/schema.sql` pada MySQL. Seeder juga membuat tabel yang belum ada dari skema tersebut sebelum memasukkan data:

```cmd
php database/seed.php
```

Seeder hanya dapat dijalankan lewat CLI. Seeder aman diulang: tabel yang belum ada dibuat dan setiap baris demo dimasukkan hanya jika belum ada. Migrasi satu kali juga memperbaiki status tayang produk demo yang dibuat oleh versi seeder sebelumnya; perubahan tersebut tidak diulang setelah penanda migrasi tersimpan. Perubahan skema awal juga tersedia di `database/migrations/001_initial_schema.sql`. Jangan menjalankan seeder melalui URL.

Dengan Laragon, jalankan **Start All**, buka Laragon Terminal, lalu jalankan dari root proyek:

```cmd
cd /d "D:\SATU UNIVERSITY\Semester 3\Web Programming\AnakNelayanFIX"
php -S 127.0.0.1:8000 router.php
```

Buka `http://127.0.0.1:8000/`; aplikasi akan mengarahkan ke login. Admin memakai nilai `APP_ADMIN_EMAIL` dan `APP_ADMIN_PASSWORD` pada environment server atau `.env`. Ganti password contoh sebelum digunakan dan jangan gunakan kredensial lokal pada jaringan publik. Environment variable server lebih diutamakan daripada `.env`.

Login, registrasi, dan semua data aplikasi menggunakan API PHP dengan session cookie HttpOnly dan token CSRF untuk perubahan data. Jalankan server dari root proyek agar URL API dan session cookie tersedia di `/api/`.

Halaman harus dibuka melalui server PHP; akses `file://` tidak didukung. Jika MySQL atau skema belum siap, aplikasi menampilkan pesan koneksi/skema dan tidak beralih ke data dummy browser.

### Migrasi Pelaporan

Jalankan `php database/seed.php` (atau terapkan `database/migrations/002_reports.sql` pada MySQL) untuk memastikan tabel `reports`, `seller_notifications`, dan kolom penangguhan pada `sellers` tersedia. Migrasi ini idempoten dan tidak menghapus data yang sudah ada.

### Alur Pelaporan Produk & Toko

1. **Pembeli**: pada `pembeli/product-detail.html`, klik **Laporkan Produk** atau **Laporkan Toko** pada kartu penjual. Pilih salah satu alasan yang tersedia (atau **Lainnya** dengan keterangan wajib), tambahkan keterangan opsional, lalu kirim. Riwayat laporan dapat dilihat di **Profil → Laporan Saya**. Satu akun tidak dapat mengirim laporan duplikat untuk target yang sama selama laporan sebelumnya masih aktif.
2. **Admin**: buka menu **Moderasi Laporan** (`admin/admin-complaints.html`) untuk melihat seluruh laporan beserta target, pelapor, alasan, keterangan, dan waktu. Tentukan status (`Diproses`, `Selesai`, `Ditolak`) dan aksi tindak lanjut:
   - **Peringatan**: mengirim notifikasi peringatan ke seller.
   - **Sembunyikan Produk**: menonaktifkan publikasi produk yang dilaporkan sehingga hilang dari katalog pembeli.
   - **Suspend Toko**: menangguhkan toko; seluruh produk toko disembunyikan dari katalog dan checkout ke toko tersebut ditolak, seller tetap dapat masuk untuk membaca notifikasi.
   - **Aktifkan Kembali**: memulihkan produk/toko yang sebelumnya disembunyikan atau ditangguhkan.
   - **Tolak Laporan**: menutup laporan tanpa tindakan terhadap seller.
   Aksi berat (`Suspend Toko`, `Sembunyikan Produk`, `Aktifkan Kembali`) mewajibkan catatan admin.
3. **Seller**: ikon lonceng pada navbar menampilkan jumlah notifikasi belum dibaca. Halaman `seller/seller-notifications.html` menampilkan laporan terhadap produk/toko sendiri beserta alasan, keputusan, dan catatan admin. Banner penangguhan juga tampil pada dashboard penjual bila toko di-suspend.

Seluruh perubahan laporan, status toko, dan notifikasi disimpan di MySQL dan dilindungi session cookie HttpOnly serta token CSRF.

### Foto Produk

Admin dan penjual dapat mengunggah foto utama produk; penjual juga dapat mengunggah foto dokumentasi tambahan. File JPG, PNG, atau WebP (maksimal 5 MB per file) disimpan di `uploads/products/`, sementara path relatifnya disimpan pada kolom `image` dan `proof_images` di MySQL. Pastikan folder tersebut dapat ditulis oleh PHP. Jika batas PHP lebih kecil, sesuaikan `upload_max_filesize` (minimal `5M`) dan `post_max_size` (minimal `8M`) pada `php.ini` Laragon yang aktif, lalu restart Laragon.

### Migrasi pesanan dan ulasan

Untuk database lama yang sudah menjalankan migrasi `002`, buat cadangan dahulu dan jalankan secara berurutan **sekali** pada database aplikasi: `database/migrations/003_order_recipients.sql`, `004_fractional_sales.sql`, lalu `005_review_visibility.sql`. Database baru dari `database/schema.sql` sudah menyertakan semua kolom. Di lingkungan demo, `php database/seed.php` juga menerapkan migrasi yang diperlukan sekaligus menambahkan data demo yang belum ada.

Harga berlaku per satuan produk (kg atau ton). Jumlah pembelian menggunakan kelipatan 0,1 satuan. Beli Sekarang tidak mengosongkan keranjang.

### Tes regresi transaksi

Dari direktori project, jalankan `lerd php tests/transactions.php` (atau `php tests/transactions.php` pada PHP lokal). Gunakan **server MySQL pengembangan** dengan izin membuat dan menghapus database uji, PHP CLI, `pdo_mysql`, `curl`, dan `proc_open`. Tes membuat database `qa_aan_*` dan server loopback sementara, lalu membersihkannya setelah selesai. Tes tidak membutuhkan kredensial admin asli.

## Akun Demo

- Buyer: `andi@example.com` — password demo `1234`
- Seller: `nelayan@example.com` — password demo `1234`
- Admin: gunakan `APP_ADMIN_EMAIL` dan `APP_ADMIN_PASSWORD` di `.env` (nilai contoh: `admin@example.com` dan `ubah-password-anda`)

Seeder menyimpan password akun demo buyer dan seller sebagai hash password. Akun demo tersebut menggunakan password `1234`; password akun baru disimpan dalam bentuk hash dan diverifikasi server. Admin memakai nilai yang dikonfigurasi melalui environment.

Akun baru dapat dibuat melalui `pembeli/register.html` sebagai Buyer. Formulir **Daftar sebagai Penjual** juga membuat akun seller dan toko dalam satu transaksi.

Login menggunakan satu halaman dan mengarahkan Buyer ke marketplace, Seller ke dashboard penjual, serta Admin ke dashboard admin. Role Admin tidak dibuat melalui formulir register publik. Halaman `pembeli/content.html` menampilkan Bantuan, Tentang Kami, Kebijakan Privasi, Syarat dan Ketentuan, Pengiriman, serta Kontak yang isinya dapat diubah dari area admin.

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
- Pelaporan produk dan toko oleh pembeli dengan pilihan alasan, tindak lanjut admin, serta notifikasi otomatis ke seller (termasuk peringatan, sembunyikan produk, dan penangguhan toko)
- Laporan penjualan penjual dengan statistik periode, produk terlaris, tabel transaksi, dan ekspor CSV
- Aksi stok cepat serta hapus produk yang belum pernah terjual pada portal penjual
- Penyimpanan semua domain aplikasi pada MySQL melalui API PHP; seeder hanya memasukkan data demo yang belum ada dan tidak mereset data pengguna
- Validasi form, tombol tampilkan password, pencarian/filter, serta interaksi DOM dan event untuk tugas kuliah

## Struktur

Halaman HTML dikelompokkan di folder `admin/`, `seller/`, dan `pembeli/` berdasarkan awalan nama file. Tailwind CSS dimuat melalui CDN; `assets/css/style.css` menyimpan font dan gaya dasar. JavaScript tetap mengelola data dan bagian dinamis seperti kartu produk, keranjang, dan pesanan. Tailwind CDN memerlukan koneksi internet dan cocok untuk prototipe; gunakan proses build Tailwind untuk deployment produksi.

Foto bawaan produk tersimpan di `assets/images/products/`; foto unggahan tersimpan di `uploads/products/`. Sumber dan lisensi foto bawaan dicatat di [CREDITS.md](assets/images/products/CREDITS.md).
