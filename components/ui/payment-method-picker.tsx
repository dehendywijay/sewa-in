"use client";

import { useId } from "react";
import { paymentMethods, type PaymentMethod } from "@/lib/payment-methods";
import { Icon } from "./icon";
import styles from "./payment-method-picker.module.css";

export function PaymentMethodPicker({ value, onChange, disabled }: {
  value: PaymentMethod | null;
  onChange: (method: PaymentMethod) => void;
  disabled?: boolean;
}) {
  const name = useId();

  return (
    <fieldset className={styles.methods} disabled={disabled}>
      <legend className={styles.legend}>Pilih metode pembayaran</legend>
      {paymentMethods.map((method) => (
        <label className={styles.method} key={method.value}>
          <span className={styles.icon}><Icon name={method.value === "gopay" ? "qr" : "bank"} size={21} /></span>
          <span className={styles.copy}>
            <strong>{method.label}</strong>
            <small id={`${name}-${method.value}`}>{method.description}</small>
          </span>
          <input name={name} type="radio" value={method.value} checked={value === method.value}
            onChange={() => onChange(method.value)} aria-label={method.label} aria-describedby={`${name}-${method.value}`} />
        </label>
      ))}
    </fieldset>
  );
}
