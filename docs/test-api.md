# Panduan tes API Sewa-in

Gunakan `http://localhost:3000` sebagai base URL jika server berjalan di port 3000. Di Postman, buat variabel `baseUrl` dengan nilai tersebut dan kirim permintaan ke alamat seperti `{{baseUrl}}/api/barang`. Gunakan host yang sama untuk semua permintaan agar cookie ikut terkirim.

- Untuk permintaan yang memiliki body JSON, pilih **Body → raw → JSON**. Header yang dibutuhkan adalah `Content-Type: application/json`.
- Register dan login mengirim cookie `sewain_session`. Aktifkan cookie jar di Postman atau kirim header `Cookie: sewain_session=<nilai-cookie>` jika alat tesmu menyimpan cookie secara manual.
- Isi `{{itemId}}`, `{{conversationId}}`, dan `{{orderId}}` dengan ID dari respons sesuai petunjuk di bawah. Kalau tes tanpa variabel, ganti placeholder secara langsung.

## 1. Akun dan sesi

| Endpoint | Field permintaan | Respons sukses |
| --- | --- | --- |
| `POST /api/auth/register` | Body wajib `name`, `email`, `password`, `confirmation` | `201` dan `user`, sekaligus membuka sesi |
| `POST /api/auth/login` | Body wajib `email`, `password` | `200` dan `user`, sekaligus membuka sesi |
| `GET /api/auth/session` | Tanpa body | `200` dan `user`, bernilai `null` jika belum masuk |
| `POST /api/auth/logout` | Body JSON kosong `{}` | `200` dan `{ "user": null }` |

**Register akun pemilik**

```json
{
  "name": "Pemilik Uji Sewa-in",
  "email": "pemilik-sewain-001@example.test",
  "password": "SewaIn-Dummy-2026!",
  "confirmation": "SewaIn-Dummy-2026!"
}
```

Buat akun penyewa menggunakan body yang sama. Ganti `name` menjadi `Penyewa Uji Sewa-in` dan `email` menjadi `penyewa-sewain-001@example.test`. Ganti akhiran email jika alamatnya sudah terdaftar. Kata sandi pendaftaran minimal 15 karakter dan `confirmation` harus sama.

**Login akun pemilik**

```json
{
  "email": "pemilik-sewain-001@example.test",
  "password": "SewaIn-Dummy-2026!"
}
```

## 2. Katalog dan CRUD barang

| Endpoint | Field permintaan | Akses dan respons sukses |
| --- | --- | --- |
| `GET /api/toko` | Query opsional `q` dan `category` | Publik, `200` dan `stores` berisi ringkasan toko yang memiliki barang aktif. Contoh `?q=brio&category=Otomotif` |
| `GET /api/toko?scope=all` | Query `scope=all` | Admin, `200` dan `stores` termasuk toko kosong serta informasi pemilik |
| `POST /api/toko` | Body wajib `name`, `ownerEmail`. Opsional `location`, `description`, `openingHours` | Admin, `201` dan `store` |
| `GET /api/toko/{{storeId}}` | ID toko di URL | Admin, `200` dan `store` |
| `PATCH /api/toko/{{storeId}}` | ID toko di URL. Body minimal satu field profil `name`, `location`, `description` atau `openingHours` | Admin, `200` dan `store` |
| `GET /api/barang` | Query opsional `q`, `category`, `scope`, `storeId` | Sesuai `scope`, `200` dan `items` |
| `POST /api/barang` | Body wajib `name`, `category`, `location`, `price`, `description`, `image`. Opsional `included`, `keywords`, `gallery`. Admin juga bisa mengirim `storeId` | Akun masuk, `201` dan `item` |
| `GET /api/barang/{{itemId}}` | ID barang di URL | Publik, `200` dan `item` |
| `PATCH /api/barang/{{itemId}}` | ID barang di URL. Body minimal satu field dari daftar field tambah barang | Pemilik atau admin, `200` dan `item` |
| `DELETE /api/barang/{{itemId}}` | ID barang di URL, tanpa body | Pemilik atau admin, `204`. Barang diarsipkan |
| `GET /api/barang/{{itemId}}/ketersediaan` | ID barang di URL. Query wajib `startDate`, `returnDate`, `service` | Publik, `200` dan `quote` |

**Buat toko sebagai admin**

```json
{
  "name": "Rental Kendaraan Dago",
  "ownerEmail": "pemilik-sewain-001@example.test",
  "location": "Dago, Bandung",
  "description": "Toko contoh untuk uji panel pengelolaan rental.",
  "openingHours": "Senin–Sabtu, 08.00–18.00 WIB"
}
```

Pemilik harus sudah terdaftar dan belum memiliki toko. Simpan `store.id` sebagai `{{storeId}}`. Untuk menambah barang ke toko ini sebagai admin, tambahkan `"storeId": "{{storeId}}"` pada contoh body barang.

**Tambah barang sebagai pemilik**

```json
{
  "name": "Kamera Mirrorless Uji",
  "category": "Elektronik",
  "location": "Bandung, Jawa Barat",
  "price": 125000,
  "description": "Kamera sewaan untuk uji katalog dengan lensa dan tas.",
  "image": "/sewa-in/camera.webp",
  "included": ["Kamera", "Lensa", "Tas"],
  "keywords": "kamera mirrorless fotografi",
  "gallery": [
    {
      "src": "/sewa-in/kamera-belakang.webp",
      "alt": "Tampak belakang kamera"
    }
  ]
}
```

Simpan `item.id` dari respons sebagai `{{itemId}}`. Tarif `price` adalah angka rupiah bulat positif per hari. `included` berupa array string. Jika dikirim, `gallery` berisi maksimal 6 objek dengan `src` dan `alt`. Contoh di atas memakai aset yang sudah ada di proyek.

**Ubah harga dan lokasi**

```json
{
  "price": 135000,
  "location": "Cimahi, Jawa Barat"
}
```

Kalau `gallery` disertakan saat update, daftar itu menggantikan galeri sebelumnya. Kirim `"gallery": []` untuk mengosongkan galeri.

**Contoh URL untuk baca barang**

```text
GET {{baseUrl}}/api/barang?q=kamera&category=Elektronik
GET {{baseUrl}}/api/barang?scope=mine
GET {{baseUrl}}/api/barang?scope=all
GET {{baseUrl}}/api/barang/{{itemId}}
GET {{baseUrl}}/api/barang/{{itemId}}/ketersediaan?startDate=2026-12-16&returnDate=2026-12-18&service=ambil
```

- Kategori barang yang tersedia adalah `Elektronik`, `Handphone & Gadget`, `Otomotif`, `Fashion`, dan `Lifestyle`. Filter katalog menerima `Semua` sebagai default. Di URL, enkode `Handphone & Gadget` sebagai `Handphone%20%26%20Gadget` atau masukkan nilainya melalui tab **Params**.
- `scope=public` adalah default. `scope=mine` menampilkan barang milik akun yang sedang masuk. `scope=all` menampilkan semua barang untuk akun `ADMIN`. Daftar pengelola mencakup barang yang diarsipkan dengan field `ownerId` dan `deletedAt`.
- Format tanggal sewa adalah `YYYY-MM-DD`. Jika tanggal contoh sudah lewat, pakai tanggal mulai hari ini atau sesudahnya menurut waktu Jakarta, lalu pilih tanggal kembali 1–90 hari setelahnya. Nilai `service` adalah `ambil` atau `antar`.

## 3. Keranjang

Semua endpoint keranjang memerlukan sesi.

| Endpoint | Field permintaan | Respons sukses |
| --- | --- | --- |
| `GET /api/keranjang` | Tanpa body | `200` dan `items` |
| `POST /api/keranjang` | Body wajib `rentalItemId` | `200` dan `items` setelah penambahan |
| `DELETE /api/keranjang` | Body wajib `rentalItemId` | `200` dan `items` setelah penghapusan |

Pakai body ini untuk menambah atau menghapus barang.

```json
{
  "rentalItemId": "{{itemId}}"
}
```

## 4. Pesanan

Semua endpoint pesanan memerlukan sesi penyewa.

| Endpoint | Field permintaan | Respons sukses |
| --- | --- | --- |
| `GET /api/pemesanan` | Tanpa body | `200` dan `orders` milik akun |
| `POST /api/pemesanan` | Semua field pada contoh JSON di bawah wajib dikirim. `email` boleh berupa string kosong | `201` dan `order` baru. Pengulangan dengan `requestId` dan pilihan sewa yang sama mengembalikan `200` |
| `PATCH /api/pemesanan/{{orderId}}` | ID pesanan di URL dan body JSON kosong `{}` | `200` dan `{ "status": "CANCELLED" }` untuk pesanan aktif milik akun |

**Buat pesanan sebagai penyewa**

```json
{
  "rentalItemId": "{{itemId}}",
  "requestId": "c69dd9ac-ff4c-4e2b-a963-d3a7a8a27003",
  "name": "Penyewa Uji Sewa-in",
  "identity": "0000000000000000",
  "gender": "male",
  "birthplace": "Bandung",
  "birthdate": "2000-01-01",
  "phone": "08000000000",
  "email": "penyewa-sewain-001@example.test",
  "address": "Jalan Contoh No. 10, Bandung",
  "startDate": "2026-12-16",
  "returnDate": "2026-12-18",
  "service": "ambil"
}
```

- `requestId` harus UUID. Buat UUID baru untuk tiap pesanan baru. Di Postman, kamu bisa memakai `"requestId": "{{$guid}}"` untuk menghasilkan nilai baru setiap pengiriman. Saat mengetes pengulangan pesanan, pakai UUID tetap.
- `identity` harus string berisi 16 digit. `phone` harus string berisi 8–15 digit. Pilihan `gender` adalah `male` atau `female`. Aturan tanggal dan layanan sama dengan endpoint ketersediaan.
- Simpan `order.id` sebagai `{{orderId}}`. Pesanan baru berstatus `PENDING_PAYMENT` dan menahan jadwal selama 30 menit. Gunakan body `{}` pada endpoint pembatalan selama pesanannya masih aktif.

## 5. Chat

Semua endpoint chat memerlukan sesi. Untuk memulai chat, masuk sebagai penyewa dan gunakan barang milik akun pemilik.

| Endpoint | Field permintaan | Respons sukses |
| --- | --- | --- |
| `GET /api/chat` | Query opsional `barang` berisi ID barang, misalnya `?barang={{itemId}}` | `200` dan `conversations` milik peserta |
| `POST /api/chat` | Body wajib `rentalItemId` dan `body` untuk membuka chat. Pakai `conversationId` dan `body` untuk membalas | `201` dan `conversationId` |
| `GET /api/chat/{{conversationId}}` | ID percakapan di URL | `200` dan `messages` untuk peserta chat |

**Mulai percakapan sebagai penyewa**

```json
{
  "rentalItemId": "{{itemId}}",
  "body": "Halo, apakah kamera ini tersedia untuk dua hari?"
}
```

**Balas sebagai pemilik**

```json
{
  "conversationId": "{{conversationId}}",
  "body": "Halo, kameranya tersedia. Pengambilan bisa di lokasi."
}
```

Simpan `conversationId` dari respons pesan pertama. `body` wajib berisi teks dengan panjang maksimal 1.000 karakter. Setiap body menerima satu jenis ID sesuai operasi.

## Urutan tes yang bisa diikuti

1. Register atau login sebagai pemilik. Buat barang, salin ID-nya, lalu tes baca, filter, dan update.
2. Register atau login sebagai penyewa. Cek ketersediaan, tes keranjang, mulai chat, lalu buat dan batalkan pesanan.
3. Login kembali sebagai pemilik. Buka dan balas chat, lalu arsipkan barang uji. Setelah itu, detail publik barang mengembalikan `404` dan riwayat chat serta pesanan tetap tersedia untuk akun terkait.
4. Coba kasus validasi dengan mengirim `"price": "125000"` atau `"phone": "08abc"`. Keduanya seharusnya memberi `422` dengan detail di `fields`. Tanpa cookie, endpoint yang mewajibkan sesi memberi `401`. Akun biasa yang meminta `scope=all` mendapat `403`.
