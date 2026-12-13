import type { ReactNode } from "react";

export function SectionPanel({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section className="section-panel" id={id} aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`}>{title}</h2>
      {children}
    </section>
  );
}
