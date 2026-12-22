# **PRD (Product Requirements Document)**

## **AkuAnakNelayan**

### **1. Informasi Proyek**

**Nama Proyek:** AkuAnakNelayan

**Jenis Aplikasi:** Website Marketplace

**Platform:** Website

**Target Pengguna:**

- Pembeli atau konsumen hasil laut.
- Nelayan atau penjual hasil tangkapan laut.
- Pengelola atau administrator website.

**Teknologi yang Digunakan:**

- HTML sebagai struktur halaman.
- CSS untuk desain dan tampilan website.
- JavaScript untuk logika dan interaksi.
- PHP 8 dan MySQL 8 sebagai backend dan penyimpanan data persisten.
- Tailwind CSS via CDN untuk tampilan, Lucide Icons untuk ikon.
- Foto produk hasil laut sebagai konten visual.

**Batasan Teknologi:**\
Frontend dibuat menggunakan HTML, Tailwind CSS, dan Vanilla JavaScript tanpa framework JavaScript; backend memakai PHP 8 native tanpa framework dengan MySQL. Seluruh data produk, transaksi, akun, pesanan, laporan, dan notifikasi tersimpan di MySQL melalui API PHP.

### **2. Latar Belakang**

Pangandaran merupakan salah satu daerah yang memiliki potensi perikanan dan hasil laut. Banyak nelayan yang memperoleh hasil tangkapan setiap harinya, seperti ikan, udang, cumi-cumi, dan berbagai jenis hasil laut lainnya.

Namun, proses penjualan hasil tangkapan masih banyak dilakukan secara langsung melalui pasar, pengepul, atau pelanggan yang sudah dikenal. Hal tersebut membuat jangkauan pemasaran nelayan menjadi terbatas.

Oleh karena itu, dibuat sebuah website marketplace hasil laut yang dapat membantu nelayan memasarkan hasil tangkapannya secara online. Melalui website ini, pembeli dapat melihat produk yang tersedia, mengetahui jumlah stok, melihat informasi kesegaran dan waktu penangkapan, serta melakukan simulasi pembelian secara online.

Website ini diharapkan dapat menjadi media penghubung antara nelayan dan konsumen, sekaligus memperluas jangkauan pemasaran hasil laut Pangandaran.

### **3. Tujuan Proyek**

1. Membantu nelayan memasarkan hasil tangkapan secara online.
2. Memperluas jangkauan penjualan hasil laut.
3. Memudahkan pembeli menemukan dan membeli hasil laut.
4. Memberikan informasi stok produk secara jelas.
5. Memberikan informasi tanggal dan waktu penangkapan ikan.
6. Menampilkan dokumentasi hasil tangkapan sebagai pendukung kepercayaan pembeli.
7. Menyediakan fitur transaksi dan pemantauan status pesanan.
8. Membuat proses jual beli hasil laut menjadi lebih terorganisir.

### **4. Konsep dan Identitas Website**

**Konsep desain:** Modern Coastal Marketplace.

Website menggunakan konsep marketplace modern yang tetap memiliki identitas daerah pesisir dan perikanan. Tampilan harus terlihat profesional, bersih, sederhana, dan mudah digunakan.

**Karakter desain:**

- Modern dan elegan.
- Tidak terlalu ramai.
- Memiliki nuansa laut dan pesisir.
- Mengutamakan foto produk.
- Menggunakan tata letak yang konsisten.
- Memiliki navigasi yang mudah dipahami.
- Tidak menggunakan terlalu banyak animasi atau dekorasi.

**Warna utama:**

| Warna            | Kode    | Penggunaan                         |
| ---------------- | ------- | ---------------------------------- |
| Teal utama       | #0F766E | Tombol dan elemen penting          |
| Teal hover       | #115E59 | Hover tombol utama                 |
| Latar slate muda | #F8FAFC | Latar halaman                      |
| Putih            | #FFFFFF | Card dan form                      |
| Teks utama       | #1E293B | Heading dan teks utama             |
| Amber muda       | #FFFBEB | Highlight kontekstual seperti hero |

**Typography:**

- Plus Jakarta Sans untuk heading.
- Inter untuk teks dan informasi pendukung.

**Icon:**\
Menggunakan Lucide Icons agar bentuk ikon konsisten dan tidak menggunakan emoji sebagai pengganti ikon antarmuka.

### **5. Target Pengguna**

**A. Pembeli (Customer)**

Pembeli merupakan pengguna utama yang mengakses marketplace untuk mencari dan membeli hasil laut.

Kebutuhan pembeli:

- Melihat produk hasil laut.
- Mencari produk berdasarkan nama atau kategori.
- Melihat harga dan stok.
- Melihat tanggal dan waktu penangkapan.
- Mengetahui kondisi kesegaran produk.
- Melihat dokumentasi hasil tangkapan.
- Melihat profil dan rating penjual.
- Menambahkan produk ke keranjang dan favorit.
- Melakukan checkout.
- Melihat status pesanan.
- Memberikan ulasan produk.

**B. Penjual (Seller)**

Penjual merupakan nelayan atau pihak yang memasarkan hasil tangkapan melalui marketplace. Penjual dapat mengelola tokonya sendiri melalui portal penjual. Produk yang dikelola tetap menggunakan data produk bersama yang tampil di marketplace pembeli.

Informasi penjual:

- Nama toko.
- Nama nelayan atau pemilik toko.
- Lokasi penjual.
- Rating toko.
- Jumlah produk.
- Deskripsi toko.
- Informasi kontak dan foto profil toko.

Kebutuhan penjual:

- Melihat ringkasan penjualan dan pesanan yang perlu ditangani.
- Mengelola produk dan stok milik tokonya.
- Melihat detail dan memperbarui status pesanan sesuai alurnya.
- Mengubah informasi profil toko.
- Melihat data penjualan simulasi per periode.

**C. Administrator**

Administrator merupakan pihak yang bertugas mengelola dan memantau sistem. Role admin tersedia pada versi ini dengan area kerja terpisah yang memakai sistem desain dan sumber data yang sama dengan portal penjual.

Administrator dapat: masuk melalui halaman login yang sama, melihat dasbor statistik marketplace, mengelola akun pengguna (mengubah role dan status aktif), serta mempromosikan pengguna menjadi penjual beserta profil tokonya. Pengelolaan data memakai MySQL yang sama seperti halaman pembeli dan penjual.

Selain itu, administrator dapat memverifikasi toko, menyembunyikan/menghapus produk, memantau dan memproses transaksi lintas toko, memoderasi ulasan, menindaklanjuti laporan produk/toko dari pembeli serta memberi notifikasi dan sanksi kepada seller, melihat laporan penjualan serta mengekspornya ke CSV, mengelola kategori, mengubah konten hero dan halaman statis, serta mengatur biaya pengiriman simulasi dan kebijakan verifikasi penjual.

### **6. Struktur Halaman Website (Sitemap)**

Website memiliki halaman-halaman berikut:

| No. | Halaman         | File                |
| --- | --------------- | ------------------- |
| 1   | Beranda         | pembeli/index.html          |
| 2   | Daftar Produk   | pembeli/products.html       |
| 3   | Detail Produk   | pembeli/product-detail.html |
| 4   | Keranjang       | pembeli/cart.html           |
| 5   | Checkout        | pembeli/checkout.html       |
| 6   | Daftar Pesanan  | pembeli/orders.html         |
| 7   | Detail Pesanan  | pembeli/order-detail.html   |
| 8   | Favorit         | pembeli/wishlist.html       |
| 9   | Profil Pengguna | pembeli/profile.html        |
| 10  | Login           | pembeli/login.html          |
| 11  | Register        | pembeli/register.html       |
| 12  | Dashboard Penjual | seller/seller-dashboard.html |
| 13  | Produk Penjual | seller/seller-products.html |
| 14  | Detail Produk Penjual | seller/seller-product-detail.html |
| 15  | Form Produk | seller/seller-product-form.html |
| 16  | Transaksi Penjual | seller/seller-orders.html |
| 17  | Detail Transaksi Penjual | seller/seller-order-detail.html |
| 18  | Profil Toko | seller/seller-profile.html |
| 19  | Dashboard Admin | admin/admin-dashboard.html |
| 20  | Kelola Pengguna | admin/admin-users.html |
| 21  | Verifikasi Penjual | admin/admin-sellers.html |
| 22  | Moderasi Produk | admin/admin-products.html |
| 23  | Semua Transaksi | admin/admin-orders.html |
| 24  | Detail Transaksi Admin | admin/admin-order-detail.html |
| 25  | Moderasi Ulasan | admin/admin-reviews.html |
| 26  | Laporan Penjualan | admin/admin-reports.html |
| 27  | Kategori Produk | admin/admin-categories.html |
| 28  | Konten Website | admin/admin-content.html |
| 29  | Pengaturan Admin | admin/admin-settings.html |
| 30  | Halaman Informasi | pembeli/content.html |
| 31  | Pratinjau Produk Admin | admin/admin-product-preview.html |
| 32  | Pembayaran      | pembeli/payment.html        |
| 33  | Notifikasi Laporan Penjual | seller/seller-notifications.html |
| 34  | Moderasi Laporan Pengguna | admin/admin-complaints.html |

Login menggunakan satu halaman tanpa pilihan peran dan mengarahkan pengguna berdasarkan role akun: buyer ke beranda marketplace, seller ke dashboard penjual, dan admin ke dashboard admin. Register biasa otomatis membuat akun pembeli; tautan **Daftar sebagai Penjual** membuka formulir yang sama dengan tambahan informasi awal toko. Pendaftaran publik tidak dapat membuat akun admin. Halaman `content.html` menampilkan konten statis (Bantuan, Tentang Kami, Kebijakan Privasi, Syarat dan Ketentuan, Pengiriman, dan Kontak) yang dapat diubah dari area admin.

Halaman tambahan yang dapat dikembangkan:

- Bantuan.
- Tentang Kami.
- Kebijakan Privasi.
- Syarat dan Ketentuan.
- Sistem notifikasi dan chat.

### **7. Kebutuhan Fitur Website**

#### **7.1 Beranda (Homepage)**

Halaman beranda merupakan halaman utama yang pertama kali dilihat pengguna.

Komponen yang harus tersedia:

1. Navbar.
   - Logo website.
   - Menu Beranda.
   - Menu Produk.
   - Menu Pesanan.
   - Menu Favorit.
   - Menu Keranjang.
   - Menu Profil.
   - Tombol Login/Register jika belum login.
2. Hero Banner.
   - Menampilkan gambar hasil laut atau aktivitas nelayan.
   - Judul utama yang menarik.
   - Deskripsi singkat marketplace.
   - Tombol Lihat Produk.
3. Search Bar.
   - Mencari produk berdasarkan nama.
   - Contoh: Ikan Tuna, Udang, Cumi, Ikan Kakap.
   - Hasil pencarian menampilkan produk yang sesuai.
4. Kategori Produk.
   - Ikan.
   - Udang.
   - Cumi-cumi.
   - Kepiting.
   - Kerang.
   - Hasil Laut Lainnya.
5. Produk Terbaru.
   - Menampilkan produk yang baru ditambahkan.
   - Menampilkan foto produk.
   - Nama produk.
   - Harga per kilogram.
   - Stok tersedia.
   - Lokasi penjual.
   - Status kesegaran.
6. Produk Terlaris.
   - Menampilkan produk dengan jumlah penjualan tertinggi berdasarkan data transaksi di MySQL.
7. Informasi Keunggulan.
   - Hasil tangkapan nelayan.
   - Informasi stok yang jelas.
   - Dokumentasi hasil tangkapan.
   - Informasi penjual.
8. Footer.
   - Informasi website.
   - Kontak.
   - Navigasi.
   - Copyright.

#### **7.2 Halaman Daftar Produk**

Halaman ini menampilkan seluruh produk hasil laut yang tersedia.

Informasi yang ditampilkan pada setiap kartu produk:

- Foto produk.
- Nama produk.
- Harga per kilogram.
- Stok tersedia.
- Satuan stok (kg atau ton).
- Status kesegaran.
- Tanggal penangkapan.
- Lokasi penjual.
- Rating produk atau toko.
- Tombol Detail Produk.
- Tombol Favorit.

Fitur tambahan:

- Pencarian produk.
- Filter kategori.
- Filter harga.
- Filter lokasi.
- Filter status kesegaran.
- Pengurutan harga terendah.
- Pengurutan harga tertinggi.
- Pengurutan produk terbaru.
- Pengurutan produk terlaris.

Contoh tampilan informasi produk:

| Informasi         | Contoh           |
| ----------------- | ---------------- |
| Nama Produk       | Ikan Tuna        |
| Harga             | Rp45.000/kg      |
| Stok              | 120 kg           |
| Tanggal Tangkapan | 24 November 2026 |
| Waktu Tangkapan   | 05.30 WIB        |
| Kesegaran         | Sangat Segar     |
| Lokasi            | Pangandaran      |
| Penjual           | Nelayan Bahari   |

#### **7.3 Halaman Detail Produk**

Halaman detail produk menampilkan informasi produk secara lengkap.

Informasi yang harus tersedia:

**A. Informasi Produk**

- Foto utama produk.
- Galeri foto produk.
- Nama produk.
- Kategori.
- Harga per kilogram.
- Stok tersedia.
- Deskripsi produk.
- Lokasi asal produk.

**B. Informasi Kesegaran**

Setiap produk wajib menampilkan informasi kesegaran.

Contoh status:

- Sangat Segar.
- Segar.
- Perlu Segera Diolah.

Status kesegaran harus berdasarkan informasi kondisi produk yang diberikan penjual, bukan hanya berdasarkan tanggal penangkapan.

**C. Informasi Penangkapan**

- Tanggal penangkapan.
- Waktu penangkapan.
- Lokasi penangkapan.
- Nama nelayan atau penjual.

**D. Dokumentasi Hasil Tangkapan**

Untuk meningkatkan kepercayaan pembeli, setiap produk sebaiknya memiliki dokumentasi pendukung.

Contoh dokumentasi:

1. Foto hasil tangkapan nelayan.
2. Foto proses penimbangan.
3. Foto penyimpanan hasil tangkapan menggunakan es.
4. Foto kondisi produk sebelum dikirim.

Setiap dokumentasi memiliki keterangan singkat.

Contoh:

| Dokumentasi      | Keterangan                     |
| ---------------- | ------------------------------ |
| Foto Tangkapan   | Hasil tangkapan nelayan        |
| Foto Penimbangan | Bukti berat produk             |
| Foto Penyimpanan | Produk disimpan menggunakan es |

Dokumentasi merupakan bukti pendukung yang diunggah oleh penjual dan belum tentu merupakan bukti yang terverifikasi secara independen.

**E. Informasi Penjual**

- Nama toko.
- Foto profil toko.
- Lokasi toko.
- Rating toko.
- Jumlah produk yang dijual.
- Tombol Lihat Toko.

**F. Ulasan Pembeli**

- Nama pembeli.
- Rating bintang.
- Komentar.
- Tanggal ulasan.
- Foto ulasan jika tersedia.

**G. Fitur Pembelian**

- Input jumlah pembelian.
- Tombol tambah jumlah.
- Tombol kurangi jumlah.
- Validasi jumlah pembelian.
- Tombol Tambah ke Keranjang.
- Tombol Beli Sekarang.
- Tombol Tambahkan ke Favorit.

Jumlah pembelian tidak boleh melebihi stok yang tersedia.

**H. Pelaporan Produk dan Toko**

- Halaman detail produk menyediakan tombol **Laporkan Produk** dan **Laporkan Toko** (pada kartu informasi penjual) yang tersedia bagi pembeli yang sudah masuk.
- Modal laporan menyediakan opsi alasan yang ditentukan dan divalidasi server:
  - Produk: informasi menyesatkan, produk rusak/tidak segar, foto tidak sesuai, harga tidak wajar, produk terlarang, lainnya.
  - Toko: indikasi penipuan, sikap kasar/pelecehan, identitas palsu, spam/promosi tidak sah, pelanggaran kebijakan, lainnya.
- Opsi **Lainnya** mewajibkan keterangan; keterangan tambahan maksimal 1000 karakter.
- Laporan menyimpan snapshot nama target, identitas pelapor, alasan, keterangan, status, dan waktu pembuatan.
- Satu akun pembeli tidak dapat mengirim laporan duplikat untuk target yang sama selama laporan sebelumnya belum ditutup.
- Pembeli dapat melihat riwayat laporan dan status tindak lanjutnya pada **Profil → Laporan Saya**.

#### **7.4 Keranjang Belanja (Cart)**

Halaman keranjang menampilkan produk yang dipilih pembeli.

Fitur:

- Menampilkan produk dalam keranjang.
- Menampilkan foto produk.
- Menampilkan nama produk.
- Menampilkan harga.
- Menampilkan jumlah pembelian.
- Mengubah jumlah produk.
- Menghapus produk.
- Menghitung subtotal.
- Menghitung total belanja.
- Memilih produk yang ingin dibeli.
- Tombol Checkout.

Ketentuan:

- Jumlah produk tidak boleh melebihi stok.
- Jika stok habis, produk tidak dapat dibeli.
- Total harga dihitung otomatis menggunakan JavaScript.

#### **7.5 Checkout**

Halaman checkout digunakan untuk menyelesaikan simulasi pembelian.

Informasi yang ditampilkan:

**A. Informasi Pembeli**

- Nama penerima.
- Nomor telepon.
- Alamat pengiriman.
- Catatan untuk penjual.

**B. Ringkasan Pesanan**

- Nama produk.
- Jumlah pembelian.
- Harga produk.
- Subtotal.
- Biaya pengiriman dummy.
- Total pembayaran.

**C. Metode Pembayaran**

- Transfer Bank (simulasi).
- E-Wallet (simulasi).
- COD (simulasi).

**D. Tombol Konfirmasi Pesanan**

Ketika pembeli melakukan konfirmasi:

1. Sistem memvalidasi data.
2. Sistem mengelompokkan item keranjang berdasarkan toko dan membuat satu transaksi/ID pesanan per toko.
3. Transfer Bank dan E-Wallet membuat transaksi berstatus Belum Dibayar, lalu mengarahkan pembeli ke halaman pembayaran simulasi.
4. Biaya pengiriman dihitung per transaksi/toko.
5. Setelah pembeli mengonfirmasi pembayaran simulasi, pesanan menjadi Dikemas dan pembeli mendapat kode struk serta nominal pembayaran.
6. COD langsung membuat pesanan berstatus Dikemas dan mengarahkan pembeli ke detail pesanan dengan kode struk serta nominal yang dibayar saat barang diterima.

Catatan: Tidak ada pembayaran uang sungguhan atau integrasi payment gateway. COD baru dicatat lunas saat pesanan selesai diterima.

#### **7.6 Halaman Daftar Pesanan**

Halaman ini menampilkan seluruh transaksi yang pernah dilakukan pengguna.

Status pesanan:

| Status           | Keterangan                                                 |
| ---------------- | ---------------------------------------------------------- |
| Belum Dibayar    | Pesanan dibuat tetapi belum dibayar                        |
| Dikemas          | Pembayaran sudah dikonfirmasi dan pesanan sedang disiapkan |
| Dikirim          | Pesanan sudah diserahkan untuk pengiriman                  |
| Dalam Perjalanan | Pesanan sedang menuju alamat pembeli                       |
| Selesai          | Pesanan telah diterima                                     |
| Dibatalkan       | Pesanan dibatalkan                                         |

Fitur:

- Daftar pesanan.
- Filter berdasarkan status.
- Nomor pesanan.
- Tanggal transaksi.
- Total pembayaran.
- Detail produk.
- Tombol Lihat Detail.

#### **7.7 Detail Pesanan dan Tracking**

Halaman ini menampilkan informasi lengkap pesanan.

Informasi:

- Nomor pesanan.
- Tanggal transaksi.
- Nama produk.
- Jumlah pembelian.
- Total pembayaran.
- Alamat pengiriman.
- Metode pembayaran.
- Status pesanan.

Tracking ditampilkan menggunakan timeline.

Contoh:

1. Pesanan dibuat.
2. Pembayaran dikonfirmasi.
3. Pesanan dikemas.
4. Pesanan dikirim.
5. Pesanan dalam perjalanan.
6. Pesanan selesai.

Setiap perubahan status menampilkan waktu perubahan berdasarkan simulasi.

Status tidak boleh berubah secara acak. Perubahan harus mengikuti urutan yang masuk akal.

#### **7.8 Halaman Favorit (Wishlist)**

Halaman favorit menampilkan produk yang disimpan pembeli.

Fitur:

- Menambahkan produk ke favorit.
- Menghapus produk dari favorit.
- Melihat detail produk.
- Menambahkan produk ke keranjang.
- Menampilkan informasi stok.

Jika produk sudah tidak tersedia, tampilkan status produk habis.

#### **7.9 Halaman Profil**

Halaman profil menampilkan informasi pengguna.

Informasi:

- Foto profil.
- Nama lengkap.
- Email.
- Nomor telepon.
- Alamat.
- Tanggal bergabung.

Fitur:

- Melihat profil.
- Mengubah informasi profil.
- Menyimpan perubahan.
- Melihat riwayat pesanan.
- Logout.

#### **7.10 Halaman Login**

Komponen:

- Email.
- Password dengan tombol tampil/sembunyikan.
- Tombol Login.
- Link Register.
- Tidak ada pilihan jenis akun; dashboard tujuan ditentukan dari role akun.
- Role admin dikenali otomatis dan diarahkan ke `admin-dashboard.html`.

Validasi:

- Input tidak boleh kosong.
- Format email harus benar jika menggunakan email.
- Akun harus tersedia dan aktif di MySQL.

Login diverifikasi oleh server PHP dengan password hash dan sesi HttpOnly. Jangan menyimpan password asli atau informasi sensitif di browser.

#### **7.11 Halaman Register**

Komponen:

- Nama lengkap, email, nomor telepon, alamat, password, dan konfirmasi password.
- Tombol **Daftar sebagai Pembeli** untuk registrasi buyer biasa.
- Tautan **Daftar sebagai Penjual** yang membuka mode pendaftaran seller pada halaman yang sama; mode tersebut menambahkan nama toko, deskripsi, dan lokasi toko.
- Link Login.

Validasi:

- Semua input wajib diisi.
- Email tidak boleh digunakan oleh akun lain.
- Password dan konfirmasi password harus sama.
- Role buyer ditetapkan otomatis untuk registrasi biasa; role seller hanya diberikan melalui jalur pendaftaran penjual.
- Semua field wajib diisi, format email dan nomor telepon divalidasi, password minimal 4 karakter, dan konfirmasi harus sama.
- Jika mendaftar sebagai penjual, pengguna wajib mengisi nama, deskripsi, dan lokasi toko.
- Data akun disimpan sebagai data simulasi tanpa password asli.

#### **7.12 Portal Penjual**

Portal penjual adalah area kerja yang terpisah dari navigasi pembeli, tetapi tetap menggunakan sistem desain dan sumber data produk yang sama. Semua daftar, statistik, dan tindakan penjual harus dibatasi ke toko milik akun yang sedang masuk.

##### **7.12.1 Dashboard Penjual**

Dashboard menjadi halaman awal setelah penjual masuk. Tampilkan ringkasan yang berguna untuk operasional harian, bukan sekadar dekorasi:

- Kartu ringkasan: omzet periode berjalan, jumlah pesanan aktif, produk aktif, dan produk stok menipis.
- Pemilih rentang waktu yang jelas, minimal 7 hari dan 30 hari. Perubahan rentang memperbarui statistik.
- Grafik penjualan sederhana dengan label tanggal dan nilai; gunakan data yang dapat ditelusuri ke transaksi dummy.
- Tabel transaksi terbaru: nomor pesanan, tanggal, nama pembeli, ringkasan produk, nilai pesanan milik toko, status, dan aksi untuk melihat detail.
- Ringkasan stok: produk dengan stok rendah atau habis, jumlah stok, dan tautan ke pengelolaan produk.
- Empty state yang informatif jika toko belum memiliki produk atau transaksi.

Omzet dihitung dari item milik penjual dalam pesanan yang sudah dibayar dan tidak dibatalkan. Pesanan belum dibayar dan dibatalkan tidak masuk omzet. Kartu dan grafik harus menggunakan aturan hitung yang sama.

Status stok menipis berarti stok lebih dari nol dan paling banyak 5 unit; produk dengan stok nol berstatus habis. Jumlah pesanan aktif dihitung dari transaksi penjual yang sudah dibayar dan belum selesai atau dibatalkan.

##### **7.12.2 Produk Penjual**

Halaman produk menampilkan inventaris toko sendiri dalam tabel responsif, dengan pencarian dan filter sederhana.

Kolom minimum:

- Nama dan foto produk.
- Kategori.
- Harga per kilogram.
- Stok dan satuan.
- Status publikasi (Aktif atau Disembunyikan).
- Status stok (Tersedia, Stok Menipis, atau Habis).
- Tanggal penangkapan atau pembaruan terakhir.
- Aksi: detail, ubah, dan sembunyikan.

Penjual dapat menambah dan mengubah produk melalui form. Field mencakup nama, kategori, harga, stok, satuan, deskripsi, status kesegaran, tanggal/waktu/lokasi tangkapan, foto utama, dan dokumentasi pendukung. Harga dan stok harus berupa angka valid; harga lebih besar dari nol dan stok tidak negatif. Produk yang disembunyikan tidak muncul di katalog pembeli dan tidak dapat dibeli. Produk yang sudah direferensikan transaksi lama tidak dihapus permanen; penjual dapat menyembunyikannya.

Stok yang disunting penjual langsung menjadi stok katalog pembeli karena tersimpan di MySQL. Detail produk menampilkan pratinjau sebagaimana dilihat pembeli serta informasi lengkap produk dan dokumentasinya.

##### **7.12.3 Transaksi Penjual**

Halaman transaksi menampilkan pesanan yang seluruh itemnya berasal dari toko aktif. Checkout memisahkan produk dari beberapa toko menjadi transaksi berbeda, sehingga setiap penjual mengelola status pemenuhan dan nilai transaksi tokonya sendiri.

Fitur:

- Tabel transaksi dengan pencarian nomor pesanan dan filter status.
- Informasi nomor pesanan, waktu, nama pembeli, item dan jumlah, nilai item penjual, serta status.
- Halaman detail transaksi berisi ringkasan item penjual, alamat yang diperlukan untuk simulasi pengiriman, metode pembayaran, catatan pembeli jika tersedia, serta riwayat status.
- Pesanan belum dibayar bersifat baca-saja bagi penjual.
- Setelah pembayaran dikonfirmasi, penjual dapat memproses pesanan dan memperbarui status sesuai alur: Dikemas → Dikirim → Dalam Perjalanan → Selesai. Status selesai pada demonstrasi dapat diperbarui oleh pembeli atau data simulasi; penjual tidak boleh melompati tahapan.
- Transaksi yang dibatalkan tidak dapat diproses kembali.

##### **7.12.4 Profil Penjual**

Halaman profil toko menampilkan dan mengizinkan perubahan pada nama toko, nama pemilik, deskripsi, lokasi, nomor kontak, dan foto profil toko. Email akun ditampilkan sebagai identitas akun dan tidak diubah dari form profil toko. Perubahan disimpan ke MySQL dan tercermin pada informasi penjual di halaman produk pembeli.

##### **7.12.5 Notifikasi Laporan dan Status Penangguhan Toko**

- Navbar penjual menampilkan badge jumlah notifikasi belum dibaca yang mengarah ke `seller-notifications.html`.
- Halaman notifikasi menampilkan daftar laporan terhadap produk/toko milik penjual: jenis target, nama target, alasan laporan, keterangan pelapor, waktu, status, aksi admin, dan catatan admin; seller dapat menandai notifikasi sebagai sudah dibaca.
- Bila toko di-suspend, dashboard penjual menampilkan banner penangguhan beserta alasannya, seluruh produk toko disembunyikan dari katalog pembeli, checkout ke toko tersebut ditolak, dan perubahan produk oleh seller diblokir. Akun seller tetap dapat masuk untuk membaca notifikasi dan alasan penangguhan.
- Bila produk disembunyikan akibat laporan, produk tersebut tidak tampil di katalog pembeli hingga admin mengaktifkannya kembali.

#### **7.12.6 Login dan Register Penjual**

- Login memakai satu halaman bersama tanpa pilihan role; role dideteksi otomatis dari akun.
- Register penjual membuat akun berperan `seller` dan profil toko yang terhubung ke akun tersebut.
- Setelah login, buyer diarahkan ke beranda pembeli dan seller ke dashboard penjual.
- Pembeli yang membuka URL portal penjual diarahkan ke login atau halaman yang sesuai; akun tanpa peran penjual tidak dapat melihat atau mengubah data penjual.
- Sediakan akun penjual demo beserta cara masuk pada README untuk pengujian lokal. Password tidak disimpan sebagai data akun.
- Dashboard dan autentikasi role Admin tersedia melalui `admin-dashboard.html`; pembuatan akun admin tidak tersedia melalui formulir register publik.

#### **7.13 Area Admin**

Area admin memakai sistem desain dan sumber data yang sama dengan portal penjual. Akun admin mendapat **sidebar kiri** tetap dengan top bar bertanda "Area Admin" yang memuat nama Administrator, tautan **Lihat marketplace**, dan tombol **Keluar**; area ini hanya dapat diakses oleh role `admin` yang aktif.

##### **7.13.1 Dashboard Admin**

- Kartu ringkasan: jumlah pengguna, jumlah toko, produk tayang, pesanan aktif, dan omzet periode berjalan.
- Pemilih rentang 7 hari dan 30 hari yang memperbarui statistik dan grafik.
- Grafik penjualan sederhana bersumber dari seluruh transaksi yang dibayar dan tidak dibatalkan, tanpa dependensi chart tambahan.
- Tabel transaksi terbaru lintas toko: nomor pesanan, tanggal, pembeli, toko, produk, total, dan status.
- Ringkasan produk dengan stok menipis atau habis dari seluruh toko.
- Aturan omzet dan pesanan aktif mengikuti aturan yang sama dengan dashboard penjual.

##### **7.13.2 Kelola Pengguna**

- Tabel seluruh akun dengan pencarian nama/email, filter role, dan filter status.
- Administrator dapat mengubah role (`buyer`, `seller`, `admin`) serta mengaktifkan/menonaktifkan akun.
- Promosi menjadi `seller` membuka formulir nama toko, lokasi, dan deskripsi; profil toko disimpan ke key `sellers`.
- Administrator tidak dapat menonaktifkan akun sendiri atau menurunkan role admin terakhir yang masih aktif.
- Akun yang dinonaktifkan ditolak saat login dan sesinya dihapus pada pemeriksaan role berikutnya.

##### **7.13.3 Verifikasi Penjual**

- Tabel seluruh toko dengan pencarian, jumlah produk, rating, dan status verifikasi.
- Administrator dapat memverifikasi atau membatalkan verifikasi toko.
- Jika pengaturan verifikasi diaktifkan, produk dari toko yang belum terverifikasi tidak muncul di katalog pembeli.

##### **7.13.4 Moderasi Produk dan Ulasan**

- Administrator melihat seluruh produk lintas toko dengan filter toko, kategori, stok, dan publikasi.
- Produk dapat disembunyikan/ditampilkan; penghapusan permanen hanya untuk produk yang tidak direferensikan transaksi lama.
- Ulasan dapat disembunyikan/ditampilkan atau dihapus; ulasan tersembunyi tidak tampil pada detail produk.

##### **7.13.5 Transaksi Lintas Toko**

- Administrator melihat seluruh pesanan dengan pencarian nomor/pembeli, filter toko, dan filter status.
- Detail transaksi menampilkan item snapshot, pembeli, toko, alamat, metode pembayaran, catatan, dan riwayat status.
- Pembayaran checkout baru dikonfirmasi pembeli melalui halaman pembayaran simulasi; administrator dapat membatalkan pesanan sebelum status `Selesai`.
- Pembatalan mencatat riwayat dan mengembalikan stok sekali saja menggunakan penanda `stockRestored`; status tidak boleh melompati alur.

##### **7.13.6 Laporan, Kategori, dan Konten**

- Laporan penjualan merangkum omzet, pesanan, item terjual, dan kontribusi per toko untuk rentang 7 hari, 30 hari, atau seluruh waktu; tersedia ekspor CSV.
- Kategori dapat ditambah, diubah, dan dihapus jika tidak digunakan; perubahan nama kategori memperbarui produk terkait serta filter katalog dan form penjual.
- Konten hero beranda dan halaman statis (`content.html`) dapat diubah administrator.

##### **7.13.7 Pengaturan**

- Biaya pengiriman per toko untuk checkout simulasi dapat diubah dan langsung dipakai transaksi baru.
- Pengaturan kebijakan verifikasi penjual dapat diaktifkan/dinonaktifkan.
- Reset data tidak tersedia untuk melindungi data MySQL; administrator dapat mengubah biaya pengiriman dan kebijakan verifikasi langsung dari halaman pengaturan.

##### **7.13.8 Moderasi Laporan Pengguna**

- Sidebar admin memuat menu **Moderasi Laporan** (`admin-complaints.html`) dengan badge jumlah laporan berstatus `Baru`.
- Tabel laporan menampilkan jenis target (produk/toko), nama target, pelapor, alasan, ringkasan keterangan, waktu, status, dan aksi.
- Filter tersedia untuk jenis target, status (`Baru`, `Diproses`, `Selesai`, `Ditolak`), dan pencarian teks.
- Panel detail menampilkan alasan lengkap, keterangan pelapor, riwayat status, serta form tindak lanjut: status, aksi (`Peringatan`, `Sembunyikan Produk`, `Suspend Toko`, `Aktifkan Kembali`, `Tolak Laporan`), dan catatan admin.
- Catatan admin wajib diisi untuk aksi `Sembunyikan Produk`, `Suspend Toko`, dan `Aktifkan Kembali`.
- Setiap tindak lanjut berjalan dalam satu transaksi MySQL: memperbarui laporan, menerapkan efek ke produk/toko bila perlu, dan menciptakan notifikasi seller yang memuat alasan laporan serta keputusan admin.

### **8. Struktur Data MySQL**

Seluruh data awal dibuat menggunakan JavaScript.

Jumlah data yang disarankan:

| Jenis Data         | Jumlah              |
| ------------------ | ------------------- |
| Produk             | 24–30               |
| Penjual            | 6–8                 |
| Pengguna           | 5–10                |
| Pesanan            | 8–12                |
| Ulasan             | 20–30               |
| Dokumentasi produk | 2–3 foto per produk |

#### **8.1 Data Produk**

Setiap produk minimal memiliki:

```
{
  id: 1,
  name: "Ikan Tuna",
  category: "Ikan",
  price: 45000,
  stock: 120,
  stockUnit: "kg",
  freshness: "Sangat Segar",
  catchDate: "2026-11-24",
  catchTime: "05:30",
  catchLocation: "Perairan Pangandaran",
  description: "Ikan tuna hasil tangkapan nelayan Pangandaran.",
  sellerId: 1,
  image: "assets/images/tuna.jpg",
  proofImages: [
    "assets/images/tuna-catch.jpg",
    "assets/images/tuna-weighing.jpg",
    "assets/images/tuna-storage.jpg"
  ],
  rating: 4.8,
  sold: 45,
  isAvailable: true,
  isPublished: true,
  updatedAt: "2026-11-24T10:00:00"
}
```

#### **8.2 Data Penjual**

```
{
  id: 1,
  ownerUserId: 3,
  shopName: "Nelayan Bahari",
  ownerName: "Budi Santoso",
  location: "Pangandaran",
  phone: "081234567890",
  profileImage: "assets/images/sellers/nelayan-bahari.jpg",
  rating: 4.8,
  totalProducts: 8,
  description: "Menyediakan hasil tangkapan laut langsung dari nelayan.",
  joinedAt: "2026-11-01"
}
```

`ownerUserId` menghubungkan satu profil toko dengan akun penjual. Produk memiliki `sellerId` sebagai pemilik. Nilai `totalProducts` diturunkan dari produk yang aktif agar tidak berbeda dari inventaris. Field `isVerified` menandakan status verifikasi admin; toko demo awal bernilai `true`, sedangkan toko hasil register atau promosi admin bernilai `false` sampai diverifikasi.

#### **8.3 Data Pengguna**

Setiap pengguna memiliki field `role` dengan nilai `buyer`, `seller`, atau `admin`. Akun penjual harus memiliki relasi ke profil toko melalui `sellerId`. Akun admin tidak memerlukan `sellerId`. Field opsional `isActive` (nilai default `true`) dipakai administrator untuk menonaktifkan akses login. Jangan menyimpan password asli pada data seeder atau browser; gunakan hash password di MySQL.

```
{
  id: 3,
  name: "Budi Santoso",
  email: "nelayan@example.com",
  phone: "081234567890",
  role: "seller",
  sellerId: 1,
  profileImage: "assets/images/profile/nelayan.jpg"
}
```

Contoh akun admin:

```
{
  id: "admin-demo-1",
  name: "Administrator",
  email: "admin@example.com",
  phone: "081200000000",
  role: "admin",
  isActive: true
}
```

#### **8.4 Data Pesanan**

Setiap pesanan memiliki satu `sellerId`; setiap item juga menyimpan `sellerId` dan salinan nama, harga, serta jumlah saat checkout. Ini menjaga detail dan laporan transaksi tetap benar walaupun harga atau data produk berubah kemudian. Checkout memecah keranjang multi-toko menjadi pesanan terpisah per penjual. Nilai transaksi penjual dihitung dari subtotal item sebelum biaya pengiriman.

```
{
  id: "ORD-001",
  userId: 1,
  sellerId: 1,
  products: [
    {
      productId: 1,
      sellerId: 1,
      name: "Ikan Tuna",
      price: 45000,
      quantity: 2,
      subtotal: 90000
    }
  ],
  shippingAddress: "Pangandaran, Jawa Barat",
  paymentMethod: "Transfer Bank",
  subtotal: 90000,
  shippingCost: 10000,
  total: 100000,
  status: "Dikemas",
  createdAt: "2026-11-24T10:00:00",
  history: []
}
```

Data awal sebaiknya memuat beberapa pesanan untuk setiap toko demo dengan status yang bervariasi, termasuk pesanan belum dibayar, sedang diproses, selesai, dan dibatalkan. Setidaknya satu toko memiliki produk stok menipis dan produk habis agar dashboard dapat diuji.

#### **8.5 Data Ulasan**

```
{
  id: 1,
  productId: 1,
  userName: "Andi",
  rating: 5,
  comment: "Produk sesuai dengan deskripsi.",
  date: "2026-11-24",
  image: null,
  isHidden: false
}
```

Field opsional `isHidden` dipakai administrator untuk menyembunyikan ulasan tanpa menghapusnya dari riwayat data.

#### **8.6 Tabel Pelaporan dan Notifikasi**

`reports` menyimpan laporan pembeli: `id`, `target_type` (`product`/`seller`), `target_id`, `target_name` (snapshot), `reporter_user_id`, `reporter_name`, `reason_code`, `reason_label`, `detail`, `status` (`Baru`/`Diproses`/`Selesai`/`Ditolak`), `admin_action`, `admin_note`, `reviewed_by`, `created_at`, dan `updated_at`.

`seller_notifications` menyimpan pemberitahuan tindak lanjut untuk seller: `id`, `seller_id`, `report_id`, `title`, `message`, `is_read`, dan `created_at`.

Tabel `sellers` memiliki tambahan kolom `is_suspended`, `suspension_reason`, dan `suspended_at` untuk mencatat penangguhan toko oleh administrator.

### **9. Kebutuhan JavaScript**

JavaScript digunakan untuk menjalankan seluruh fungsi website.

Fitur JavaScript yang wajib dibuat:

1. Menampilkan data produk secara dinamis.
2. Menampilkan data penjual.
3. Menampilkan produk terbaru.
4. Menampilkan produk terlaris.
5. Melakukan pencarian produk.
6. Melakukan filter kategori.
7. Melakukan pengurutan produk.
8. Menampilkan detail produk berdasarkan ID.
9. Mengatur jumlah pembelian.
10. Memvalidasi stok produk.
11. Menambahkan produk ke keranjang.
12. Mengubah jumlah produk di keranjang.
13. Menghapus produk dari keranjang.
14. Menghitung subtotal dan total.
15. Menambahkan produk ke favorit.
16. Menghapus produk dari favorit.
17. Membuat transaksi checkout.
18. Membuat nomor pesanan otomatis.
19. Menampilkan riwayat pesanan.
20. Mengubah status pesanan secara simulasi.
21. Menampilkan tracking pesanan.
22. Mengelola data profil pengguna.
23. Melakukan simulasi login dan register.
24. Memberikan notifikasi ketika pengguna melakukan tindakan.
25. Memuat dan menyimpan data melalui API MySQL dengan token CSRF.
26. Memeriksa peran dan mengarahkan pengguna ke area yang sesuai.
27. Membatasi produk, transaksi, statistik, dan perubahan profil ke penjual yang sedang masuk.
28. Menambah, mengubah, dan menyembunyikan produk penjual; perubahan stok dan publikasi tercermin pada katalog pembeli.
29. Menghitung omzet dan ringkasan penjualan dari item pesanan milik penjual, dengan mengecualikan pesanan belum dibayar dan dibatalkan.
30. Memfilter transaksi penjual serta mencatat perubahan status dan waktu pada riwayat transaksi.
31. Memeriksa role admin dan mengarahkan pengguna ke area yang sesuai.
32. Menampilkan statistik marketplace lintas toko pada dashboard admin.
33. Mengubah role dan status aktif pengguna melalui halaman kelola pengguna admin.
34. Membuat profil toko saat administrator mempromosikan pengguna menjadi penjual.
35. Memverifikasi atau membatalkan verifikasi toko dan menerapkan kebijakan verifikasi pada katalog.
36. Menyembunyikan, menampilkan, dan menghapus produk serta ulasan dari area admin.
37. Menampilkan seluruh transaksi lintas toko mengikuti pencarian dan filter status.
38. Mengonfirmasi pembayaran, membatalkan pesanan, dan mengembalikan stok secara idempoten dari area admin.
39. Menghitung laporan penjualan per toko dan mengekspornya ke CSV.
40. Mengelola kategori yang dipakai filter katalog dan form produk penjual.
41. Mengelola konten hero, halaman statis, dan pengaturan simulasi transaksi.
42. Membuka modal pelaporan produk/toko, memvalidasi opsi alasan, dan mengirim laporan ke API PHP.
43. Menampilkan riwayat laporan pembeli, notifikasi seller, dan badge jumlah notifikasi/pengaduan baru.
44. Memproses tindak lanjut laporan oleh admin serta menerapkan efek perubahan status produk/toko.

**Ketentuan JavaScript:**

- Gunakan Vanilla JavaScript.
- Gunakan function untuk memisahkan logika.
- Gunakan array dan object untuk mengelola data.
- Gunakan `Store` untuk membaca snapshot MySQL dari `api/data.php` dan mengirim perubahan dengan token CSRF.
- Gunakan `fetch` ke `api/reports.php` untuk pembuatan dan tindak lanjut laporan yang memerlukan transaksi server.
- Gunakan event listener untuk interaksi.
- Hindari menuliskan seluruh logika dalam satu file besar.
- Pisahkan JavaScript berdasarkan halaman atau fungsi.
- Gunakan validasi untuk setiap proses penting.
- Pastikan data tetap tersedia setelah halaman di-refresh.

### **10. Struktur Folder dan File**

Struktur folder halaman proyek:

```
aku-anak-nelayan/
├── admin/
│   └── seluruh halaman dengan awalan admin- (termasuk admin-complaints.html)
├── seller/
│   └── seluruh halaman dengan awalan seller- (termasuk seller-notifications.html)
├── pembeli/
│   └── halaman marketplace tanpa awalan admin- atau seller-
├── api/
│   ├── bootstrap.php         # koneksi MySQL, session, CSRF, helper respons
│   ├── data.php              # GET snapshot & PUT perubahan data
│   ├── orders.php            # checkout & konfirmasi pembayaran
│   ├── reports.php           # buat laporan, tindak lanjut admin, tandai dibaca
│   ├── session.php           # login, register, logout
│   └── upload-image.php      # unggah foto produk
├── database/
│   ├── schema.sql
│   ├── seed.php
│   ├── seed-data.json
│   └── migrations/
│       ├── 001_initial_schema.sql
│       └── 002_reports.sql
├── assets/
│   ├── css/style.css
│   ├── js/
│   │   ├── data.js, storage.js, auth.js, shared.js, auth-page.js
│   │   ├── home.js, products.js, detail.js, cart.js, checkout.js, payment.js
│   │   ├── orders.js, order-detail.js, wishlist.js, profile.js, content.js
│   │   ├── seller-common.js, seller-dashboard.js, seller-products.js,
│   │   │   seller-product-detail.js, seller-product-form.js, seller-orders.js,
│   │   │   seller-order-detail.js, seller-profile.js, seller-reports.js,
│   │   │   seller-notifications.js
│   │   └── admin-common.js, admin-dashboard.js, admin-users.js, admin-sellers.js,
│   │       admin-products.js, admin-product-preview.js, admin-orders.js,
│   │       admin-order-detail.js, admin-reviews.js, admin-reports.js,
│   │       admin-complaints.js, admin-categories.js, admin-content.js, admin-settings.js
│   └── images/products/
├── uploads/products/
├── index.php
├── router.php
├── .env.example
├── PRD.md
└── README.md
```

### **11. Ketentuan UI/UX dan Desain**

Website harus memiliki desain yang konsisten di semua halaman.

**A. Layout**

- Gunakan lebar konten yang konsisten.
- Gunakan jarak antar elemen yang teratur.
- Gunakan card dengan radius yang tidak berlebihan.
- Gunakan navbar yang mudah dipahami.
- Pastikan halaman tidak terlalu padat.
- Gunakan hierarki ukuran teks yang jelas.

**B. Foto Produk**

- Gunakan foto hasil laut yang realistis.
- Pastikan foto memiliki kualitas yang cukup.
- Gunakan rasio gambar yang konsisten pada kartu produk.
- Hindari foto yang tidak relevan dengan produk.
- Gunakan foto berbeda untuk setiap jenis produk.

**C. Tombol**

- Tombol utama menggunakan warna teal-700 yang telah dipakai pada halaman pembeli.
- Tombol sekunder menggunakan warna netral.
- Tombol harus memiliki hover state.
- Tombol harus benar-benar menjalankan fungsinya.

**D. Responsiveness**\
Website harus dapat digunakan pada:

- Desktop.
- Laptop.
- Tablet.
- Smartphone.

**E. Animasi**\
Gunakan animasi sederhana seperti:

- Hover pada tombol.
- Transisi card.
- Transisi dropdown.
- Animasi notifikasi.
- Transisi halaman jika diperlukan.

Hindari animasi yang berlebihan karena dapat mengganggu kenyamanan pengguna.

**F. Konsistensi**

- Gunakan satu sistem warna.
- Gunakan satu sistem typography.
- Gunakan ikon dengan gaya yang sama.
- Gunakan komponen tombol yang konsisten.
- Gunakan pola card produk yang sama.
- Pastikan semua halaman memiliki identitas visual yang seragam.

**G. Konsistensi Portal Penjual**

- Gunakan token desain marketplace yang sudah ada: latar slate muda/putih, teks slate, teal untuk aksi utama, dan warna status yang sudah digunakan. Jangan membuat palet atau gaya komponen baru yang bersaing dengan halaman pembeli.
- Gunakan Inter untuk isi dan Plus Jakarta Sans untuk heading seperti halaman yang ada. Navbar, tombol, field form, tabel, badge status, radius, dan jarak mengikuti pola komponen yang sudah ada.
- Dashboard berfokus pada keterbacaan data dan tindakan operasional. Hindari panel berlebihan, gradient dekoratif, efek glassmorphism, ornamen laut literal, emoji, serta ikon berulang hanya untuk mengisi ruang.
- Gunakan Lucide Icons yang sudah dipakai proyek hanya jika ikon membantu mengenali aksi; ikon harus konsisten ukuran dan stroke-nya. Utamakan label teks yang jelas dan jangan memakai ikon dekoratif atau emoji sebagai pengganti navigasi.
- Tabel berubah menjadi kartu/daftar yang mudah dipindai di layar kecil. Form, tabel, navigasi, dan grafik harus tetap dapat digunakan dengan keyboard dan memiliki label yang dapat dibaca.
- Grafik penjualan sederhana, memiliki judul, rentang tanggal, label/sumbu yang terbaca, dan fallback teks/ringkasan angka. Jangan menambah dependensi chart untuk data transaksi ini.
- Gunakan foto hasil laut dan foto penjual yang relevan serta rasio yang konsisten; hindari gambar generik yang tidak berhubungan dengan konten.

### **12. Penyimpanan Data (MySQL melalui API PHP)**

Seluruh data aplikasi disimpan di MySQL dan diakses melalui API PHP dengan session cookie HttpOnly serta token CSRF. Browser tidak memakai LocalStorage atau data dummy sebagai fallback.

Snapshot `GET api/data.php` menyediakan data sesuai role:

| Key Snapshot | Kegunaan | Tabel MySQL |
| ---------------- | ------------------------------------ | ----------- |
| products         | Katalog produk (difilter per role)    | `products` |
| sellers          | Profil & status toko                 | `sellers` |
| users            | Akun pengguna (terbatas per role)    | `users` |
| currentUser      | Informasi akun yang sedang masuk     | session |
| cart             | Keranjang pembeli                    | `cart_items` |
| wishlist         | Favorit pembeli                      | `wishlist_items` |
| orders           | Pesanan & riwayat status             | `orders`, `order_items`, `order_history` |
| reviews          | Ulasan produk                        | `reviews` |
| categories       | Daftar kategori produk               | `categories` |
| siteContent      | Teks hero dan isi halaman statis     | `site_content` |
| siteSettings     | Biaya pengiriman & kebijakan verifikasi | `site_settings` |
| reports          | Laporan produk/toko (terbatas per role) | `reports` |
| sellerNotifications | Notifikasi tindak lanjut untuk seller | `seller_notifications` |

Ketentuan:

1. Perubahan umum dikirim melalui `PUT api/data.php` dengan `X-CSRF-Token`; operasi yang membutuhkan transaksi dan pemeriksaan ketat memakai endpoint khusus (`api/session.php`, `api/orders.php`, `api/reports.php`).
2. Data harus tetap tersedia setelah halaman di-refresh dan tersinkron antarperangkat/role melalui MySQL.
3. Stok diperbarui saat checkout dan dikembalikan sekali saat pembatalan sesuai penanda transaksi.
4. Produk dengan stok habis, tidak dipublikasikan, atau berasal dari toko yang di-suspend tidak dapat dibeli.
5. Password tidak pernah dikirim ke browser; akun demo dibuat oleh seeder dalam bentuk hash, admin memakai kredensial dari environment.
6. Setiap pembacaan dan perubahan diverifikasi terhadap role dan identitas akun aktif di server.
7. Laporan, status penangguhan toko, publikasi produk, dan notifikasi seller diubah dalam satu transaksi saat admin menindaklanjuti laporan.

### **13. Aturan dan Validasi Sistem**

Untuk menghindari kesalahan proses, website harus memiliki aturan berikut:

**A. Stok Produk**

- Pembelian tidak boleh melebihi stok.
- Stok tidak boleh bernilai negatif.
- Produk dengan stok nol ditampilkan sebagai habis.
- Jumlah pembelian minimal satu.

**B. Keranjang**

- Produk yang sama tidak boleh ditambahkan sebagai item duplikat jika dapat digabungkan menjadi satu item dengan jumlah berbeda.
- Jumlah produk harus mengikuti stok.
- Total harga harus dihitung otomatis.

**C. Checkout**

- Pembeli harus mengisi informasi pengiriman.
- Pembeli harus memilih metode pembayaran.
- Pesanan harus memiliki nomor unik.
- Total transaksi harus dihitung dari subtotal dan biaya pengiriman.

**D. Status Pesanan**

- Pesanan baru dimulai dari Belum Dibayar.
- Pesanan yang belum dibayar tidak boleh langsung berstatus Dikirim.
- Pesanan hanya dapat berubah ke status berikutnya sesuai alur.
- Pesanan yang dibatalkan tidak dapat dilanjutkan kembali tanpa membuat transaksi baru.

**E. Ulasan**

- Ulasan hanya dapat diberikan untuk pesanan yang sudah selesai.
- Rating menggunakan rentang 1 sampai 5.
- Ulasan harus terhubung dengan produk.

**F. Login**

- Pengguna harus memiliki akun simulasi.
- Pengguna yang belum login diarahkan ke halaman login ketika mengakses fitur yang membutuhkan akun.
- Logout menghapus sesi pengguna aktif.

**G. Akses dan Data Penjual**

- Hanya akun `seller` dengan profil toko terkait yang dapat membuka halaman portal penjual.
- Setiap pembacaan dan perubahan produk, transaksi, dan profil memeriksa `sellerId` terhadap akun aktif.
- Data produk dari pesanan lama tetap menampilkan snapshot transaksi dan tidak berubah ketika produk diedit.
- Penjual tidak dapat memproses pesanan yang belum dibayar atau pesanan yang dibatalkan.
- Stok produk tidak boleh negatif; perubahan stok harus langsung tercermin pada ketersediaan produk pembeli.
- Pemeriksaan peran dan kepemilikan data dilakukan di server PHP dengan session cookie HttpOnly dan token CSRF.
- Hanya akun `admin` dengan status aktif yang dapat membuka halaman admin; buyer dan seller diarahkan ke halaman sesuai perannya.
- Administrator tidak dapat menonaktifkan akun sendiri atau menurunkan role admin terakhir yang masih aktif.
- Akun yang dinonaktifkan ditolak saat login dan sesinya dihapus pada pemeriksaan role berikutnya.

**H. Pelaporan, Tindak Lanjut Admin, dan Penangguhan**

- Hanya pembeli yang sudah masuk dapat mengirim laporan; target laporan harus berupa produk tayang atau toko yang masih aktif.
- `reason_code` harus termasuk dalam daftar alasan yang ditentukan server; opsi `Lainnya` mewajibkan keterangan.
- Laporan duplikat dari pelapor yang sama untuk target yang sama ditolak selama laporan sebelumnya berstatus `Baru` atau `Diproses`.
- Hanya admin yang dapat mengubah status, menentukan aksi, dan memberi catatan tindak lanjut laporan.
- Aksi `Suspend Toko` dan `Sembunyikan Produk` mewajibkan catatan admin dan langsung membatasi visibilitas katalog serta checkout.
- Setiap tindak lanjut selalu menghasilkan notifikasi seller yang memuat alasan laporan dan keputusan admin; notifikasi hanya dapat dibaca oleh pemilik toko terkait.
- Seller yang di-suspend tetap dapat membuka portal untuk membaca notifikasi, tetapi tidak dapat mengubah produk atau menerima pesanan baru.

### **14. Kebutuhan Non-Fungsional**

1. Website harus mudah digunakan.
2. Website harus memiliki tampilan responsif.
3. Website harus memiliki waktu pemuatan yang wajar.
4. Navigasi antarhalaman harus berfungsi.
5. Tampilan harus konsisten.
6. Kode harus mudah dibaca dan dikembangkan.
7. Skema database dan data seeder harus terstruktur.
8. Tidak boleh ada tombol yang tidak memiliki fungsi.
9. Website harus dapat dijalankan secara lokal.
10. Website harus kompatibel dengan browser modern seperti Google Chrome.

### **15. Tahapan Pengembangan**

Pengembangan dilakukan secara bertahap agar pengerjaan lebih terarah.

**Tahap 1 – Persiapan Proyek**

- Membuat folder proyek.
- Membuat struktur file.
- Menentukan warna dan typography.
- Menyiapkan aset gambar.
- Menyiapkan skema dan seeder MySQL.

**Tahap 2 – Pembuatan Tampilan Utama**

- Membuat navbar.
- Membuat homepage.
- Membuat hero banner.
- Membuat kategori.
- Membuat bagian produk terbaru.
- Membuat bagian produk terlaris.
- Membuat footer.

**Tahap 3 – Halaman Produk**

- Membuat halaman daftar produk.
- Membuat card produk.
- Membuat filter kategori.
- Membuat search bar.
- Membuat detail produk.
- Menampilkan informasi stok.
- Menampilkan informasi kesegaran.
- Menampilkan tanggal dan waktu penangkapan.
- Menampilkan dokumentasi hasil tangkapan.
- Menampilkan informasi penjual dan ulasan.

**Tahap 4 – Fitur Pembeli**

- Membuat keranjang.
- Membuat wishlist.
- Membuat checkout.
- Membuat profil.
- Membuat login dan register simulasi.

**Tahap 5 – Fitur Pesanan**

- Membuat daftar pesanan.
- Membuat detail pesanan.
- Membuat tracking pesanan.
- Membuat simulasi perubahan status pesanan.

**Tahap 6 – Portal Penjual**

- Menambahkan deteksi role otomatis pada login dan jalur register penjual terpisah dari registrasi buyer.
- Membuat dashboard penjual dengan statistik, tren penjualan, transaksi terbaru, dan peringatan stok.
- Membuat daftar, detail, tambah, ubah, dan sembunyikan produk penjual.
- Membuat daftar/detail transaksi penjual dengan filter dan alur status.
- Membuat profil toko dan menyinkronkan perubahan ke halaman pembeli.

**Tahap 7 – Integrasi JavaScript**

- Menghubungkan snapshot MySQL (`Store`) dengan halaman.
- Mengirim perubahan melalui API PHP + CSRF.
- Menghubungkan seluruh tombol.
- Membuat validasi.
- Memastikan perhitungan berjalan benar.

**Tahap 8 – Pengujian**

- Menguji seluruh halaman.
- Menguji pencarian.
- Menguji filter.
- Menguji keranjang.
- Menguji checkout.
- Menguji perubahan stok.
- Menguji wishlist.
- Menguji status pesanan.
- Menguji akun pembeli tidak dapat mengakses portal penjual.
- Menguji data dashboard hanya menghitung pesanan dan produk toko aktif.
- Menguji perubahan stok, harga, dan status publikasi tersinkron ke katalog pembeli.
- Menguji alur transaksi penjual, termasuk pembatasan pesanan belum dibayar dan dibatalkan.
- Menguji tampilan responsif.
- Menguji alur verifikasi toko, moderasi produk/ulasan, transaksi lintas toko, dan laporan dari area admin.
- Menguji bahwa perubahan admin langsung terbaca pada katalog dan halaman pembeli.

**Tahap 9 – Pelaporan dan Notifikasi**

- Membuat tabel `reports`, `seller_notifications`, dan kolom penangguhan toko beserta migrasi idempoten.
- Membuat endpoint `api/reports.php` untuk pembuatan laporan, tindak lanjut admin, dan penandaan notifikasi dibaca.
- Menambahkan modal laporan produk/toko dan riwayat laporan pembeli.
- Menambahkan halaman notifikasi seller, badge lonceng, dan banner penangguhan toko.
- Menambahkan halaman moderasi laporan pada sidebar admin beserta badge laporan baru.
- Menguji seluruh alur: pembeli melapor → admin menindaklanjuti → seller menerima notifikasi → efek publikasi/penangguhan diterapkan.

**Tahap 10 – Finalisasi**

- Memperbaiki bug.
- Merapikan kode.
- Memastikan konsistensi desain.
- Memastikan semua fitur berjalan.
- Menyiapkan website untuk presentasi.

### **16. Acceptance Criteria (Kriteria Keberhasilan)**

Website dianggap selesai apabila memenuhi kriteria berikut:

| No. | Kriteria      | Target                                |
| --- | ------------- | ------------------------------------- |
| 1   | Homepage      | Berfungsi dan menampilkan produk      |
| 2   | Navbar        | Semua menu dapat digunakan            |
| 3   | Search        | Dapat mencari produk                  |
| 4   | Filter        | Dapat menyaring produk                |
| 5   | Detail Produk | Menampilkan informasi lengkap         |
| 6   | Stok          | Menampilkan jumlah stok dan satuan    |
| 7   | Kesegaran     | Menampilkan status kesegaran          |
| 8   | Penangkapan   | Menampilkan tanggal dan waktu         |
| 9   | Dokumentasi   | Menampilkan foto bukti pendukung      |
| 10  | Penjual       | Menampilkan informasi toko            |
| 11  | Ulasan        | Menampilkan rating dan komentar       |
| 12  | Keranjang     | Dapat menambah dan menghapus produk   |
| 13  | Checkout      | Dapat membuat pesanan simulasi        |
| 14  | Pesanan       | Menampilkan riwayat transaksi         |
| 15  | Tracking      | Menampilkan status pesanan            |
| 16  | Wishlist      | Dapat menyimpan produk favorit        |
| 17  | Profil        | Dapat menampilkan dan mengubah profil |
| 18  | Login         | Dapat menjalankan simulasi login      |
| 19  | Register      | Dapat menjalankan simulasi register   |
| 20  | Responsive    | Berjalan di desktop dan mobile        |
| 21  | Role Penjual  | Register/login penjual menuju portal penjual; pembeli tidak dapat mengaksesnya |
| 22  | Dashboard Penjual | Statistik, grafik, transaksi terbaru, dan ringkasan stok konsisten dengan data |
| 23  | Inventaris Penjual | Tambah/ubah/sembunyikan produk dan perubahan stok tervalidasi serta tersinkron |
| 24  | Detail Produk Penjual | Menampilkan seluruh informasi dan pratinjau produk milik toko aktif |
| 25  | Transaksi Penjual | Hanya menampilkan item milik penjual aktif dan filter status berfungsi |
| 26  | Status Pesanan | Penjual hanya dapat memproses pesanan yang sudah dibayar sesuai urutan status |
| 27  | Profil Penjual | Perubahan profil toko tersimpan dan tampil pada katalog pembeli |
| 28  | Role Admin | Login admin menuju dashboard admin; buyer dan seller tidak dapat membuka halaman admin |
| 29  | Dashboard Admin | Statistik, grafik, transaksi terbaru, dan ringkasan stok dihitung dari seluruh data toko |
| 30  | Kelola Pengguna | Admin dapat mencari, memfilter, mengubah role, dan mengaktifkan/menonaktifkan akun |
| 31  | Promosi Penjual | Admin dapat menjadikan pembeli sebagai penjual dengan profil toko yang tersimpan |
| 32  | Akun Nonaktif | Pengguna yang dinonaktifkan tidak dapat login kembali |
| 33  | Akun Admin | Admin tidak dapat menonaktifkan diri sendiri atau menurunkan admin terakhir |
| 34  | Verifikasi Penjual | Status verifikasi toko dapat diubah dan mengikuti aturan katalog |
| 35  | Moderasi Produk | Produk lintas toko dapat difilter, disembunyikan, dan dihapus jika aman |
| 36  | Transaksi Admin | Semua pesanan tampil dengan filter dan detail riwayat status |
| 37  | Aksi Transaksi Admin | Pembayaran dapat dikonfirmasi dan pembatalan mengembalikan stok sekali |
| 38  | Moderasi Ulasan | Ulasan dapat disembunyikan/dihapus dan tidak tampil pada detail produk |
| 39  | Laporan Penjualan | Omzet per toko terhitung sesuai periode dan dapat diekspor ke CSV |
| 40  | Kategori | Penambahan, perubahan, dan penghapusan kategori tersinkron ke produk dan filter |
| 41  | Konten Statis | Hero dan halaman informasi dapat diubah dari area admin |
| 42  | Pengaturan | Biaya pengiriman dan verifikasi toko berfungsi dari area admin |
| 43  | Report Produk & Toko | Pembeli dapat memilih alasan, mengisi keterangan, dan mengirim laporan; duplikat ditolak |
| 44  | Riwayat Laporan Pembeli | Status dan tindak lanjut laporan tampil pada profil pembeli |
| 45  | Moderasi Laporan Admin | Admin melihat alasan laporan, memilih status/aksi, dan memberi catatan tindak lanjut |
| 46  | Notifikasi Seller | Seller menerima notifikasi berisi alasan laporan dan keputusan admin serta dapat menandainya dibaca |
| 47  | Penangguhan & Sembunyikan | Aksi admin menyembunyikan produk/toko dari katalog, menolak checkout, dan dapat dipulihkan kembali |

### **17. Batasan Sistem**

Versi pertama website memiliki batasan sebagai berikut:

1. Frontend menggunakan HTML, Tailwind CSS via CDN, dan Vanilla JavaScript.
2. Backend memakai PHP 8 native (tanpa framework) dengan MySQL 8.
3. Pembayaran transfer bank/e-wallet disimulasikan dengan kode struk; COD menampilkan tagihan.
4. Tidak menggunakan payment gateway.
5. Tracking pengiriman hanya simulasi status.
6. Tidak terhubung dengan jasa ekspedisi.
7. Dokumentasi hasil tangkapan merupakan foto pendukung dari penjual dan belum diverifikasi secara otomatis.
8. Login dan register memakai sesi server; akun admin dikonfigurasi melalui environment, bukan register publik.
9. Upload gambar disimpan pada folder lokal `uploads/products/`; belum memakai layanan penyimpanan objek.
10. Notifikasi laporan hanya tampil di dalam aplikasi, belum dikirim melalui email atau push notification.

### **18. Pengembangan Berikutnya**

Apabila website dikembangkan menjadi aplikasi yang lebih lengkap, fitur berikut dapat ditambahkan:

- Migrasi ke framework backend dan build Tailwind untuk produksi.
- Penyimpanan gambar terpusat dan verifikasi dokumentasi hasil tangkapan.
- Payment gateway dan integrasi jasa pengiriman.
- Tracking pengiriman secara real-time.
- Notifikasi email/push untuk pesanan dan laporan, serta banding penangguhan toko.
- Chat antara pembeli dan penjual.
- Laporan penjualan lintas periode dengan grafik dan ekspor lanjutan.
- Rekonsiliasi pembayaran, pencairan dana, dan laporan akuntansi.

### **19. Gambaran Akhir Produk**

AkuAnakNelayan merupakan website marketplace yang menghubungkan nelayan dengan konsumen melalui sistem penjualan online.

Fokus utama website bukan hanya menyediakan tempat untuk membeli hasil laut, tetapi juga menyediakan alat kerja sederhana bagi nelayan untuk mengelola produk, stok, dan pesanan. Pembeli memperoleh informasi yang transparan mengenai produk, kesegaran, waktu penangkapan, serta dokumentasi hasil tangkapan, dan dapat melaporkan produk atau toko yang bermasalah. Portal penjual dan area admin beroperasi di atas data MySQL yang sama melalui API PHP; admin menindaklanjuti laporan pembeli dengan aksi moderasi yang otomatis memberi tahu seller.

Dengan adanya informasi tersebut, pembeli diharapkan dapat lebih mudah menentukan produk yang ingin dibeli, sedangkan nelayan memiliki media tambahan untuk memasarkan hasil tangkapannya kepada konsumen yang lebih luas.

### **20. Instruksi untuk AI Coding Assistant**

Jika PRD ini diberikan kepada AI Coding Assistant seperti ChatGPT, Gemini, atau GitHub Copilot, gunakan instruksi berikut:

Buat website AkuAnakNelayan berdasarkan seluruh kebutuhan yang dijelaskan dalam PRD ini.

Ketentuan pengerjaan:

1. Gunakan HTML, Tailwind CSS via CDN, dan Vanilla JavaScript untuk frontend; PHP 8 + MySQL untuk backend.
2. Jangan menggunakan framework PHP atau framework JavaScript.
3. Simpan seluruh data di MySQL melalui `api/*.php` dengan session dan CSRF; jangan memakai LocalStorage atau data dummy fallback.
4. Buat setiap halaman sesuai struktur sitemap.
5. Pisahkan file HTML, CSS, dan JavaScript.
6. Gunakan data seeder yang realistis dan saling terhubung.
7. Pastikan seluruh tombol dan fitur benar-benar berfungsi.
8. Jangan hanya membuat tampilan statis.
9. Pastikan informasi stok, kesegaran, tanggal penangkapan, dan dokumentasi hasil tangkapan ditampilkan.
10. Buat proses keranjang, checkout, dan pesanan saling terhubung.
11. Pastikan stok diperbarui setelah transaksi simulasi berhasil.
12. Gunakan desain Modern Coastal Marketplace.
13. Gunakan warna dan typography sesuai identitas desain.
14. Gunakan Lucide Icons.
15. Gunakan foto hasil laut yang relevan dan realistis.
16. Pastikan tampilan responsif di desktop, tablet, dan smartphone.
17. Hindari desain yang terlalu ramai, penggunaan gradient berlebihan, glassmorphism, dan dekorasi yang tidak diperlukan.
18. Gunakan kode yang rapi, mudah dipahami, dan mudah dikembangkan.
19. Buat pengalaman pembeli dan penjual konsisten dengan sistem desain yang telah ada; gunakan ikon Lucide secara seperlunya, tanpa emoji atau ikon dekoratif berlebihan.
20. Pastikan akses seller dibatasi pada data toko yang terkait dan data di dashboard dihitung dari sumber transaksi/produk yang sama.
21. Jangan mengubah teknologi yang sudah ditentukan dalam PRD.
22. Kerjakan proyek secara bertahap dan pastikan setiap tahap dapat dijalankan sebelum melanjutkan ke tahap berikutnya.
23. Area admin memakai pola komponen dan aturan data yang sama dengan portal penjual; akun admin tidak dibuat melalui register publik.
24. Verifikasi toko, moderasi produk/ulasan, transaksi lintas toko, laporan CSV, kategori, konten, pengaturan, serta pelaporan produk/toko dan notifikasi seller memakai MySQL melalui API PHP yang telah ditentukan serta tidak menambah dependency baru.

**Prioritas utama:** Buat website yang memiliki tampilan profesional, mudah digunakan, dan seluruh fitur frontend-nya berjalan dengan baik. Jangan hanya fokus pada tampilan visual, tetapi pastikan logika JavaScript dan hubungan antarhalaman juga berfungsi.