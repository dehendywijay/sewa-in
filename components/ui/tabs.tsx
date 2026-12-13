import type { KeyboardEvent } from "react";
import styles from "./tabs.module.css";

export function Tabs<T extends string>({ id, label, tabs, selected, onChange }: {
  id: string;
  label: string;
  tabs: readonly { value: T; label: string }[];
  selected: T;
  onChange: (value: T) => void;
}) {
  function move(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let next: number;
    switch (event.key) {
      case "ArrowLeft": next = (index + tabs.length - 1) % tabs.length; break;
      case "ArrowRight": next = (index + 1) % tabs.length; break;
      case "Home": next = 0; break;
      case "End": next = tabs.length - 1; break;
      default: return;
    }

    event.preventDefault();
    const value = tabs[next].value;
    onChange(value);
    document.getElementById(`${id}-tab-${value}`)?.focus();
  }

  return (
    <div className={styles.tabs} role="tablist" aria-label={label}>
      {tabs.map(({ value, label: tabLabel }, index) => (
        <button key={value} id={`${id}-tab-${value}`} type="button" role="tab"
          aria-selected={selected === value} aria-controls={`${id}-panel-${value}`}
          tabIndex={selected === value ? 0 : -1} onClick={() => onChange(value)} onKeyDown={(event) => move(event, index)}>
          {tabLabel}
        </button>
      ))}
    </div>
  );
}
