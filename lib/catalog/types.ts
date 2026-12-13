export const categories = ["Semua", "Elektronik", "Handphone & Gadget", "Otomotif", "Fashion", "Lifestyle"] as const;
export type Category = (typeof categories)[number];

export type ProductPhoto = { src: string; alt: string };
export type RentalPolicy = { title: string; text: string };
export type RentalReview = { id: string; author: string; rating: number; comment: string };
export type CatalogBanner = { title: string; description: string; image: string; category: Category };
export type PopularSearch = { title: string; image: string };
export type HelpTopic = { title: string; description: string };
export type RentalService = { value: string; label: string; fee: number };
export type RentalCheckoutOptions = {
  genders: readonly { value: string; label: string }[];
  services: readonly RentalService[];
  tax: number;
};

export type RentalItem = {
  id: string;
  name: string;
  category: Exclude<Category, "Semua">;
  image: string;
  location: string;
  price: number;
  description: string;
  included: readonly string[];
  gallery?: readonly ProductPhoto[];
  reviews?: readonly RentalReview[];
  keywords?: string;
};
