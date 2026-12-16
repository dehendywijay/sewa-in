"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { Icon } from "@/components/ui/icon";
import { Modal } from "@/components/ui/modal";
import { requestApi } from "@/lib/api-client";
import type { ManagedRentalStore } from "@/lib/contracts";
import styles from "../admin.module.css";
import { ManagementRequestState, useManagementResource } from "@/app/_components/management-resource";
import { StoreEditor } from "./store-editor";

function loadStores(signal: AbortSignal) {
  return requestApi<{ stores: ManagedRentalStore[] }>("/api/toko?scope=all", "GET", undefined, signal);
}

export function AdminStoreList() {
  const { data, error, retry, setData } = useManagementResource(loadStores);
  const [search, setSearch] = useState("");
  const [adding, setAdding] = useState(false);
  const [notice, setNotice] = useState("");
  const query = search.trim().toLocaleLowerCase("id-ID");
  const matches = data?.stores.filter((store) => (
    [store.name, store.location, store.owner.name, store.owner.email].join(" ").toLocaleLowerCase("id-ID").includes(query)
  )) ?? [];

  function saveStore(store: ManagedRentalStore) {
    setData((previous) => ({ stores: [...(previous?.stores ?? []), store].sort((a, b) => a.name.localeCompare(b.name, "id-ID")) }));
    setSearch("");
    setAdding(false);
    setNotice(`Toko ${store.name} dibuat.`);
  }

  return (
    <>
      <div className={styles.pageHeading}>
        <h1>Toko rental</h1>
        <Button disabled={!data} onClick={() => { setNotice(""); setAdding(true); }}>Tambah toko</Button>
      </div>
      {notice && <p className={styles.success} role="status">{notice}</p>}
      {data ? (
        <section className={styles.panel} aria-label="Daftar toko">
          <div className={styles.toolbar}>
            <FormField label="Cari toko atau pemilik" name="q" icon="search" type="search" maxLength={100}
              value={search} onChange={(event) => setSearch(event.target.value)} />
            <p className={styles.muted} role="status">{matches.length} toko</p>
          </div>
          {matches.length ? (
            <div className={styles.tableScroll}>
              <table className={styles.table} aria-label="Toko rental">
                <thead><tr><th scope="col">Toko</th><th scope="col">Pemilik</th><th scope="col">Barang aktif</th><th scope="col">Aksi</th></tr></thead>
                <tbody>
                  {matches.map((store) => (
                    <tr key={store.id}>
                      <th scope="row">
                        <Link className={styles.rowTitle} href={`/admin/toko/${store.id}`}>{store.name}</Link>
                        {store.location && <span className={styles.muted}>{store.location}</span>}
                      </th>
                      <td>{store.owner.name}<span className={styles.muted}>{store.owner.email}</span></td>
                      <td><span className={styles.count}>{store.activeItemCount}</span></td>
                      <td><Link className={styles.rowLink} href={`/admin/toko/${store.id}`}
                        aria-label={`Kelola toko ${store.name}`}>Kelola <Icon name="arrow" size={16} /></Link></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <p className={styles.empty}>{query ? "Toko tidak ditemukan." : "Belum ada toko rental."}</p>}
        </section>
      ) : <ManagementRequestState loading="Memuat daftar toko…" error={error} onRetry={retry} />}
      {adding && <Modal title="Tambah toko" onClose={() => setAdding(false)}>
        <StoreEditor onCancel={() => setAdding(false)} onSave={saveStore} />
      </Modal>}
    </>
  );
}
