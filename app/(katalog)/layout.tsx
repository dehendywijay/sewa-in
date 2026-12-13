import type { ReactNode } from "react";
import { helpTopics } from "@/lib/catalog/data";
import { CatalogFrame } from "../_components/catalog-frame";

export default function CatalogLayout({ children }: { children: ReactNode }) {
  return <CatalogFrame helpTopics={helpTopics}>{children}</CatalogFrame>;
}
