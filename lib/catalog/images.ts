export const publicStoragePath = "/storage/v1/object/public/";
const imageExtension = /\.(?:avif|gif|jpe?g|png|webp)$/i;

export function isLocalProductImage(value: string) {
  return /^\/sewa-in\/[a-z0-9][a-z0-9._-]*$/i.test(value) && imageExtension.test(value);
}

export function productStorageImage(value: string) {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || !/^[a-z0-9]+\.supabase\.co$/.test(url.hostname) || url.port || url.username
      || url.password || url.search || url.hash || !url.pathname.startsWith(publicStoragePath)
      || url.pathname.slice(publicStoragePath.length).split("/").filter(Boolean).length < 2
      || !imageExtension.test(url.pathname)) return null;
    return url;
  } catch {
    return null;
  }
}

export function catalogStorageOrigin(databaseUrl: string | undefined) {
  if (!databaseUrl) return null;
  try {
    const { hostname, username } = new URL(databaseUrl);
    const directRef = /^db\.([a-z0-9]+)\.supabase\.co$/.exec(hostname)?.[1];
    const poolerRef = hostname.endsWith(".pooler.supabase.com") ? /\.([a-z0-9]+)$/.exec(username)?.[1] : undefined;
    const projectRef = directRef ?? poolerRef;
    return projectRef ? `https://${projectRef}.supabase.co` : null;
  } catch {
    return null;
  }
}
