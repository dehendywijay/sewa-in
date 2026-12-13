"use client";

import { useId, useState, type ComponentPropsWithoutRef } from "react";
import { Icon, type IconName } from "./icon";
import styles from "./form-field.module.css";

type FormFieldProps = Omit<ComponentPropsWithoutRef<"input">, "id" | "className"> & {
  name: string;
  label: string;
  icon: IconName;
  hint?: string;
  error?: string;
};

export function FormField({ label, icon, hint, error, type = "text", ...inputProps }: FormFieldProps) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  const password = type === "password";
  const message = error || hint;

  return (
    <div className={styles.field}>
      <label htmlFor={id}>{label}</label>
      <div className={styles.control} data-invalid={!!error}>
        <Icon name={icon} size={19} />
        <input {...inputProps} id={id} type={password && visible ? "text" : type}
          aria-invalid={error ? true : undefined} aria-describedby={message ? `${id}-message` : undefined} />
        {password && (
          <button type="button" className={styles.toggle} aria-controls={id}
            aria-label={`${visible ? "Sembunyikan" : "Tampilkan"} ${label.toLowerCase()}`}
            onClick={() => setVisible((current) => !current)}>
            <Icon name={visible ? "eyeOff" : "eye"} size={19} />
          </button>
        )}
      </div>
      {message && <p id={`${id}-message`} className={error ? styles.error : styles.hint}>{message}</p>}
    </div>
  );
}
