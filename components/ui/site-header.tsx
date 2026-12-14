import { Brand } from "./brand";
import { ButtonLink } from "./button";
import { Icon } from "./icon";
import { SearchField } from "./search-field";
import { maximumSearchLength } from "@/lib/catalog/search";

export function SiteHeader({
  onSearch,
  onBasket,
  basketCount,
  searchValue,
  onSearchChange,
  signedIn,
  checkingSession,
}: {
  onSearch: (value: string) => void;
  onBasket: () => void;
  basketCount: number;
  searchValue: string;
  onSearchChange: (value: string) => void;
  signedIn: boolean;
  checkingSession: boolean;
}) {
  return (
    <header className="site-header" id="beranda">
      <div className="site-shell site-header__inner">
        <Brand />
        <div className="site-header__search">
          <SearchField placeholder="Cari toko atau barang" value={searchValue} maxLength={maximumSearchLength} onChange={onSearchChange} onSearch={onSearch} />
        </div>
        <div className="site-header__actions">
          <button className="basket-button" type="button" aria-label={`Keranjang, ${basketCount} barang`} onClick={onBasket}>
            <Icon name="basket" size={23} />
            {basketCount > 0 && <span className="basket-button__count" aria-hidden="true">{basketCount}</span>}
          </button>
          <div className="site-header__account" aria-busy={checkingSession}>
            {checkingSession ? <span className="sr-only">Memeriksa sesi…</span> : signedIn ? <ButtonLink variant="light" href="/akun">Akun</ButtonLink> : (
              <><ButtonLink variant="light" href="/login">Masuk</ButtonLink><ButtonLink variant="secondary" href="/register">Daftar</ButtonLink></>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
