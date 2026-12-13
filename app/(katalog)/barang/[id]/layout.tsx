import type { ReactNode } from "react";
import { rentals } from "@/lib/catalog/data";

export function generateStaticParams() {
  return rentals.map(({ id }) => ({ id }));
}

export default function RentalItemLayout({ children }: { children: ReactNode }) {
  return children;
}
