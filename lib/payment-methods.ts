export const paymentMethods = [
  { value: "gopay", label: "GoPay / QRIS", description: "Bayar di aplikasi atau pindai kode QRIS." },
  { value: "bca_va", label: "BCA Virtual Account", description: "Transfer lewat myBCA, BCA mobile, atau ATM." },
  { value: "bni_va", label: "BNI Virtual Account", description: "Transfer lewat aplikasi atau ATM BNI." },
  { value: "bri_va", label: "BRI Virtual Account", description: "Transfer BRIVA lewat BRImo atau ATM." },
] as const;

export type PaymentMethod = (typeof paymentMethods)[number]["value"];
