"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useState } from "react";
import { Button, ButtonLink } from "@/components/ui/button";
import { FilterPills } from "@/components/ui/filter-pills";
import { Icon } from "@/components/ui/icon";
import { Modal } from "@/components/ui/modal";
import { apiMessage, requestApi } from "@/lib/api-client";
import { rupiah } from "@/lib/catalog/format";
import type { RentalItem } from "@/lib/catalog/types";
import type { ManagedRentalItem, ManagedRentalStore } from "@/lib/contracts";
import styles from "../admin.module.css";
import { ManagementRequestState, useManagementResource } from "@/app/_components/management-resource";
import { ManagedOrders } from "@/app/_components/managed-orders";
import { ProductEditor } from "./product-editor";
import { StoreEditor } from "./store-editor";

const itemFilters = ["Semua", "Aktif", "Diarsipkan"] as const;
type ItemFilter = (typeof itemFilters)[number];
type InventoryItem = Omit<ManagedRentalItem, "ownerId">;

export function AdminStoreWorkspace({ storeId }: { storeId: string }) {
  const load = useCallback(async (signal: AbortSignal): Promise<{ store: ManagedRentalStore; items: InventoryItem[] }> => {
    const query = new URLSearchParams({ scope: "all", storeId });
    const [{ store }, { items }] = await Promise.all([
      requestApi<{ store: ManagedRentalStore }>(`/api/toko/${storeId}`, "GET", undefined, signal),
      requestApi<{ items: ManagedRentalItem[] }>(`/api/barang?${query}`, "GET", undefined, signal),
    ]);
    return { store, items };
  }, [storeId]);
  const { data, error, retry, setData } = useManagementResource(load);
  const [filter, setFilter] = useState<ItemFilter>("Semua");
  const [editingStore, setEditingStore] = useState(false);
  const [editor, setEditor] = useState<{ item?: InventoryItem } | null>(null);
  const [archiving, setArchiving] = useState<InventoryItem | null>(null);
  const [archivePending, setArchivePending] = useState(false);
  const [archiveError, setArchiveError] = useState("");
  const [notice, setNotice] = useState("");

  function saveProfile(store: ManagedRentalStore) {
    setData((previous) => previous && { ...previous, store });
    setEditingStore(false);
    setNotice("Profil toko diperbarui.");
  }

  function saveItem(item: RentalItem, editing?: InventoryItem) {
    setData((previous) => {
      if (!previous) return previous;
      const saved = { ...item, deletedAt: null };
      const items = editing
        ? previous.items.map((entry) => entry.id === item.id ? saved : entry)
        : [saved, ...previous.items];
      return { ...previous, items };
    });
    if (!editing) setFilter("Semua");
    setEditor(null);
    setNotice(editing ? `Barang ${item.name} diperbarui.` : `Barang ${item.name} ditambahkan.`);
  }

  async function archiveItem() {
    if (!archiving || archivePending) return;
    const item = archiving;
    setArchivePending(true);
    setArchiveError("");
    try {
      await requestApi<void>(`/api/barang/${item.id}`, "DELETE");
      const deletedAt = new Date().toISOString();
      setData((previous) => previous && {
        ...previous,
        items: previous.items.map((entry) => entry.id === item.id ? { ...entry, deletedAt } : entry),
      });
      setArchiving(null);
      setNotice(`Barang ${item.name} diarsipkan.`);
    } catch (failure) {
      setArchiveError(apiMessage(failure));
    } finally {
      setArchivePending(false);
    }
  }

  const backLink = <Link className={styles.back} href="/admin"><Icon name="arrowLeft" size={17} /> Semua toko</Link>;
  if (!data) return <>{backLink}<ManagementRequestState loading="Memuat toko dan daftar barang…" error={error} onRetry={retry} /></>;

  const { store, items } = data;
  const entries = items.filter((item) => filter === "Semua" || (filter === "Aktif" ? !item.deletedAt : Boolean(item.deletedAt)));

  return (
    <>
      {backLink}
      <div className={styles.pageHeading}>
        <h1>{store.name}</h1>
        <div className={styles.headerNav}>
          <ButtonLink href="#pesanan-toko">Pesanan toko</ButtonLink>
          <ButtonLink href={`/toko/${store.id}`} variant="outline">Lihat halaman toko <Icon name="arrow" size={17} /></ButtonLink>
        </div>
      </div>
      {notice && <p className={styles.success} role="status">{notice}</p>}
      <section className={styles.panel} aria-labelledby="store-profile">
        <div className={styles.panelHeading}>
          <h2 id="store-profile">Profil toko</h2>
          <Button variant="outline" onClick={() => { setNotice(""); setEditingStore(true); }}>Edit profil</Button>
        </div>
        <dl className={styles.profile}>
          <div><dt>Pemilik</dt><dd>{store.owner.name}<span className={styles.muted}>{store.owner.email}</span></dd></div>
          <div><dt>Lokasi</dt><dd>{store.location || "Belum diisi"}</dd></div>
          <div><dt>Jam operasional</dt><dd>{store.openingHours || "Belum diisi"}</dd></div>
        </dl>
        {store.description && <p className={styles.description}>{store.description}</p>}
      </section>
      <section className={styles.panel} aria-labelledby="store-items">
        <div className={styles.panelHeading}>
          <h2 id="store-items">Barang sewaan</h2>
          <Button onClick={() => { setNotice(""); setEditor({}); }}>Tambah barang</Button>
        </div>
        <div className={styles.toolbar}>
          <FilterPills label="Status barang" options={itemFilters} selected={filter} onChange={setFilter} />
          <p className={styles.muted} role="status">{entries.length} barang</p>
        </div>
        {entries.length ? (
          <div className={styles.tableScroll}>
            <table className={styles.table} aria-label="Barang sewaan toko">
              <thead><tr><th scope="col">Barang</th><th scope="col">Tarif per hari</th><th scope="col">Stok</th><th scope="col">Status</th><th scope="col">Aksi</th></tr></thead>
              <tbody>
                {entries.map((item) => (
                  <tr key={item.id}>
                    <th scope="row">
                      <div className={styles.itemCell}>
                        <Image className={styles.thumbnail} src={item.image} alt="" width={54} height={42} />
                        <div>{item.deletedAt ? <strong>{item.name}</strong> : (
                          <Link className={styles.rowTitle} href={`/barang/${item.id}`}>{item.name}</Link>
                        )}<span className={styles.muted}>{item.category}</span></div>
                      </div>
                    </th>
                    <td>{rupiah.format(item.price)}</td>
                    <td>{item.unitCount} unit</td>
                    <td><span className={styles.status} data-archived={Boolean(item.deletedAt)}>{item.deletedAt ? "Diarsipkan" : "Aktif"}</span></td>
                    <td>{item.deletedAt ? <span className={styles.muted}>—</span> : (
                      <div className={styles.rowActions}>
                        <Button variant="outline" aria-label={`Edit ${item.name}`} onClick={() => { setNotice(""); setEditor({ item }); }}>Edit</Button>
                        <Button variant="outline" aria-label={`Arsipkan ${item.name}`} onClick={() => {
                          setNotice("");
                          setArchiveError("");
                          setArchiving(item);
                        }}>Arsipkan</Button>
                      </div>
                    )}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <p className={styles.empty}>{filter === "Semua" ? "Toko ini belum punya barang sewaan." : `Belum ada barang berstatus ${filter.toLowerCase()}.`}</p>}
      </section>
      <ManagedOrders scope="all" storeId={store.id} />
      {editingStore && <Modal title="Edit profil toko" onClose={() => setEditingStore(false)}>
        <StoreEditor store={store} onSave={saveProfile} onCancel={() => setEditingStore(false)} />
      </Modal>}
      {editor && <Modal title={editor.item ? "Edit barang" : "Tambah barang"} onClose={() => setEditor(null)}>
        <ProductEditor store={store} item={editor.item} onSave={(item) => saveItem(item, editor.item)} onCancel={() => setEditor(null)} />
      </Modal>}
      {archiving && <Modal title="Arsipkan barang?" onClose={() => setArchiving(null)}>
        <p className={styles.confirmText}>Arsipkan <strong>{archiving.name}</strong> dari katalog toko. Riwayat pesanan dan chat tetap tersimpan.</p>
        {archiveError && <p className={styles.error} role="alert">{archiveError}</p>}
        <div className={styles.formActions}>
          <Button variant="outline" disabled={archivePending} onClick={() => setArchiving(null)}>Batal</Button>
          <Button onClick={archiveItem} disabled={archivePending}>{archivePending ? "Mengarsipkan…" : "Arsipkan barang"}</Button>
        </div>
      </Modal>}
    </>
  );
}
