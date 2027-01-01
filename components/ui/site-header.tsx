"use client";

import { useId, useRef, useState } from "react";
import { maximumSearchLength } from "@/lib/catalog/search";
import { Brand } from "./brand";
import { Button, ButtonLink } from "./button";
import { Icon } from "./icon";
import { SearchField } from "./search-field";

export function SiteHeader({
  onSearch,
  onBrowse,
  onBasket,
  basketCount,
  searchValue,
  onSearchChange,
  signedIn,
  checkingSession,
}: {
  onSearch: (value: string) => void;
  onBrowse: () => void;
  onBasket: () => void;
  basketCount: number;
  searchValue: string;
  onSearchChange: (value: string) => void;
  signedIn: boolean;
  checkingSession: boolean;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuId = useId();
  const menuButton = useRef<HTMLButtonElement>(null);
  const accountLinks = checkingSession ? <span className="sr-only">Memeriksa sesi…</span> : signedIn ? (
    <ButtonLink variant="light" href="/akun" onClick={() => setMenuOpen(false)}>Akun</ButtonLink>
  ) : (
    <>
      <ButtonLink variant="light" href="/login" onClick={() => setMenuOpen(false)}>Masuk</ButtonLink>
      <ButtonLink variant="secondary" href="/register" onClick={() => setMenuOpen(false)}>Daftar</ButtonLink>
    </>
  );

  return (
    <header className="site-header" id="beranda" onKeyDown={(event) => {
      if (event.key !== "Escape" || !menuOpen || !menuButton.current?.getClientRects().length) return;
      event.preventDefault();
      setMenuOpen(false);
      menuButton.current.focus();
    }}>
      <div className="site-shell site-header__inner">
        <Brand />
        <div className="site-header__search">
          <SearchField placeholder="Cari barang sewaan" value={searchValue} maxLength={maximumSearchLength} onChange={onSearchChange}
            onSearch={(value) => { setMenuOpen(false); onSearch(value); }} />
        </div>
        <div className="site-header__actions">
          <button className="basket-button" type="button" aria-label={`Keranjang, ${basketCount} barang`}
            onClick={() => { setMenuOpen(false); onBasket(); }}>
            <Icon name="basket" size={23} />
            {basketCount > 0 && <span className="basket-button__count" aria-hidden="true">{basketCount}</span>}
          </button>
          <div className="site-header__account" aria-busy={checkingSession}>{accountLinks}</div>
          <button ref={menuButton} className="basket-button site-header__menu-toggle" type="button"
            aria-label={menuOpen ? "Tutup menu navigasi" : "Buka menu navigasi"}
            aria-expanded={menuOpen} aria-controls={menuId}
            onClick={() => setMenuOpen((open) => !open)}>
            <Icon name={menuOpen ? "close" : "menu"} size={23} />
          </button>
        </div>
        <nav id={menuId} className="site-header__menu" aria-label="Navigasi ponsel" hidden={!menuOpen}>
          <div className="site-header__menu-links">
            <ButtonLink variant="light" href="/" onClick={() => setMenuOpen(false)}>Beranda</ButtonLink>
            <Button variant="light" onClick={() => { setMenuOpen(false); onBrowse(); }}>Katalog toko</Button>
          </div>
          <div className="site-header__menu-links" aria-busy={checkingSession}>{accountLinks}</div>
        </nav>
      </div>
    </header>
  );
}
