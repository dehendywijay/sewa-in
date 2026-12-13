import type { CatalogBanner, HelpTopic, PopularSearch, RentalCheckoutOptions, RentalItem, RentalPolicy } from "./types";

const asset = "/sewa-in/";

const products = {
  kamera: {
    name: "Kamera Mirrorless", category: "Elektronik", image: `${asset}camera.webp`, location: "Cimahi, Jawa Barat", price: 125_000,
    description: "Kamera mirrorless dengan lensa zoom untuk dokumentasi acara, fotografi produk, dan pembuatan konten. Paket sewa harian ini cocok untuk pemotretan singkat atau perjalanan yang membutuhkan perlengkapan ringkas.",
    included: ["Kamera dan lensa zoom", "Tas kamera", "Pengisi daya", "2 baterai"],
    gallery: [
      { src: `${asset}kamera-depan.webp`, alt: "Kamera mirrorless dan lensa dilihat dari depan" },
      { src: `${asset}kamera-belakang.webp`, alt: "Layar dan tombol di bagian belakang kamera mirrorless" },
      { src: `${asset}kamera-paket.webp`, alt: "Kamera, tas, pengisi daya, dan dua baterai" },
    ],
  },
  ps5: {
    name: "PlayStation 5", category: "Elektronik", image: `${asset}gaming.webp`, location: "Bandung, Jawa Barat", price: 150_000,
    description: "Konsol untuk bermain di rumah atau mengisi acara bersama teman. Siapkan TV atau monitor dengan port HDMI sebelum menggunakan perangkat.",
    included: ["Konsol PlayStation 5", "Kontroler", "Kabel daya", "Kabel HDMI"], keywords: "rental ps konsol game",
  },
  motor: {
    name: "Skuter Matic", category: "Otomotif", image: `${asset}scooter.webp`, location: "Bandung, Jawa Barat", price: 90_000,
    description: "Skuter otomatis untuk kegiatan harian dan perjalanan di dalam kota. Bagasi di bawah jok dapat digunakan untuk menyimpan barang kecil.",
    included: ["Skuter matic", "Helm"], keywords: "motor kendaraan",
  },
  "skuter-klasik": {
    name: "Skuter Klasik", category: "Otomotif", image: `${asset}classic.webp`, location: "Bandung, Jawa Barat", price: 125_000,
    description: "Skuter bergaya klasik untuk jalan-jalan santai atau sebagai properti foto. Konfirmasi lokasi serah terima dengan penyedia sebelum hari pemakaian.",
    included: ["Skuter klasik", "Helm"], keywords: "motor vespa kendaraan",
  },
  iphone: {
    name: "iPhone 15 Pro", category: "Handphone & Gadget", image: `${asset}phone.webp`, location: "Cimahi, Jawa Barat", price: 175_000,
    description: "Ponsel untuk mengambil foto, merekam video, atau menggantikan perangkat sementara. Simpan salinan berkas yang kamu buat sebelum mengembalikan ponsel.",
    included: ["iPhone 15 Pro", "Kabel USB-C"], keywords: "hp ponsel apple",
  },
  angkot: {
    name: "Angkot Harian", category: "Otomotif", image: `${asset}minivan.webp`, location: "Bandung, Jawa Barat", price: 350_000,
    description: "Kendaraan untuk perjalanan rombongan, antar-jemput acara, dan kegiatan komunitas. Konfirmasi kapasitas penumpang, rute, serta kebutuhan pengemudi dengan penyedia.",
    included: ["Kendaraan angkot"], keywords: "mobil angkutan minibus kendaraan",
  },
  sneakers: {
    name: "Sneakers High Top", category: "Fashion", image: `${asset}sneakers.webp`, location: "Bandung, Jawa Barat", price: 65_000,
    description: "Sepatu high top warna krem untuk pemotretan, acara, atau kebutuhan kostum. Tanyakan ukuran yang tersedia sebelum menentukan tanggal sewa.",
    included: ["Sepasang sneakers"], keywords: "sepatu",
  },
  speaker: {
    name: "Speaker Bluetooth", category: "Lifestyle", image: `${asset}speaker.webp`, location: "Cimahi, Jawa Barat", price: 70_000,
    description: "Speaker portabel untuk mendengarkan musik saat berkumpul atau beraktivitas. Hubungkan perangkat pemutar audio melalui Bluetooth.",
    included: ["Speaker portabel", "Kabel pengisian"], keywords: "audio musik sound",
  },
  xbox: {
    name: "Xbox Series S", category: "Elektronik", image: `${asset}xbox.webp`, location: "Bandung, Jawa Barat", price: 120_000,
    description: "Konsol digital berukuran ringkas untuk sesi bermain di rumah. Tanyakan pilihan game kepada penyedia sebelum menyewa.",
    included: ["Konsol Xbox Series S", "Kontroler", "Kabel daya", "Kabel HDMI"], keywords: "rental konsol game",
  },
} satisfies Record<string, Omit<RentalItem, "id">>;

export const rentals: readonly RentalItem[] = Object.entries(products).map(([id, item]) => ({ id, ...item }));

export function findRental(id: string) {
  return rentals.find((item) => item.id === id);
}

export const popularSearches: readonly PopularSearch[] = [
  { title: "Rental PS", image: products.ps5.image },
  { title: "Angkot", image: products.angkot.image },
  { title: "iPhone", image: products.iphone.image },
];

export const banners: readonly CatalogBanner[] = [
  { title: "Sewa barang jadi lebih mudah.", description: "Dari konsol game sampai kendaraan, temukan barang sewaan untuk kebutuhanmu.", image: `${asset}hero.webp`, category: "Semua" },
  { title: "Siap main kapan saja.", description: "Sewa konsol untuk mabar, akhir pekan, atau acara bareng teman.", image: products.ps5.image, category: products.ps5.category },
  { title: "Jalan-jalan lebih praktis.", description: "Temukan pilihan kendaraan sewaan untuk perjalananmu berikutnya.", image: products.angkot.image, category: products.angkot.category },
];

export const defaultRentalPolicies: readonly RentalPolicy[] = [
  { title: "Pengambilan", text: "Konfirmasi tanggal, jam, dan titik serah terima dengan penyedia sebelum mengambil barang." },
  { title: "Pemakaian", text: "Periksa kondisi dan kelengkapan barang saat serah terima. Tanyakan ketentuan deposit kepada penyedia." },
  { title: "Pengembalian", text: "Kembalikan seluruh perlengkapan sesuai jadwal yang disepakati. Hubungi penyedia jika jadwal berubah." },
];

export const rentalCheckout: RentalCheckoutOptions = {
  genders: [
    { value: "male", label: "Laki-laki" },
    { value: "female", label: "Perempuan" },
  ],
  services: [
    { value: "ambil", label: "Ambil di lokasi", fee: 0 },
    { value: "antar", label: "Pengantaran", fee: 15_000 },
  ],
  tax: 0,
};

export const helpTopics: readonly HelpTopic[] = [
  { title: "Cara Sewa", description: "Cari barang, buka detailnya, lalu tambahkan ke keranjang untuk melihat ringkasan pilihanmu." },
  { title: "Pusat Bantuan", description: "Informasi bantuan akan tersedia saat layanan sewa dibuka." },
  { title: "Tentang Kami", description: "Sewa-in mempertemukan pencari barang sewaan dengan pilihan barang untuk berbagai kebutuhan." },
  { title: "Rilis Fitur Terbaru", description: "Jelajahi katalog, cari barang, dan coba keranjang pada pratinjau Sewa-in." },
];

