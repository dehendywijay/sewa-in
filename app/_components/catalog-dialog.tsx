import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { rupiah } from "@/lib/catalog/format";
import type { RentalItem } from "@/lib/catalog/types";
import styles from "./catalog-dialog.module.css";

export type DialogContent = { type: "basket" } | { type: "help"; title: string; description: string };

export function CatalogDialog({ content, basket, onClose, onRemove }: {
  content: DialogContent;
  basket: RentalItem[];
  onClose: () => void;
  onRemove: (id: string) => void;
}) {
  switch (content.type) {
    case "basket":
      return (
        <Modal title="Keranjang" onClose={onClose}>
          {basket.length > 0 ? (
            <ul className={styles.basketList}>
              {basket.map((item) => (
                <li key={item.id}>
                  <div><strong>{item.name}</strong><span>{rupiah.format(item.price)} / hari</span></div>
                  <Button variant="outline" aria-label={`Hapus ${item.name}`} onClick={() => onRemove(item.id)}>Hapus</Button>
                </li>
              ))}
            </ul>
          ) : <p className={styles.dialogText}>Keranjangmu masih kosong. Pilih barang dari katalog untuk mulai.</p>}
          <p className={styles.previewNote}>Pratinjau keranjang</p>
        </Modal>
      );
    case "help":
      return <Modal title={content.title} onClose={onClose}><p className={styles.dialogText}>{content.description}</p></Modal>;
  }
}
