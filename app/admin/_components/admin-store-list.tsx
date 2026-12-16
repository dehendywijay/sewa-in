"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { FormField, FormSelect } from "@/components/ui/form-field";
import { Icon } from "@/components/ui/icon";
import { Modal } from "@/components/ui/modal";
import { requestApi } from "@/lib/api-client";
import type { ManagedRentalStore } from "@/lib/contracts";
import styles from "../admin.module.css";
import dashboard from "../admin-dashboard.module.css";
import { ManagementRequestState, useManagementResource } from "@/app/_components/management-resource";
import { AdminMetrics } from "./admin-metrics";
import { StoreEditor } from "./store-editor";

function loadStores(signal: AbortSignal) {
  return requestApi<{ stores: ManagedRentalStore[] }>("/api/toko?scope=all", "GET", undefined, signal);
}

export function AdminStoreList() {
  const { data, error, retry, setData } = useManagementResource(loadStores);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [adding, setAdding] = useState(false);
  const [notice, setNotice] = useState("");
  const query = search.trim().toLocaleLowerCase("id-ID");
  const stores = data?.stores ?? [];
  const populated = stores.filter(({ activeItemCount }) => activeItemCount > 0);
  const matches = stores.filter((store) => {
    const textMatches = [store.name, store.location, store.owner.name, store.owner.email].join(" ").toLocaleLowerCase("id-ID").includes(query);
    return textMatches && (filter === "all" || (filter === "populated" ? store.activeItemCount > 0 : store.activeItemCount === 0));
  });

  function saveStore(store: ManagedRentalStore) {
    setData((previous) => ({ stores: [...(previous?.stores ?? []), store].sort((a, b) => a.name.localeCompare(b.name, "id-ID")) }));
    setSearch("");
    setFilter("all");
    setAdding(false);
    setNotice(`Toko ${store.name} dibuat.`);
  }

  return (
    <>
      <div className={dashboard.heading}>
        <h1>Toko rental</h1>
        <Button variant="secondary" disabled={!data} onClick={() => { setNotice(""); setAdding(true); }}><Icon name="userPlus" size={18} /> Tambah toko</Button>
      </div>
      {data && <AdminMetrics label="Ringkasan toko" metrics={[
        { label: "Total toko", value: stores.length, icon: "bag" },
        { label: "Toko dengan listing aktif", value: populated.length, icon: "pin", tone: "green" },
        { label: "Listing aktif", value: stores.reduce((total, { activeItemCount }) => total + activeItemCount, 0), icon: "basket", tone: "amber" },
      ]} />}
      {notice && <p className={styles.success} role="status">{notice}</p>}
      {data ? (
        <section className={`${styles.panel} ${dashboard.surface}`} aria-label="Daftar toko">
          <div className={styles.panelHeading}><h2>Daftar toko</h2></div>
          <div className={dashboard.toolbar}>
            <FormField label="Cari toko atau pemilik" name="q" icon="search" type="search" maxLength={100}
              placeholder="Nama toko, lokasi, atau pemilik" value={search} onChange={(event) => setSearch(event.target.value)} />
            <FormSelect label="Kondisi katalog" name="storeFilter" icon="basket" prompt="Pilih kondisi katalog" value={filter}
              options={[{ value: "all", label: "Semua toko" }, { value: "populated", label: "Ada listing aktif" }, { value: "empty", label: "Belum ada listing aktif" }]}
              onChange={(event) => setFilter(event.currentTarget.value)} />
            {(query || filter !== "all") && <Button variant="outline" onClick={() => { setSearch(""); setFilter("all"); }}>Reset filter</Button>}
          </div>
          <p className={dashboard.results} role="status">{matches.length} dari {stores.length} toko</p>
          {matches.length ? (
            <div className={`${styles.tableScroll} ${dashboard.tableWrap}`}>
              <table className={`${styles.table} ${dashboard.table}`} aria-label="Toko rental">
                <thead><tr><th scope="col">Toko</th><th scope="col">Pemilik</th><th scope="col">Barang aktif</th><th scope="col">Aksi</th></tr></thead>
                <tbody>
                  {matches.map((store) => (
                    <tr key={store.id}>
                      <th scope="row">
                        <div className={dashboard.itemTitle}>
                          <span className={dashboard.itemIcon}><Icon name="bag" size={17} /></span>
                          <div><Link className={styles.rowTitle} href={`/admin/toko/${store.id}`}>{store.name}</Link>
                            <span className={styles.muted}>{store.location || "Lokasi belum diisi"}</span></div>
                        </div>
                      </th>
                      <td data-label="Pemilik"><div>{store.owner.name}<span className={styles.muted}>{store.owner.email}</span></div></td>
                      <td data-label="Listing aktif"><div><span className={styles.count}>{store.activeItemCount}</span></div></td>
                      <td><div className={dashboard.rowActions}>
                        <Link className={styles.rowLink} href={`/admin/toko/${store.id}`}
                          aria-label={`Kelola toko ${store.name}`}>Kelola <Icon name="arrow" size={16} /></Link>
                      </div></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <p className={styles.empty}>{stores.length ? "Tidak ada toko yang cocok dengan filter." : "Belum ada toko rental."}</p>}
        </section>
      ) : <ManagementRequestState loading="Memuat daftar toko…" error={error} onRetry={retry} />}
      {adding && <Modal title="Tambah toko" onClose={() => setAdding(false)}>
        <StoreEditor onCancel={() => setAdding(false)} onSave={saveStore} />
      </Modal>}
    </>
  );
}
