# Sewa-in

Platform web *two-sided rental marketplace* yang menghubungkan **Penyewa**, **Mitra (Pemilik Toko)**, dan **Admin** dalam satu aplikasi. Mendukung eksplorasi katalog toko & barang, pengecekan ketersediaan berbasis unit dan kalender, pemesanan dengan pembayaran **Midtrans Sandbox**, *chat* langsung, hingga manajemen stok unit, jadwal servis, foto produk, dan pesanan.

[Repositori GitHub](https://github.com/dehendywijay/sewa-in) · [Figma Modul 5](https://www.figma.com/design/J4T0EWjnwI6DOZlCcLv2Bp/UI-UX-Web-Penyewaan?node-id=182-642&p=f) · [PRD Modul 7 dalam PDF](docs/PRD-Modul-7-Sewa-In.pdf) · [Demo Sewa-in](https://sewa-in.vercel.app/)

---

## Fitur Utama

Kebutuhan fitur dan petanya ke section Figma tercantum di [PRD Modul 7](docs/PRD-Modul-7-Sewa-In.pdf).

| ID | Fitur | Prioritas | Implementasi Saat Ini |
| :--- | :--- | :---: | :--- |
| **FR-01** | **Autentikasi, Sesi & Peran** | *Must-have* | Registrasi (kata sandi min. 15 karakter), login, logout, sesi cookie `sewain_session` (`HttpOnly`), hashing `scrypt`, *rate limiting* (`AuthThrottle`), serta peran `USER`, pemilik toko (`Mitra`), dan `ADMIN`. |
| **FR-02** | **Beranda & Katalog Toko** | *Must-have* | *Hero banner* dinamis, daftar toko rental aktif, filter kategori, dan menu hamburger yang dapat dibuka atau ditutup di layar ponsel. |
| **FR-03** | **Pencarian, Filter & Profil Toko** | *Must-have* | Pencarian dari bilah global menampilkan kartu barang (`/api/barang`). Pengguna bisa memakai filter kategori, membuka profil toko (`/toko/[id]`), dan melihat pesan saat hasil pencarian kosong. |
| **FR-04** | **Detail Barang, Keranjang & *Share*** | *Must-have* | Galeri foto produk, detail kelengkapan unit, kebijakan sewa, ulasan, fitur salin tautan (*Share*), serta keranjang barang (`/api/keranjang`). |
| **FR-05** | ***Chat* Penyewa & Pemilik Toko** | *Should-have* | Percakapan langsung per produk antara penyewa dan pemilik toko (`/api/chat`, `/api/chat/[id]`). |
| **FR-06** | **Ketersediaan Kalender & Formulir Sewa** | *Must-have* | Cek ketersediaan stok per unit & kalender bulanan (`/api/barang/[id]/ketersediaan/kalender`), wajib login untuk memesan, pilihan layanan (`ambil` / `antar`), kalkulasi tarif harian + biaya layanan + pajak, serta enkripsi data penyewa (`AES-256-GCM`). |
| **FR-07** | **Pembayaran Midtrans & Manajemen Pesanan** | *Must-have* | Penguncian stok sementara 30 menit (`PENDING_PAYMENT`), integrasi **Midtrans Sandbox Snap** (**GoPay / QRIS**, **BCA VA**, **BNI VA**, **BRI VA**), verifikasi *webhook* (`/api/pembayaran/midtrans`), halaman akun (`/akun`) untuk pantau detail & status pesanan, serta alur serah terima (`PAID` → `IN_RENTAL` → `COMPLETED`). |
| **FR-08** | **Panel Admin** | *Must-have* | Kelola toko, pemilik toko, produk, arsip, dan pantau pesanan lintas toko. |
| **FR-09–FR-11** | **Dashboard Mitra & Keranjang** | *Must-have* | Mitra mengelola stok, servis, foto produk, dan serah terima pesanan tokonya. Penyewa dapat menyimpan barang di keranjang sebelum checkout. |

---

## Tech Stack

- **Framework:** [Next.js 16](https://nextjs.org/) (App Router, Turbopack, `cacheComponents`, `partialPrefetching`) & [React 19](https://react.dev/)
- **Bahasa:** TypeScript 5
- **Styling:** Tailwind CSS 4 (`@tailwindcss/turbopack`) & CSS Modules
- **Database & ORM:** PostgreSQL (Supabase) + [Prisma 7](https://www.prisma.io/) (`@prisma/adapter-pg`)
- **Validasi & Pemrosesan Media:** [Zod 4](https://zod.dev/), [Sharp](https://sharp.pixelplumbing.com/) (optimasi gambar ke WebP), Supabase Storage
- **Payment Gateway:** Midtrans Sandbox (Snap API, Core Status API, & Webhook)

---

## Halaman & Rute Utama

| Rute | Akses | Fungsi |
| :--- | :---: | :--- |
| `/` | Publik | Beranda, hero banner, filter kategori, pencarian barang, & katalog toko |
| `/toko/[id]` | Publik | Profil toko rental beserta daftar barang sewaan aktif |
| `/barang/[id]` | Publik | Detail barang, galeri, kelengkapan, kebijakan, ulasan, keranjang, & chat |
| `/barang/[id]/pembayaran` | Login | Formulir pemesanan, kalender ketersediaan, & *checkout* Midtrans |
| `/akun` | Login | Riwayat & detail pesanan penyewa, aksi pembayaran, & pembatalan |
| `/login`, `/register` | Publik | Halaman masuk & pendaftaran akun |
| `/mitra`, `/mitra/pesanan` | Pemilik Toko | Manajemen unit stok, jadwal servis, upload foto produk, & pesanan toko |
| `/admin`, `/admin/toko/[id]`, `/admin/pesanan` | Admin | Pengelolaan seluruh toko, katalog/arsip produk, metrik, & seluruh pesanan |

---

## Struktur Project

```text
sewa-in/
├── app/
│   ├── (akun)/                 # Halaman login & register
│   ├── (katalog)/              # Beranda, akun, detail barang, pembayaran, & halaman toko
│   ├── admin/                  # Panel admin (daftar toko, workspace toko, & pesanan)
│   ├── mitra/                  # Dashboard mitra (stok unit, servis, upload foto, & pesanan)
│   ├── _components/            # Komponen fitur utama (home, akun, chat, pesanan, dialog)
│   └── api/                    # Route Handlers REST API:
│       ├── auth/               #   login, logout, register, session
│       ├── barang/             #   CRUD barang, ketersediaan, & kalender ketersediaan
│       ├── chat/               #   percakapan penyewa & pemilik toko
│       ├── keranjang/          #   keranjang barang sewa
│       ├── mitra/              #   upload foto produk, manajemen unit, & jadwal servis
│       ├── pembayaran/         #   webhook notifikasi Midtrans
│       ├── pemesanan/          #   buat pesanan, status, serah terima, & sesi pembayaran
│       └── toko/               #   daftar & pengelolaan profil toko
├── components/ui/              # Komponen UI reusable (button, modal, calendar, card, dll.)
├── docs/
│   ├── PRD-Modul-7-Sewa-In.pdf # PRD penugasan Modul 7
│   └── test-api.md             # Panduan pengujian endpoint API & contoh payload
├── lib/
│   ├── catalog/                # Tipe data, format rupiah, skema validasi katalog/foto/unit
│   ├── server/                 # Logika backend (auth, db, catalog, orders, stock, midtrans, storage)
│   └── *.ts                    # API client, kontrak tipe, status pesanan, metode pembayaran
├── prisma/
│   ├── migrations/             # Riwayat migrasi database PostgreSQL
│   ├── schema.prisma           # Skema model Prisma (output client ke app/generated/prisma)
│   └── supabase-ca.crt         # Sertifikat CA SSL untuk koneksi Supabase
├── public/sewa-in/             # Aset gambar statis utama (hero & akun)
├── .env.example                # Template variabel environment
├── next.config.ts              # Konfigurasi Next.js, Turbopack, & remote image Supabase
└── prisma7.config.ts           # Konfigurasi Prisma 7 & URL migrasi
```

---

## Skema Database Utama

Didefinisikan pada [prisma/schema.prisma](prisma/schema.prisma) dengan model utama:
- **Pengguna & Sesi:** `User` (`USER` / `ADMIN`), `Session`, `AuthThrottle`
- **Toko & Katalog:** `RentalStore`, `RentalItem` (mendukung *soft-delete* `deletedAt`), `ProductPhoto`, `RentalReview`
- **Stok & Servis:** `RentalUnit`, `RentalUnitService`
- **Transaksi & Interaksi:** `RentalOrder` (status: `PENDING_PAYMENT`, `PAID`, `IN_RENTAL`, `COMPLETED`, `CANCELLED`, `EXPIRED`, `PAYMENT_FAILED`, `PAYMENT_REVIEW`), `BasketItem`, `RentalConversation`, `ChatMessage`

---

## Cara Menjalankan Project

### Prasyarat
- **Node.js 22.14+ dalam seri 22** dan npm
- **PostgreSQL** (disarankan Supabase)
- **Supabase Storage** (untuk fitur unggah foto produk di dashboard mitra)
- **Midtrans Sandbox** (untuk menguji sesi pembayaran Snap & *webhook*)

### Langkah Instalasi

1. **Clone repository**
   ```bash
   git clone https://github.com/dehendywijay/sewa-in.git
   cd sewa-in
   ```

2. **Install dependensi**
   ```bash
   npm ci
   ```

3. **Konfigurasi Environment Variables**

   Salin [.env.example](.env.example) menjadi `.env` lalu isi nilainya:
   ```env
   # URL Transaction Pooler Supabase (encode karakter khusus pada password)
   DATABASE_URL=

   # URL Session Pooler / Direct Connection untuk migrasi Prisma
   DIRECT_URL=

   # Secret key Supabase Storage untuk upload foto produk mitra
   SUPABASE_SECRET_KEY=

   # Kunci enkripsi AES-256-GCM (32 byte base64) untuk data penyewa
   # Generate: node -e "console.log(require('node:crypto').randomBytes(32).toString('base64'))"
   RENTAL_DATA_KEY=

   # Origin publik aplikasi (opsional, jika di-deploy di balik proxy)
   APP_ORIGIN=

   # Server key Midtrans Sandbox (awalan SB-Mid-server-...)
   MIDTRANS_SERVER_KEY=

   # Signature secret key untuk verifikasi webhook Midtrans Sandbox
   MIDTRANS_SIGNATURE_SECRET_KEY=
   ```

4. **Generate Prisma Client & Jalankan Migrasi Database**
   ```bash
   npx prisma generate --config prisma7.config.ts
   npx prisma migrate deploy --config prisma7.config.ts
   ```

5. **Jalankan Server Development**
   ```bash
   npm run dev
   ```

   Buka [http://localhost:3000](http://localhost:3000) di peramban.

---

## Script Tersedia

| Perintah | Deskripsi |
| :--- | :--- |
| `npm run dev` | Menjalankan server development Next.js di `http://localhost:3000` |
| `npm run build` | Membangun aplikasi untuk produksi |
| `npm run start` | Menjalankan server hasil *build* produksi |
| `npm run lint` | Menjalankan pengecekan ESLint |
| `npm run db:migrate` | Menjalankan `prisma migrate deploy` |

---

## Dokumentasi API

Daftar lengkap seluruh endpoint REST API, aturan validasi, contoh *request body* JSON, dan alur uji coba di Postman tersedia pada [docs/test-api.md](docs/test-api.md).

---

## Tim dan kontribusi

| Anggota | Peran | Kontribusi yang tercatat |
| --- | --- | --- |
| Dehendy Wijaya | Fullstack Developer | Mengembangkan pencarian barang, akses checkout, panel mitra, dan unggah foto ke Supabase. [Commit pencarian dan akses checkout](https://github.com/dehendywijay/sewa-in/commit/a236918) · [Commit unggah foto](https://github.com/dehendywijay/sewa-in/commit/7406f71) |
| Banu Arief Muzaki | QA | Memperbarui dokumentasi setup, struktur proyek, dan panduan pengujian yang dirujuk di README. [Commit dokumentasi](https://github.com/dehendywijay/sewa-in/commit/57323df) |

## Log prompt AI dan perbaikan

Prompt diringkas dari arahan Dehendy dan brief Modul 7 saat merevisi prototipe dengan Codex.

| Bagian yang direvisi | Ringkasan prompt revisi | Hasil perbaikan |
| --- | --- | --- |
| Hasil pencarian | Ubah hasil pencarian agar menampilkan barang yang cocok. Saat kartu diklik, buka detail barangnya. | Pencarian menampilkan kartu produk dengan foto, tarif, dan tautan ke detail. |
| Akses pembayaran dan pesanan | Perbaiki akses checkout dan pesanan agar pengunjung login dulu, lalu kembali ke halaman yang dituju. | Server memeriksa sesi pada halaman checkout dan pesanan. Tujuan awal diteruskan ke halaman login. |
| Kolom Tempat Lahir | Perketat validasi Tempat Lahir agar angka ditolak pada formulir pembayaran. | Validasi checkout menolak angka pada nama tempat lahir. |
| Penyimpanan foto katalog | Pindahkan foto produk ke bucket `product-photos`. Cek foto tampil di katalog sebelum menghapus salinan lokal. | URL foto utama dan galeri diperbarui ke Supabase Storage. Foto diuji di katalog sebelum salinan lokal dihapus. |
| Navigasi ponsel | Sesuaikan header ponsel dengan brief Modul 7. Pastikan menu hamburger bisa dibuka dan ditutup. | Menu membuka navigasi dan tautan akun. Tombol Escape menutup menu dan mengembalikan fokus ke tombol hamburger. |

## Pengujian prototipe Modul 7

| Pemeriksaan | Hasil build lokal |
| --- | --- |
| Responsivitas beranda | Tampilan 360, 390, 768, dan 1440 px dapat digunakan tanpa scroll horizontal. Header desktop menampilkan tombol akun saat ruang mencukupi. |
| Menu ponsel | Pada 360 px, menu dapat dibuka, menampilkan Beranda, Katalog toko, Masuk, dan Daftar untuk pengunjung, lalu ditutup dengan tombol Escape. Fokus kembali ke tombol menu. |
| Filter dan modal | Filter Otomotif menampilkan dua toko pada data demo. Modal keranjang dapat dibuka dan ditutup. |
| Pencarian dan detail | Pencarian Toyota Avanza menghasilkan dua kartu barang. Kartu membuka detail, dan tab Kebijakan menampilkan isi yang sesuai. |
| Akses checkout | Tombol Cek barang sekarang mengarahkan pengunjung ke login dengan tujuan kembali ke checkout. Detail barang dan login diperiksa pada 360 px. |
| Build | `npm run build` serta lint untuk komponen yang diubah berhasil. |

Figma Modul 5 menjadi acuan hierarki beranda, kartu katalog, tab detail, dan checkout. Bagian desain yang masih berstatus **Rencana** dicatat di [PRD Modul 7](docs/PRD-Modul-7-Sewa-In.pdf).
