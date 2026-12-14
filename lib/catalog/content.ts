import type { CatalogBanner, HelpTopic, RentalCheckoutOptions, RentalPolicy, RentalStoreListing } from "./types";

const mainBanner: CatalogBanner = {
  title: "Temukan toko rental pilihanmu.",
  description: "Cari toko atau barang sewaan, lalu lihat katalog dari penyedia yang kamu pilih.",
  image: "/sewa-in/hero.webp",
};

export function catalogBanners(stores: readonly RentalStoreListing[]): CatalogBanner[] {
  const storeBanners = stores.slice(0, 2).map(({ id, name, image, itemCount, location }) => ({
    title: name,
    description: location ? `${itemCount} barang sewaan di ${location}.` : `${itemCount} barang sewaan.`,
    storeId: id,
    image,
  }));
  return [mainBanner, ...storeBanners];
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
