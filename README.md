This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Menjalankan API Sewa-in

Isi `.env` berdasarkan `.env.example`. Gunakan URL Supabase untuk `DATABASE_URL` dan URL Session pooler port 5432 atau Direct connection untuk `DIRECT_URL`. Jika kata sandi memuat karakter khusus, enkode bagian kata sandinya saja. Buat `RENTAL_DATA_KEY` dengan perintah di `.env.example` dan simpan kunci yang sama selama data penyewa masih digunakan.

Sertifikat CA resmi Supabase tersedia di `prisma/supabase-ca.crt`. Untuk verifikasi TLS, gunakan `sslmode=verify-full&sslrootcert=prisma%2Fsupabase-ca.crt` pada URL aplikasi. Pada URL migrasi, gunakan `sslmode=require&sslaccept=strict&sslcert=supabase-ca.crt` dengan jalur CA relatif ke folder skema Prisma.

```bash
npm ci
npm run db:migrate
npm run db:seed
npm run dev
```

`db:seed` mengisi katalog contoh dan **Toko A Rental Mobil (Demo)** dengan Brio, Avanza, serta Innova Zenix. Untuk menerima chat sebagai pemilik katalog umum, daftarkan akun, atur `SEED_OWNER_EMAIL` ke email akun itu, lalu jalankan seed lagi. Seed akan memindahkan barang katalog umum yang masih dimiliki akun katalog bawaan.

| Fitur | Endpoint |
| --- | --- |
| Katalog toko dan pencarian berdasarkan toko atau barang | `GET /api/toko` dengan `q` dan `category` opsional |
| Kelola toko rental sebagai admin | `GET /api/toko?scope=all`, `POST /api/toko`, `GET /api/toko/[id]`, `PATCH /api/toko/[id]` |
| Daftar, filter, dan detail barang beserta ulasan | `GET /api/barang`, `GET /api/barang/[id]` |
| Kelola barang | `POST /api/barang`, `PATCH /api/barang/[id]`, `DELETE /api/barang/[id]` |
| Ketersediaan barang dan estimasi biaya | `GET /api/barang/[id]/ketersediaan` dengan `startDate`, `returnDate`, dan `service` |
| Daftar, masuk, sesi, dan keluar | `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/session`, `POST /api/auth/logout` |
| Keranjang akun | `GET`, `POST`, `DELETE /api/keranjang` |
| Pesanan akun dan pembatalan | `GET`, `POST /api/pemesanan`, `PATCH /api/pemesanan/[id]` |
| Percakapan barang dan pesan | `GET`, `POST /api/chat`, `GET /api/chat/[id]` |

Pesanan baru menahan jadwal selama 30 menit dan berstatus menunggu pembayaran. Integrasi penyedia pembayaran adalah tahap terpisah.

### CRUD barang

Masuk sebelum membuat, mengubah, atau menghapus barang. API mengambil pemilik dari sesi saat barang dibuat. Pemilik bisa mengubah dan mengarsipkan barangnya sendiri. Akun dengan peran `ADMIN` bisa mengelola semua barang. Pendaftaran publik memberi peran `USER`.

`GET /api/barang?scope=mine` menampilkan barang milik akun. `GET /api/barang?scope=all` memberi admin daftar semua barang, termasuk yang sudah diarsipkan. Keduanya mengembalikan `ownerId` dan `deletedAt` untuk kebutuhan panel pengelola.

Setiap akun penyedia memiliki satu toko. Toko dibuat saat akun menambahkan barang pertamanya. Migrasi mengelompokkan barang lama ke toko pemiliknya. Respons barang menyertakan `store.id` dan `store.name`. Buka `/toko/<store.id>` dari detail barang untuk melihat semua barang aktif milik toko itu.

### Panel admin

Buka `/admin` dengan akun berperan `ADMIN`. Pengelola database bisa memberi peran tersebut pada kolom `role` di tabel `User` untuk akun yang ditunjuk. Untuk membuat toko lewat panel, masukkan email penyedia yang sudah terdaftar. Admin bisa menambah barang atas nama toko, mengubahnya, dan mengarsipkannya. Pembuatan barang memakai `POST /api/barang` dengan `storeId`, dan untuk membaca inventaris toko gunakan `GET /api/barang?scope=all&storeId=<id>`.

Contoh JSON untuk `POST /api/barang`.

```json
{
  "name": "Kamera Mirrorless",
  "category": "Elektronik",
  "location": "Cimahi, Jawa Barat",
  "price": 125000,
  "description": "Kamera sewaan dengan lensa zoom dan tas pelindung.",
  "image": "/sewa-in/camera.webp",
  "included": ["Kamera", "Lensa", "Tas"],
  "gallery": [{ "src": "/sewa-in/kamera-belakang.webp", "alt": "Tampak belakang kamera" }]
}
```

`price` adalah tarif per hari dalam rupiah. `image` dan `gallery` menerima aset katalog atau URL dari bucket publik proyek Supabase yang dikonfigurasi. Kirim kolom yang ingin diubah melalui `PATCH`. Jika `gallery` disertakan, daftar foto lama digantikan dengan daftar baru. `DELETE` mengembalikan `204` dan menyimpan riwayat sewa serta percakapan.

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
