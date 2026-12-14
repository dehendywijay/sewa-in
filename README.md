# Sewa.In

Platform *two-sided rental marketplace* berbasis web yang menghubungkan **Penyewa (*Renter*)** dan **Toko Penyewa (*Merchant*)** dalam satu ekosistem akun. Pengguna dapat mencari, menyewa, dan membayar barang kebutuhan secara *end-to-end*, sekaligus membuka toko penyewaan (**Pasang Barangmu**) untuk memonetisasi aset yang dimiliki.

---

## Daftar Fitur (PRD v1.0 — MVP)

Mengacu pada **Product Requirements Document (PRD) Sewa.In v1.0** (13 Desember 2026) dengan standarisasi pencatatan *Functional Requirements* (ID, Prioritas MoSCoW, dan Ringkasan Kriteria Penerimaan):

| ID | Nama Fitur | Prioritas | Deskripsi & Kriteria Utama |
| :--- | :--- | :---: | :--- |
| **FR-01** | **Autentikasi & Peran Ganda** | *Must-have* | Registrasi dan *login* menggunakan *email* & kata sandi. Satu akun mendukung peran ganda sebagai Penyewa dan Toko Penyewa (**Pasang Barangmu**). |
| **FR-02** | **Halaman Beranda (*Home*)** | *Must-have* | *Hero banner* dengan CTA (**Sewa Sekarang** & **Pasang Barangmu**), bagian **Pencarian Paling Banyak Dicari**, dan daftar **Promo Kamu Untuk User Baru**. |
| **FR-03** | **Pencarian, *Filter* & 404** | *Must-have* | Bilah pencarian global di *navbar*, *filter* katalog berdasarkan kategori, harga, lokasi, dan ketersediaan, serta halaman *Error Handling* 404 jika barang tidak ditemukan. |
| **FR-04** | **Detail Katalog (3 Tab) & *Share*** | *Must-have* | Galeri foto produk, informasi toko, tombol **Share** (salin tautan) & CTA **Cek Barang Sekarang!**, serta 3 tab informasi: **Deskripsi** (termasuk daftar kelengkapan), **Kebijakan**, dan **Review**. |
| **FR-05** | ***Chat* Penyewa & Toko** | *Should-have* | Ruang percakapan langsung antara penyewa dan pemilik toko dengan referensi produk untuk menanyakan kondisi unit atau teknis serah terima. |
| **FR-06** | **Formulir Sewa & Kalkulasi Harga** | *Must-have* | Formulir data penyewa, unggah dokumen identitas (`JPG`/`PNG`/`PDF`, maks. 5 MB), pemilihan tanggal sewa, serta kalkulasi otomatis (durasi × tarif harian + biaya layanan). |
| **FR-07** | **Pembayaran & Tiket Sewa** | *Must-have* | Konfirmasi pembayaran (*Confirm Payment*), penguncian stok sementara (*temporary lock* 15 menit untuk mencegah *double booking*), halaman **Pembayaran Berhasil!** dengan ID Transaksi, dan *e-ticket* penyewaan. |
| **FR-08** | **Manajemen Katalog Toko** | *Must-have* | Fitur bagi Toko Penyewa untuk menambah, mengubah, dan menonaktifkan produk lengkap dengan foto, tarif harian, kelengkapan unit, serta kebijakan sewa & pengembalian. |

### Rencana Pengembangan Selanjutnya (*Out-of-Scope* Fase 2)
- Aplikasi *mobile native* (Android & iOS).
- Integrasi pelacakan kurir logistik pihak ketiga secara otomatis.
- Pemotongan denda keterlambatan otomatis (*auto-debit penalty*).

---

## Tech Stack

- **Framework:** [Next.js 16](https://nextjs.org/) (App Router) & [React 19](https://react.dev/)
- **Bahasa:** TypeScript
- **Styling:** Tailwind CSS 4 & CSS Modules
- **ORM & Database:** Prisma 7 (`@prisma/adapter-pg`) + PostgreSQL
- **Desain UI/UX:** Dark Navy (`#0F2537`) & Amber Orange (`#F59E0B`), responsif *desktop* (≥ 1280 px) & *mobile* (≥ 360 px)

---

## Struktur Project

```text
sewa-in/
├── app/
│   ├── (akun)/             # Halaman autentikasi (login & register)
│   ├── (katalog)/          # Beranda, detail barang, & halaman pembayaran
│   ├── _components/        # Komponen khusus halaman beranda & katalog
│   └── api/                # API Route Handlers (auth, barang, keranjang, pemesanan)
├── components/             # Komponen UI reusable (header, footer, tabs, form, dll.)
├── lib/                    # Data katalog, tipe data, dan helper formatting
├── prisma/                 # Skema database, migrasi, dan script seed
├── public/                 # Aset statis & gambar katalog
├── next.config.ts          # Konfigurasi Next.js
└── prisma7.config.ts       # Konfigurasi Prisma 7
```

---

## Cara Menjalankan Project

### Prasyarat
- Node.js versi 20 atau lebih baru
- Database PostgreSQL (untuk fitur backend/API & Prisma)

### Instalasi & Menjalankan Secara Lokal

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

   Buat file `.env` di root project untuk koneksi database PostgreSQL:
   ```env
   DATABASE_URL="postgresql://USER:PASSWORD@HOST:PORT/DATABASE"
   DIRECT_URL="postgresql://USER:PASSWORD@HOST:PORT/DATABASE"
   ```

4. **Generate Prisma Client**
   ```bash
   npx prisma generate --config prisma7.config.ts
   ```

5. **Jalankan server development**
   ```bash
   npm run dev
   ```

   Buka [http://localhost:3000](http://localhost:3000) di peramban untuk melihat aplikasi.

---

## Script Tersedia

| Perintah | Deskripsi |
| :--- | :--- |
| `npm run dev` | Menjalankan server development Next.js di `http://localhost:3000` |
| `npm run build` | Membangun aplikasi untuk produksi |
| `npm run start` | Menjalankan hasil *build* produksi |
| `npm run lint` | Menjalankan pengecekan ESLint |

---

## Tim Project

| Peran | Nama |
| :--- | :--- |
| **Back end/Front end** | Dehendy Wijaya |
| **Dokumen** | Banu Arief Muzaki |
