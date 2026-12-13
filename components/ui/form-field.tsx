"use client";

import { useId, useState, type ComponentPropsWithoutRef, type ReactNode } from "react";
import { Icon, type IconName } from "./icon";
import styles from "./form-field.module.css";

type FieldAppearance = {
  label: string;
  icon: IconName;
  hint?: string;
  error?: string;
};

type FieldAccessibility = {
  id: string;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
};

type FieldProps<T extends "input" | "select" | "textarea"> = Omit<ComponentPropsWithoutRef<T>, "id" | "className" | "children"> & FieldAppearance & { name: string };

function FieldFrame({ label, icon, hint, error, multiline, children }: FieldAppearance & {
  multiline?: boolean;
  children: (attributes: FieldAccessibility) => ReactNode;
}) {
  const id = useId();
  const message = error || hint;

  return (
    <div className={styles.field}>
      <label htmlFor={id}>{label}</label>
      <div className={styles.control} data-invalid={!!error} data-multiline={multiline || undefined}>
        <Icon name={icon} size={19} />
        {children({ id, "aria-invalid": error ? true : undefined, "aria-describedby": message ? `${id}-message` : undefined })}
      </div>
      {message && <p id={`${id}-message`} className={error ? styles.error : styles.hint}>{message}</p>}
    </div>
  );
}

export function FormField({ label, icon, hint, error, type = "text", ...inputProps }: FieldProps<"input">) {
  const [visible, setVisible] = useState(false);
  const password = type === "password";

  return (
    <FieldFrame label={label} icon={icon} hint={hint} error={error}>
      {(attributes) => (
        <>
          <input {...inputProps} {...attributes} type={password && visible ? "text" : type} />
          {password && (
            <button type="button" className={styles.toggle} aria-controls={attributes.id}
              aria-label={`${visible ? "Sembunyikan" : "Tampilkan"} ${label.toLowerCase()}`}
              onClick={() => setVisible((current) => !current)}>
              <Icon name={visible ? "eyeOff" : "eye"} size={19} />
            </button>
          )}
        </>
      )}
    </FieldFrame>
  );
}

export function FormSelect({ label, icon, hint, error, prompt, options, ...selectProps }: FieldProps<"select"> & {
  prompt: string;
  options: readonly { value: string; label: string }[];
}) {
  return (
    <FieldFrame label={label} icon={icon} hint={hint} error={error}>
      {(attributes) => (
        <select {...selectProps} {...attributes}>
          <option value="" disabled>{prompt}</option>
          {options.map(({ value, label: optionLabel }) => <option key={value} value={value}>{optionLabel}</option>)}
        </select>
      )}
    </FieldFrame>
  );
}

export function FormTextarea({ label, icon, hint, error, ...textareaProps }: FieldProps<"textarea">) {
  return (
    <FieldFrame label={label} icon={icon} hint={hint} error={error} multiline>
      {(attributes) => <textarea {...textareaProps} {...attributes} />}
    </FieldFrame>
  );
}
