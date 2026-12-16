import { PartnerAccessDenied, partnerPageStore } from "./_components/partner-access";
import { PartnerInventory } from "./_components/partner-inventory";

export default async function PartnerPage() {
  const store = await partnerPageStore("/mitra");
  return store ? <PartnerInventory key={store.id} store={store} /> : <PartnerAccessDenied />;
}
