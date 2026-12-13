import { Brand } from "./brand";
import { Icon, type IconName } from "./icon";

const socials = [
  { icon: "tiktok", label: "TikTok" },
  { icon: "facebook", label: "Facebook" },
  { icon: "instagram", label: "Instagram" },
] as const satisfies readonly { icon: IconName; label: string }[];

export function SiteFooter<T extends string>({
  productLinks,
  helpLinks,
  onProductSelect,
  onHelpSelect,
}: {
  productLinks: readonly T[];
  helpLinks: readonly string[];
  onProductSelect: (label: T) => void;
  onHelpSelect: (label: string) => void;
}) {
  return (
    <footer className="site-footer">
      <div className="site-shell">
        <div className="site-footer__main">
          <div className="site-footer__brand">
            <Brand />
            <p>Temukan barang sewaan untuk berbagai kebutuhanmu.</p>
            <button type="button" onClick={() => onHelpSelect("Hubungi Kami")}><Icon name="mail" size={17} /> Hubungi Kami</button>
          </div>
          <nav aria-label="Tentang Sewa-in">
            <h2>Tentang Sewa-in</h2>
            <ul>{helpLinks.map((label) => <li key={label}><button type="button" onClick={() => onHelpSelect(label)}>{label}</button></li>)}</ul>
          </nav>
          <nav aria-label="Produk">
            <h2>Produk</h2>
            <ul>{productLinks.map((label) => <li key={label}><button type="button" onClick={() => onProductSelect(label)}>{label}</button></li>)}</ul>
          </nav>
        </div>
        <div className="site-footer__bottom">
          <div className="site-footer__socials">
            <p>Ikuti perkembangan kami</p>
            <div>{socials.map(({ icon, label }) => <button key={label} type="button" onClick={() => onHelpSelect(label)}><Icon name={icon} size={15} />{label}</button>)}</div>
          </div>
          <small>© 2026 Sewa-in</small>
        </div>
      </div>
    </footer>
  );
}
