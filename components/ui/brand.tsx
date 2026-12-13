import Link from "next/link";
import { Icon } from "./icon";

export function Brand({ href = "/" }: { href?: string }) {
  return (
    <Link className="brand" href={href} aria-label="Sewa-in, beranda">
      <span className="brand__mark"><Icon name="bag" size={22} /></span>
      <span aria-hidden="true">sewa<span className="brand__accent">-in</span></span>
    </Link>
  );
}
