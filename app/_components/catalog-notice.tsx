export function CatalogNotice({ children }: { children: string }) {
  return <main id="konten" className="site-shell" tabIndex={-1}><p className="my-12" role="status">{children}</p></main>;
}
