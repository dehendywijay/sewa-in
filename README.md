# Sewa-in

Platform web *two-sided rental marketplace* yang menghubungkan **Penyewa**, **Mitra (Pemilik Toko)**, dan **Admin** dalam satu aplikasi. Mendukung eksplorasi katalog toko & barang, pengecekan ketersediaan berbasis unit dan kalender, pemesanan dengan pembayaran **Midtrans Sandbox**, *chat* langsung, hingga manajemen stok unit, jadwal servis, foto produk, dan pesanan.

---

## Fitur Utama

Mengacu pada **PRD Sewa.In v1.0** serta implementasi aktual pada codebase:

| ID | Fitur | Prioritas | Implementasi Saat Ini |
| :--- | :--- | :---: | :--- |
| **FR-01** | **Autentikasi, Sesi & Peran** | *Must-have* | Registrasi (kata sandi min. 15 karakter), login, logout, sesi cookie `sewain_session` (`HttpOnly`), hashing `scrypt`, *rate limiting* (`AuthThrottle`), serta peran `USER`, pemilik toko (`Mitra`), dan `ADMIN`. |
| **FR-02** | **Beranda & Katalog Toko** | *Must-have* | *Hero banner* dinamis, daftar toko rental aktif, dan filter kategori (`Semua`, `Elektronik`, `Handphone & Gadget`, `Otomotif`, `Fashion`, `Lifestyle`). |
| **FR-03** | **Pencarian, Filter & Profil Toko** | *Must-have* | Pencarian barang *real-time* dari bilah pencarian global (`/api/barang`), filter kategori toko (`/api/toko`), halaman profil toko (`/toko/[id]`), serta penanganan halaman `404`. |
| **FR-04** | **Detail Barang, Keranjang & *Share*** | *Must-have* | Galeri foto produk, detail kelengkapan unit, kebijakan sewa, ulasan, fitur salin tautan (*Share*), serta keranjang barang (`/api/keranjang`). |
| **FR-05** | ***Chat* Penyewa & Pemilik Toko** | *Should-have* | Percakapan langsung per produk antara penyewa dan pemilik toko (`/api/chat`, `/api/chat/[id]`). |
| **FR-06** | **Ketersediaan Kalender & Formulir Sewa** | *Must-have* | Cek ketersediaan stok per unit & kalender bulanan (`/api/barang/[id]/ketersediaan/kalender`), wajib login untuk memesan, pilihan layanan (`ambil` / `antar`), kalkulasi tarif harian + biaya layanan + pajak, serta enkripsi data penyewa (`AES-256-GCM`). |
| **FR-07** | **Pembayaran Midtrans & Manajemen Pesanan** | *Must-have* | Penguncian stok sementara 30 menit (`PENDING_PAYMENT`), integrasi **Midtrans Sandbox Snap** (**GoPay / QRIS**, **BCA VA**, **BNI VA**, **BRI VA**), verifikasi *webhook* (`/api/pembayaran/midtrans`), halaman akun (`/akun`) untuk pantau detail & status pesanan, serta alur serah terima (`PAID` → `IN_RENTAL` → `COMPLETED`). |
| **FR-08** | **Dashboard Mitra & Panel Admin** | *Must-have* | **Mitra (`/mitra`)**: kelola unit stok, blokir jadwal servis unit, unggah foto *cover* & galeri ke Supabase Storage (konversi WebP via `sharp`), dan kelola pesanan toko. **Admin (`/admin`)**: kelola seluruh toko, CRUD & arsip barang, metrik ringkasan, dan pengawasan seluruh pesanan. |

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
│   └── test-api.md             # Panduan lengkap pengujian endpoint API & contoh payload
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
- **Node.js** versi 20 atau lebih baru
- **PostgreSQL** (disarankan Supabase)
- **Supabase Storage** (untuk fitur unggah foto produk di dashboard mitra)
- **Midtrans Sandbox** (untuk menguji sesi pembayaran Snap & *webhook*)

### Langkah Instalasi

1. **Clone repository**
   ```bash
   git clone <url-repository>
   cd sewa-in
   ```

2. **Install dependensi**
   ```bash
   npm install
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

## Tim Project

| Peran | Nama |
| :--- | :--- |
| **Back end/Front end** | Dehendy Wijaya |
| **Dokumen** | Banu Arief Muzaki |
