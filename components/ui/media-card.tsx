import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { Icon } from "./icon";

type MediaCardProps = {
  title: string;
  image: string;
  sizes: string;
  variant?: "item" | "category";
  children?: ReactNode;
} & ({ href: string; onSelect?: never } | { href?: never; onSelect: () => void });

export function MediaCard({ title, image, sizes, variant = "item", href, onSelect, children }: MediaCardProps) {
  const content = (
    <>
      <span className="media-card__picture"><Image src={image} alt="" sizes={sizes} fill /></span>
      <span className="media-card__body">
        <span className="media-card__title">{title}</span>
        {variant === "category" && <span className="media-card__arrow"><Icon name="arrow" size={17} /></span>}
        {children}
      </span>
    </>
  );

  return (
    <article className={`media-card media-card--${variant}`}>
      {href ? <Link className="media-card__action" href={href}>{content}</Link> : (
        <button className="media-card__action" type="button" onClick={onSelect}>{content}</button>
      )}
    </article>
  );
}
