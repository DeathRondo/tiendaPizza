import { PackageSearch } from "lucide-react";
import Link from "next/link";

import { CartButton } from "@/components/store/cart-button";

export function SiteHeader({ storeName }: { storeName: string }) {
  return (
    <header className="sticky top-0 z-30 border-b border-stone-200/70 bg-cream/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4">
        <Link href="/" className="group flex min-w-0 items-center gap-2.5">
          <span
            className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-600 text-xl shadow-sm transition-transform group-hover:-rotate-12"
            aria-hidden
          >
            🍕
          </span>
          <span className="truncate font-display text-xl font-bold tracking-tight">{storeName}</span>
        </Link>

        <nav className="flex items-center gap-1 sm:gap-2" aria-label="Principal">
          <Link
            href="/#menu"
            className="hidden rounded-full px-4 py-2 text-sm font-semibold text-stone-700 transition-colors hover:bg-stone-900/5 sm:block"
          >
            Menú
          </Link>
          <Link
            href="/seguimiento"
            className="flex items-center gap-2 rounded-full px-3 py-2 text-sm font-semibold text-stone-700 transition-colors hover:bg-stone-900/5 sm:px-4"
            aria-label="Seguir mi pedido"
          >
            <PackageSearch className="size-5 sm:hidden" aria-hidden />
            <span className="hidden sm:inline">Seguir pedido</span>
          </Link>
          <CartButton />
        </nav>
      </div>
    </header>
  );
}
