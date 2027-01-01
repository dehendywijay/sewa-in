import type { ReactNode } from "react";

const icons = {
  bag: <><path d="M5 8h14l1 13H4L5 8Z"/><path d="M9 10V6a3 3 0 0 1 6 0v4"/></>,
  basket: <><path d="M3 10h18l-2 10H5L3 10Zm4 0 4-6m6 6-4-6M9 14v2m6-2v2"/></>,
  search: <><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4 4"/></>,
  menu: <path d="M4 6h16M4 12h16M4 18h16"/>,
  left: <path d="m15 18-6-6 6-6"/>,
  right: <path d="m9 18 6-6-6-6"/>,
  arrow: <path d="M4 12h15m-6-6 6 6-6 6"/>,
  arrowLeft: <path d="M20 12H5m6-6-6 6 6 6"/>,
  pin: <><path d="M20 10c0 5-8 10-8 10s-8-5-8-10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></>,
  close: <path d="m6 6 12 12M18 6 6 18"/>,
  mail: <><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/></>,
  lock: <><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v3"/></>,
  user: <><circle cx="12" cy="8" r="4"/><path d="M4 21v-2a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5v2"/></>,
  userPlus: <><circle cx="9" cy="8" r="4"/><path d="M2 21v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v2m3-15v6m-3-3h6"/></>,
  eye: <><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z"/><circle cx="12" cy="12" r="2.5"/></>,
  eyeOff: <><path d="m3 3 18 18M10 6.3a11 11 0 0 1 2-.3c6.5 0 10 6 10 6a14 14 0 0 1-3.1 3.5M6 7.8A15 15 0 0 0 2 12s3.5 6 10 6c1.1 0 2.1-.2 3-.5m-4.8-7.3a2.5 2.5 0 0 0 3.6 3.6"/></>,
  info: <><circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/></>,
  share: <><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.7 10.5 6.6-4m-6.6 7 6.6 4"/></>,
  chat: <path d="M20 4H4a1 1 0 0 0-1 1v15l5-4h12a1 1 0 0 0 1-1V5a1 1 0 0 0-1-1Z"/>,
  calendar: <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18"/></>,
  card: <><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18M7 15h3"/></>,
  bank: <><path d="m3 9 9-5 9 5H3Zm1 11h16M7 12v5m5-5v5m5-5v5"/></>,
  qr: <><rect x="3" y="3" width="6" height="6" rx="1"/><rect x="15" y="3" width="6" height="6" rx="1"/><rect x="3" y="15" width="6" height="6" rx="1"/><path d="M15 15h3v3h3m-6 0v3h3m3-6v1m0 5h-1"/></>,
  phone: <path d="M7.5 3H4a1 1 0 0 0-1 1c0 9.4 7.6 17 17 17a1 1 0 0 0 1-1v-3.5l-5-2-1.5 2a13 13 0 0 1-7-7l2-1.5L7.5 3Z"/>,
  instagram: <><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17.5 6.5h.01"/></>,
  facebook: <path d="M14 21v-8h3l.5-4H14V7c0-1 .5-2 2-2h2V2h-3a5 5 0 0 0-5 5v2H7v4h3v8"/>,
  tiktok: <path d="M14 3v13a4 4 0 1 1-4-4m4-9a5 5 0 0 0 5 5m-5-5h2m3 5v2a7 7 0 0 1-3-.7"/>,
} satisfies Record<string, ReactNode>;

export type IconName = keyof typeof icons;

export function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" width={size} height={size}
      fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      {icons[name]}
    </svg>
  );
}
