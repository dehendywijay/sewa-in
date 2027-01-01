# Product Requirements Document (PRD) — Sewa.In

| Informasi | Detail |
| --- | --- |
| Produk | Sewa.In, marketplace penyewaan barang berbasis web |
| Platform | Web responsif untuk desktop dan ponsel |
| Versi dokumen | 1.1, pembaruan ruang lingkup MVP |
| Dokumen acuan | *Product Requirements Document (PRD) - Sewa.In*, versi 1.0, 13 Desember 2026 |
| Acuan implementasi | Repositori Sewa-in pada commit `a236918` |
| Referensi | [Website Sewa.In][sewa-in] · [Figma Modul 5][figma] |

## 1. Ringkasan dan latar belakang

Sewa.In mempertemukan orang yang membutuhkan barang untuk waktu terbatas dengan toko rental yang memiliki barang tersebut. Pengguna dapat membandingkan barang, mengecek ketersediaan unit untuk tanggal tertentu, lalu membuat pesanan dan memantau statusnya. Mitra mengelola unit toko, foto produk, jadwal servis, dan serah terima melalui dashboard.

- **Penyewa** sering harus membeli barang untuk kebutuhan sementara atau menghubungi beberapa toko untuk menanyakan tarif, kelengkapan, dan jadwal.
- **Mitra** sering mencatat pesanan dan jadwal servis secara manual. Ketika satu produk punya beberapa unit, toko perlu tahu unit mana yang bisa disewakan agar jadwal tidak bentrok.
- **Admin** perlu mengelola katalog dan memantau pesanan. Akses operasional mitra mengikuti kepemilikan toko.

### Tujuan produk

1. Memudahkan penyewa menemukan barang yang cocok dan melihat tarif, kelengkapan, serta jadwalnya sebelum membayar.
2. Menyatukan proses pemesanan, pembayaran, dan pelacakan status sampai barang dikembalikan.
3. Membantu mitra mengelola ketersediaan per unit dan membatasi perubahan produk serta pesanan sesuai akses toko.

## 2. Pengguna dan akses

| Pengguna | Kebutuhan utama | Akses saat ini |
| --- | --- | --- |
| Pengunjung | Menjelajahi toko dan membandingkan barang tanpa membuat akun terlebih dahulu | Beranda, pencarian, halaman toko, dan detail barang |
| Penyewa | Menyewa barang untuk kuliah, pekerjaan, acara, atau kebutuhan pribadi | Keranjang, checkout, pembayaran, pesanan pribadi, dan chat dengan toko setelah login |
| Mitra toko | Mengelola foto, unit, servis, dan pesanan toko | Dashboard `/mitra` dan `/mitra/pesanan` untuk toko yang dimiliki akun |
| Admin | Membuat toko, menetapkan pemilik, memelihara katalog, dan memantau pesanan | `/admin`, `/admin/toko/[id]`, dan `/admin/pesanan` |

## 3. Alur pengguna saat ini

1. **Menemukan barang.** Pengunjung membuka katalog toko di beranda atau mencari barang dari kolom pencarian. Kartu hasil pencarian menampilkan foto, lokasi, dan tarif harian, lalu membuka detail produk.
2. **Memeriksa barang dan jadwal.** Penyewa meninjau galeri, deskripsi, kelengkapan, kebijakan, dan ulasan yang tersedia. Tombol **Cek barang sekarang** membuka checkout. Pengunjung yang belum login diarahkan masuk dan dikembalikan ke checkout.
3. **Membuat pesanan dan membayar.** Penyewa mengisi data serta tanggal sewa, memilih layanan pengambilan atau pengantaran, lalu memeriksa rincian biaya. Sistem mengecek ulang stok saat pesanan dibuat. Instruksi bayar dibuka melalui Midtrans Sandbox.
4. **Memantau pesanan dan serah terima.** Penyewa melihat jadwal, biaya, dan riwayat status di `/akun`. Mitra mencatat saat unit diserahkan dan dikembalikan dari daftar pesanan tokonya.
5. **Mengelola toko.** Calon mitra mendaftar sebagai pengguna. Admin membuat toko melalui **Tambah toko** dengan email pemilik yang sudah terdaftar. Pemilik kemudian dapat mengakses dashboard mitra untuk toko tersebut.

## 4. Pemetaan Figma Modul 5

Tautan di bawah membuka section atau frame yang dirujuk. Kolom implementasi menunjukkan bagaimana alur desain tersebut muncul di aplikasi saat ini.

| Section atau frame Figma | Kebutuhan | Implementasi saat ini |
| --- | --- | --- |
| [Sign Up][figma-sign-up] dan [Login Menu][figma-login] | FR-01 | `/register` dan `/login`. Setelah login, pengguna kembali ke tujuan yang diizinkan. |
| [Role][figma-role] | FR-01, FR-08 | Hak akses mengikuti peran admin dan kepemilikan toko. Admin menghubungkan akun pemilik lewat **Tambah toko**. |
| [Home/Beranda - Banu][figma-home] | FR-02, FR-12 | `/` menampilkan hero dan katalog toko. Pencarian menampilkan kartu barang. Rekomendasi populer dan promo pengguna baru berstatus **Rencana**. |
| [Katalog - Joan][figma-katalog] dan [Frame 52 pada Prototype][figma-hasil] | FR-03, FR-13 | Hasil kata kunci muncul pada beranda dengan filter kategori. `/toko/[id]` menampilkan barang dari toko yang dipilih. Filter lanjutan berstatus **Rencana**. |
| [Error Handing pada Prototype][figma-error] | FR-03, FR-14 | Pencarian kosong menampilkan pesan **Barang tidak ditemukan** pada daftar hasil. URL barang atau toko yang tidak ditemukan menggunakan 404. Layar pencarian kosong sesuai desain berstatus **Rencana**. |
| [Deskripsi Produk - Jamil][figma-detail] | FR-04, FR-05 | `/barang/[id]` memuat galeri, tab **Deskripsi**, **Kebijakan**, **Review**, serta tombol bagikan dan chat. |
| [Pembayaran - Dehendy][figma-checkout] dan [Pembayaran pada Prototype][figma-checkout-prototype] | FR-06, FR-07, FR-15 | `/barang/[id]/pembayaran` memuat kalender, formulir penyewa, rincian biaya, dan pilihan cara bayar. Unggah dokumen identitas berstatus **Rencana**. |
| [Pembayaran Berhasil!][figma-sukses] dan [Lihat Tiket Penyewaan][figma-tiket] | FR-07, FR-16 | Alur setelah pembayaran menggunakan riwayat dan detail pesanan di `/akun`. Layar konfirmasi khusus dan tiket sewa digital berstatus **Rencana**. |
| [Profil Pengguna][figma-profil] dan [History Penyewaan - Abil][figma-riwayat] | FR-01, FR-07, FR-18 | `/akun` menampilkan identitas akun, pesanan, dan percakapan. Penyuntingan profil berstatus **Rencana**. |

Kebutuhan operasional admin dan mitra pada FR-08 sampai FR-10 dipetakan ke rute dashboard. Pemetaan layar di atas merujuk pada alur pengguna yang terlihat di file desain.

## 5. Kebutuhan fungsional yang tersedia

Status **Tersedia** mengikuti implementasi di repositori. Pengujian fungsi yang terhubung ke Supabase Storage atau Midtrans Sandbox memerlukan konfigurasi lingkungan terkait.

| ID | Kebutuhan | Status | Kriteria penerimaan |
| --- | --- | --- | --- |
| FR-01 | Akun dan akses | Tersedia | Pengguna dapat daftar dan masuk dengan email serta kata sandi. Checkout dan `/akun` memerlukan sesi aktif. Panel admin memerlukan peran admin dan dashboard mitra memerlukan toko yang dimiliki akun. |
| FR-02 | Beranda dan katalog toko | Tersedia | Beranda menampilkan hero dan kartu toko dengan barang aktif. Kartu toko membuka halaman toko yang berisi daftar produk. |
| FR-03 | Pencarian barang | Tersedia | Kata kunci menghasilkan kartu produk. Filter kategori mempersempit hasil. Kartu membuka detail barang. Saat tidak ada kecocokan, halaman menampilkan pesan hasil kosong dan pencarian dapat dihapus. |
| FR-04 | Detail produk dan bagikan | Tersedia | Detail menampilkan foto atau galeri, tarif harian, lokasi, stok aktif, dan kelengkapan. Tab Deskripsi, Kebijakan, dan Review dapat dibuka. Tombol bagikan menggunakan tautan barang. |
| FR-05 | Chat penyewa dan toko | Tersedia | Penyewa yang login dapat mengirim pesan dari detail barang. Pemilik dapat membalas dari halaman akun. Percakapan hanya tersedia untuk peserta terkait. |
| FR-06 | Checkout dan ketersediaan unit | Tersedia | Checkout memvalidasi identitas dan kontak, termasuk nomor KTP 16 digit, serta tanggal sewa 1–90 hari. Kalender menggunakan ketersediaan per unit. Ringkasan menampilkan tarif, durasi, biaya layanan, dan total. |
| FR-07 | Pembayaran dan riwayat pesanan | Tersedia | Penyewa dapat memilih metode yang tersedia dan membuka instruksi Midtrans Sandbox. Status pembayaran disinkronkan ke pesanan. Pengguna dapat melihat rincian biaya, jadwal, dan riwayat status pesanan miliknya. |
| FR-08 | Manajemen toko dan katalog | Tersedia | Admin dapat membuat toko untuk email pemilik yang terdaftar, memperbarui profil toko, serta menambah, mengubah, dan mengarsipkan produk. Produk yang diarsipkan tidak muncul di katalog publik. |
| FR-09 | Unit, servis, dan foto mitra | Tersedia | Mitra dapat mengelola unit dan blokir servis pada produknya sendiri. Mitra dapat mengganti foto utama dan menambah hingga enam foto galeri. Supabase Storage menyimpan gambar di bucket `product-photos`. |
| FR-10 | Pesanan toko dan serah terima | Tersedia | Mitra melihat pesanan tokonya dan menandai unit diserahkan setelah pesanan terbayar. Setelah menerima kembali unit, mitra menandai pengembaliannya. Admin dapat memantau pesanan lintas toko. |
| FR-11 | Keranjang | Tersedia | Penyewa yang login dapat menambahkan dan menghapus barang dari keranjang, lalu membuka checkout barang yang dipilih. |

## 6. Kebutuhan yang direncanakan

| ID | Kebutuhan | Status | Kriteria penerimaan yang dituju |
| --- | --- | --- | --- |
| FR-12 | Rekomendasi populer dan promo pengguna baru | Rencana | Beranda menampilkan bagian rekomendasi barang populer dan produk promo yang dapat dibuka dari kartunya. |
| FR-13 | Filter pencarian lanjutan | Rencana | Penyewa dapat menyaring hasil berdasarkan rentang harga, lokasi, dan ketersediaan pada tanggal sewa. |
| FR-14 | Layar hasil pencarian kosong sesuai desain | Rencana | Saat kata kunci tidak punya hasil, pengguna melihat tampilan kosong sesuai prototype dan dapat kembali ke beranda atau mengulang pencarian. |
| FR-15 | Unggah dan verifikasi dokumen identitas | Rencana | Checkout memeriksa format serta ukuran dokumen. Dokumen tersimpan dengan akses terbatas sesuai kewenangan verifikasi. |
| FR-16 | Layar konfirmasi dan tiket penyewaan digital | Rencana | Pembayaran terverifikasi membuka layar konfirmasi dengan referensi transaksi, tanggal, cara bayar, dan total. Penyewa dapat membuka tiket untuk ditunjukkan saat pengambilan. |
| FR-17 | Pendaftaran toko mandiri | Rencana | Pengguna dapat membuka alur **Pasang Barangmu** untuk mendaftarkan toko dari akunnya. |
| FR-18 | Edit profil pengguna | Rencana | Pengguna dapat memperbarui profilnya dan melihat perubahan tersebut di halaman akun. |
| FR-19 | Kebijakan sewa per produk | Rencana | Mitra dapat menetapkan aturan pengembalian dan penanganan keterlambatan atau kerusakan untuk produk tokonya. Detail produk menampilkan aturan yang ditetapkan. |
| FR-20 | Notifikasi chat, pesanan, dan pembayaran | Rencana | Pengguna menerima pemberitahuan untuk kejadian yang relevan, seperti pesan baru, pesanan masuk, atau perubahan status pembayaran. |
| FR-21 | Pencatatan metrik produk | Rencana | Sesi pencarian, buka detail, checkout, aktivasi katalog, dan pengembalian dicatat untuk menghitung metrik pada bagian 9. |

**Rencana di luar MVP** mencakup aplikasi mobile native, pelacakan kurir otomatis, dan pemotongan denda dengan auto-debit.

## 7. Aturan bisnis dan skenario tepi

| Skenario | Perilaku yang diharapkan saat ini |
| --- | --- |
| Perebutan unit terakhir | Server memeriksa stok kembali saat pesanan dibuat. Rentang tanggal yang bertabrakan tidak dapat memakai unit yang sama. |
| Pesanan menunggu pembayaran | Pesanan baru menahan unit selama 30 menit. Untuk pembayaran yang sudah dibuka di Midtrans, status transaksi diperiksa sebelum ketersediaan diperbarui. |
| Pembayaran gagal atau kedaluwarsa | Pesanan mencerminkan hasil pembayaran. Unit dapat kembali dipesan setelah statusnya memastikan unit tidak lagi tertahan. |
| Unit sedang servis | Blokir servis mengurangi ketersediaan unit yang bersangkutan pada tanggal tersebut. Unit lain milik produk yang sama masih dapat tersedia. |
| Akses lintas toko | Mitra hanya dapat mengelola produk, unit, dan pesanan yang terkait dengan toko miliknya. |
| Serah terima | Pesanan terbayar dapat ditandai **Sedang disewa** saat diserahkan, kemudian **Selesai** setelah dikembalikan. |

## 8. Kebutuhan nonfungsional dan dependensi

| Aspek | Kebutuhan |
| --- | --- |
| Responsivitas | Target pengujian rancangan awal adalah layar ponsel mulai 360 px dan desktop mulai 1280 px pada Chrome, Firefox, Safari, dan Edge. |
| Performa | Target katalog dan hasil filter adalah tampil dalam 2 detik pada skenario jaringan uji yang ditetapkan QA. Angka ini adalah target pengujian. |
| Privasi | Data penyewa pada pesanan disimpan terenkripsi. Rincian pesanan hanya dapat dibuka oleh pengguna yang berwenang. Deployment menggunakan HTTPS. |
| Penyimpanan | Prisma terhubung ke PostgreSQL di Supabase. Foto katalog yang diunggah mitra disimpan di Supabase Storage. |
| Pembayaran | Midtrans Sandbox digunakan untuk uji pembayaran, termasuk GoPay atau QRIS dan virtual account yang tersedia. Hasil transaksi disinkronkan ke status pesanan. |

## 9. Metrik keberhasilan MVP

Target berikut berasal dari PRD awal sebagai tolok ukur. Pencatatan metrik berstatus **Rencana** pada FR-21.

| Metrik | Definisi | Target awal |
| --- | --- | --- |
| Konversi pencarian ke detail | Persentase sesi pencarian yang membuka detail produk | Lebih dari 45% |
| Pencarian tanpa hasil | Persentase pencarian yang menghasilkan nol kecocokan | Kurang dari 10% |
| Penyelesaian checkout | Persentase pengguna yang menekan **Cek barang sekarang** dan menyelesaikan pembayaran | Lebih dari 60% |
| Aktivasi katalog mitra | Persentase toko yang menerbitkan minimal satu barang dengan satu unit aktif | Lebih dari 50% |
| Pengembalian tepat waktu | Persentase transaksi yang barangnya dikembalikan sesuai jadwal tanpa sengketa kelengkapan | Lebih dari 95% |

## 10. Skenario penerimaan untuk QA

1. Cari nama barang, ubah kategori, buka satu hasil, lalu coba kata kunci yang tidak cocok. Periksa kartu produk dan pesan hasil kosong.
2. Buka checkout dan halaman akun tanpa sesi. Periksa pengalihan ke login dan halaman tujuan setelah login.
3. Coba KTP dengan jumlah digit yang salah, lalu gunakan tanggal valid dan cocokkan total biaya dengan tarif harian, durasi, serta biaya layanan.
4. Dengan satu unit tersedia, buat dua permintaan untuk rentang tanggal yang sama. Periksa bahwa hanya satu pesanan memperoleh unit.
5. Uji pembayaran di Sandbox. Periksa perubahan status, jadwal, dan rincian biaya di halaman **Pesanan**.
6. Login sebagai mitra. Uji foto utama, galeri, blokir jadwal servis, serta penolakan akses ke produk toko lain. Uji serah terima pada pesanan terbayar hingga selesai.
7. Login sebagai admin. Buat toko untuk akun yang sudah terdaftar, tambah produk, lalu arsipkan produk dan periksa katalog publik.

Rujukan teknis tersedia di [panduan tes API](docs/test-api.md).

[sewa-in]: https://sewa-in.vercel.app/
[figma]: https://www.figma.com/design/J4T0EWjnwI6DOZlCcLv2Bp/UI-UX-Web-Penyewaan?node-id=182-642&p=f
[figma-home]: https://www.figma.com/design/J4T0EWjnwI6DOZlCcLv2Bp/UI-UX-Web-Penyewaan?node-id=24-8
[figma-katalog]: https://www.figma.com/design/J4T0EWjnwI6DOZlCcLv2Bp/UI-UX-Web-Penyewaan?node-id=24-13
[figma-hasil]: https://www.figma.com/design/J4T0EWjnwI6DOZlCcLv2Bp/UI-UX-Web-Penyewaan?node-id=182-986
[figma-error]: https://www.figma.com/design/J4T0EWjnwI6DOZlCcLv2Bp/UI-UX-Web-Penyewaan?node-id=182-792
[figma-detail]: https://www.figma.com/design/J4T0EWjnwI6DOZlCcLv2Bp/UI-UX-Web-Penyewaan?node-id=25-58
[figma-checkout]: https://www.figma.com/design/J4T0EWjnwI6DOZlCcLv2Bp/UI-UX-Web-Penyewaan?node-id=25-59
[figma-checkout-prototype]: https://www.figma.com/design/J4T0EWjnwI6DOZlCcLv2Bp/UI-UX-Web-Penyewaan?node-id=182-876
[figma-sukses]: https://www.figma.com/design/J4T0EWjnwI6DOZlCcLv2Bp/UI-UX-Web-Penyewaan?node-id=182-1164
[figma-tiket]: https://www.figma.com/design/J4T0EWjnwI6DOZlCcLv2Bp/UI-UX-Web-Penyewaan?node-id=182-1161
[figma-riwayat]: https://www.figma.com/design/J4T0EWjnwI6DOZlCcLv2Bp/UI-UX-Web-Penyewaan?node-id=81-307
[figma-sign-up]: https://www.figma.com/design/J4T0EWjnwI6DOZlCcLv2Bp/UI-UX-Web-Penyewaan?node-id=6-392
[figma-login]: https://www.figma.com/design/J4T0EWjnwI6DOZlCcLv2Bp/UI-UX-Web-Penyewaan?node-id=6-370
[figma-profil]: https://www.figma.com/design/J4T0EWjnwI6DOZlCcLv2Bp/UI-UX-Web-Penyewaan?node-id=6-322
[figma-role]: https://www.figma.com/design/J4T0EWjnwI6DOZlCcLv2Bp/UI-UX-Web-Penyewaan?node-id=6-413
