"use client";

import { useId } from "react";
import { Icon } from "./icon";

export function SearchField({
  onSearch,
  onChange,
  placeholder,
  value,
}: {
  onSearch: (value: string) => void;
  onChange: (value: string) => void;
  placeholder: string;
  value: string;
}) {
  const id = useId();

  return (
    <form className="search-field" role="search" onSubmit={(event) => {
      event.preventDefault();
      onSearch(value.trim());
    }}>
      <label className="sr-only" htmlFor={id}>{placeholder}</label>
      <button type="submit" aria-label="Cari"><Icon name="search" /></button>
      <input id={id} type="search" value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} />
    </form>
  );
}
