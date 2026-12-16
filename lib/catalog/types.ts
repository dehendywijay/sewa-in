export const categoryLabels = { ELEKTRONIK: "Elektronik", HANDPHONE_GADGET: "Handphone & Gadget", OTOMOTIF: "Otomotif", FASHION: "Fashion", LIFESTYLE: "Lifestyle" } as const;
export const categories = ["Semua", ...Object.values(categoryLabels)] as const;
export type Category = (typeof categories)[number];

export type ProductPhoto = { src: string; alt: string };
export type RentalPolicy = { title: string; text: string };
export type RentalReview = { id: string; author: string; rating: number; comment: string };
export type CatalogBanner = { title: string; description: string; image: string; storeId?: string };
export type HelpTopic = { title: string; description: string };
export type RentalService = { value: string; label: string; fee: number };
export type RentalCheckoutOptions = {
  genders: readonly { value: string; label: string }[];
  services: readonly RentalService[];
  tax: number;
};

export type RentalStoreSummary = { id: string; name: string };
export type RentalStoreListing = RentalStoreSummary & {
  image: string;
  location: string | null;
  itemCount: number;
};

export type RentalItem = {
  id: string;
  name: string;
  category: Exclude<Category, "Semua">;
  image: string;
  location: string;
  price: number;
  unitCount: number;
  description: string;
  included: readonly string[];
  store: RentalStoreSummary;
  gallery?: readonly ProductPhoto[];
  reviews?: readonly RentalReview[];
  keywords?: string;
};

export type RentalCardItem = Pick<RentalItem, "id" | "name" | "image" | "location" | "price">;
