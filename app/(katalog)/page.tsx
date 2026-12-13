import { banners, popularSearches, rentals } from "@/lib/catalog/data";
import { Home } from "../_components/home";

export default function HomePage() {
  return <Home rentals={rentals} banners={banners} popularSearches={popularSearches} />;
}
