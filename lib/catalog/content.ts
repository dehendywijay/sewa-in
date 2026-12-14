import type { CatalogBanner, HelpTopic, RentalCheckoutOptions, RentalItem, RentalPolicy } from "./types";

const mainBanner: CatalogBanner = {
  title: "Sewa barang jadi lebih mudah.",
  description: "Dari konsol game sampai kendaraan, temukan barang sewaan untuk kebutuhanmu.",
  image: "/sewa-in/hero.webp",
  category: "Semua",
};

export function catalogHighlights(items: readonly RentalItem[]) {
  const byCategory = Map.groupBy(items, ({ category }) => category);
  const featuredItems = Array.from(byCategory.values(), ([item]) => item).slice(0, 3);
  const categoryBanners: CatalogBanner[] = featuredItems.slice(0, 2).map(({ category, image }) => ({
    title: `Jelajahi ${category}`,
    description: "Lihat barang dan tarif sewa di kategori ini.",
    category,
    image,
  }));
  return { featuredItems, banners: [mainBanner, ...categoryBanners] };
}

export const defaultRentalPolicies: readonly RentalPolicy[] = [
  { title: "Pengambilan", text: "Konfirmasi tanggal, jam, dan titik serah terima dengan penyedia sebelum mengambil barang." },
  { title: "Pemakaian", text: "Periksa kondisi dan kelengkapan barang saat serah terima. Tanyakan ketentuan deposit kepada penyedia." },
  { title: "Pengembalian", text: "Kembalikan seluruh perlengkapan sesuai jadwal yang disepakati. Hubungi penyedia jika jadwal berubah." },
];

export const rentalCheckout = {
  genders: [
    { value: "male", label: "Laki-laki" },
    { value: "female", label: "Perempuan" },
  ],
  services: [
    { value: "ambil", label: "Ambil di lokasi", fee: 0 },
    { value: "antar", label: "Pengantaran", fee: 15_000 },
  ],
  tax: 0,
} as const satisfies RentalCheckoutOptions;

export const helpTopics: readonly HelpTopic[] = [
  { title: "Cara Sewa", description: "Buka detail barang, cek ketersediaan untuk tanggal yang kamu inginkan, lalu buat pesanan dari formulir sewa." },
  { title: "Pusat Bantuan", description: "Untuk pertanyaan tentang barang atau jadwal sewa, gunakan chat penyedia dari halaman detail barang." },
  { title: "Tentang Kami", description: "Sewa-in mempertemukan pencari barang sewaan dengan pilihan barang untuk berbagai kebutuhan." },
];
