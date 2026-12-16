"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { useCatalog } from "@/app/_components/catalog-frame";
import { ChatThread } from "@/app/_components/chat-thread";
import { Button, ButtonLink } from "@/components/ui/button";
import { CarouselControls } from "@/components/ui/carousel-controls";
import { CarouselDots } from "@/components/ui/carousel-dots";
import { Icon } from "@/components/ui/icon";
import { Modal } from "@/components/ui/modal";
import { Tabs } from "@/components/ui/tabs";
import { rupiah } from "@/lib/catalog/format";
import type { RentalItem, RentalPolicy } from "@/lib/catalog/types";
import styles from "./product-detail.module.css";

const tabs = [
  { value: "deskripsi", label: "Deskripsi" },
  { value: "kebijakan", label: "Kebijakan" },
  { value: "review", label: "Review" },
] as const;

type TabValue = (typeof tabs)[number]["value"];

function DetailPanel({ tab, active, children }: { tab: TabValue; active: TabValue; children: ReactNode }) {
  return (
    <section className={styles.panel} id={`detail-panel-${tab}`} role="tabpanel" tabIndex={0}
      aria-labelledby={`detail-tab-${tab}`} hidden={active !== tab}>
      {children}
    </section>
  );
}

export function ProductDetail({ item, policies }: { item: RentalItem; policies: readonly RentalPolicy[] }) {
  const { user, sessionPending, sessionError, retrySession } = useCatalog();
  const [active, setActive] = useState<TabValue>("deskripsi");
  const [photoIndex, setPhotoIndex] = useState(0);
  const [dialog, setDialog] = useState<"chat" | "share" | null>(null);
  const [copied, setCopied] = useState(false);
  const [shareLink, setShareLink] = useState("");

  const photos = item.gallery?.length ? item.gallery : [{ src: item.image, alt: item.name }];
  const hasGallery = photos.length > 1;
  const photo = photos[photoIndex];
  const price = rupiah.format(item.price);
  const reviews = item.reviews ?? [];

  function movePhoto(amount: number) {
    setPhotoIndex((current) => (current + amount + photos.length) % photos.length);
  }

  async function share() {
    const url = window.location.href;
    setCopied(false);
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      setShareLink(url);
      setDialog("share");
    }
  }

  return (
    <main id="konten" className={styles.detail} tabIndex={-1}>
      <nav className={styles.tabBar} aria-label="Bagian detail barang">
        <div className={`site-shell ${styles.tabInner}`}>
          <Tabs id="detail" label="Informasi barang" tabs={tabs} selected={active} onChange={setActive} />
        </div>
      </nav>

      <div className={styles.gallery} role="region" aria-label={`Galeri ${item.name}`}>
        <Image key={photo.src} className={hasGallery ? styles.panorama : styles.contained}
          src={photo.src} alt={photo.alt} fill sizes={hasGallery ? "(max-width: 1920px) 100vw, 1920px" : "(max-width: 680px) 100vw, 800px"}
          loading="eager" fetchPriority={photoIndex === 0 ? "high" : "auto"} />
        {hasGallery && <CarouselControls label="Foto" onPrevious={() => movePhoto(-1)} onNext={() => movePhoto(1)} />}
        <span className="sr-only" aria-live="polite">Foto {photoIndex + 1} dari {photos.length}</span>
      </div>

      <div className={styles.actionBar}>
        <div className={`site-shell ${styles.actions}`}>
          <div className={styles.utilities}>
            <Button className={styles.utility} variant="outline" aria-label="Bagikan barang" onClick={share}>
              <Icon name="share" size={18} /><span>Bagikan</span>
            </Button>
            <Button className={styles.utility} variant="outline" aria-label="Chat penyedia" onClick={() => setDialog("chat")}>
              <Icon name="chat" size={18} /><span>Chat</span>
            </Button>
          </div>
          {hasGallery && (
            <CarouselDots className={styles.dots} label="Pilih foto" slides={photos.map(({ alt }, index) => `Foto ${index + 1} · ${alt}`)}
              selected={photoIndex} onChange={setPhotoIndex} />
          )}
          <ButtonLink className={styles.rentButton} href={`/barang/${item.id}/pembayaran`}>Cek barang sekarang <Icon name="arrow" size={18} /></ButtonLink>
        </div>
        <div role="status" className={styles.shareStatus}>{copied && <p>Tautan barang berhasil disalin.</p>}</div>
      </div>

      <div className={`site-shell ${styles.content}`}>
        <div className={styles.title}>
          <h1>{item.name}</h1>
          <p><Icon name="pin" size={17} /> {item.location}</p>
          <div>
            <Link className={styles.storeLink} href={`/toko/${item.store.id}`}>
              <Icon name="bag" size={17} /> {item.store.name} <Icon name="arrow" size={15} />
            </Link>
          </div>
        </div>

        <DetailPanel tab="deskripsi" active={active}>
          <h2>Penyewaan {item.name}</h2>
          <p>{item.description}</p>
          <h3>Informasi penyewaan</h3>
          <dl className={styles.facts}>
            <div><dt>Kategori</dt><dd>{item.category}</dd></div>
            <div><dt>Lokasi</dt><dd>{item.location}</dd></div>
            <div><dt>Tarif sewa</dt><dd>{price} <small>/ hari</small></dd></div>
            <div><dt>Jumlah unit</dt><dd>{item.unitCount} unit</dd></div>
          </dl>
          {item.included.length > 0 && (
            <>
              <h3>Kelengkapan barang</h3>
              <ul className={styles.included}>{item.included.map((part) => <li key={part}>{part}</li>)}</ul>
            </>
          )}
        </DetailPanel>

        <DetailPanel tab="kebijakan" active={active}>
          <h2>Kebijakan penyewaan</h2>
          <dl className={styles.notes}>
            {policies.map(({ title, text }) => <div key={title}><dt>{title}</dt><dd>{text}</dd></div>)}
          </dl>
        </DetailPanel>

        <DetailPanel tab="review" active={active}>
          <h2>Review penyewa</h2>
          {reviews.length ? (
            <ul className={styles.notes}>
              {reviews.map(({ id, author, rating, comment }) => (
                <li key={id}><strong>{author}</strong><span className={styles.rating}>{rating}/5</span><p>{comment}</p></li>
              ))}
            </ul>
          ) : <p>Belum ada review untuk barang ini.</p>}
        </DetailPanel>
      </div>

      {dialog === "chat" && (
        <Modal title="Chat penyedia" onClose={() => setDialog(null)}>
          {sessionPending ? <p className={styles.modalText} role="status">Memeriksa sesi…</p> : sessionError ? (
            <><p className={styles.modalText} role="alert">{sessionError}</p><Button variant="outline" onClick={retrySession}>Coba lagi</Button></>
          ) : user ? <ChatThread itemId={item.id} /> : (
            <p className={styles.modalText}><Link className="underline" href={{ pathname: "/login", query: { next: `/barang/${item.id}` } }}>Masuk</Link> untuk mengirim pesan ke penyedia.</p>
          )}
        </Modal>
      )}
      {dialog === "share" && (
        <Modal title="Bagikan barang" onClose={() => setDialog(null)}>
          <label className={styles.shareField}>Salin tautan barang
            <input type="url" value={shareLink} readOnly onFocus={(event) => event.target.select()} />
          </label>
        </Modal>
      )}
    </main>
  );
}
