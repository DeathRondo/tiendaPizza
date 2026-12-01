import Link from "next/link";

import { ProductArt } from "@/components/product-art";
import { QuickAddButton } from "@/components/store/quick-add-button";
import { Badge } from "@/components/ui/badge";
import type { MenuProduct } from "@/lib/data/store";
import { formatMoney, type MoneyFormat } from "@/lib/money";
import { cn } from "@/lib/utils";

/**
 * Tarjeta de producto del menú. En móviles es horizontal (imagen a la derecha);
 * desde `sm` es vertical. Toda la tarjeta enlaza al detalle del producto.
 */
export function ProductCard({ product, money }: { product: MenuProduct; money: MoneyFormat }) {
  const canQuickAdd = product.isAvailable && !product.hasSizes && !product.isCustomizable;
  const href = `/producto/${product.slug}`;

  return (
    <article
      className={cn(
        "group relative flex flex-row-reverse gap-4 rounded-3xl border border-stone-200/80 bg-white p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:border-stone-300 hover:shadow-md sm:flex-col sm:gap-0 sm:p-0",
        !product.isAvailable && "opacity-70",
      )}
    >
      <div className="relative shrink-0 sm:rounded-t-3xl sm:bg-gradient-to-b sm:from-cheese-100/60 sm:to-transparent sm:p-6">
        <ProductArt
          art={product}
          className="size-24 transition-transform duration-500 group-hover:rotate-6 sm:mx-auto sm:size-auto sm:w-full sm:max-w-56 sm:aspect-square"
        />
        <div className="absolute top-3 left-3 hidden flex-col items-start gap-1.5 sm:flex">
          {product.isFeatured && <Badge variant="cheese">⭐ Favorita</Badge>}
          {product.isVegetarian && <Badge variant="basil">🌱 Vegetariana</Badge>}
          {product.isSpicy && <Badge variant="brand">🌶️ Picante</Badge>}
        </div>
        {!product.isAvailable && (
          <Badge variant="dark" className="absolute right-0 bottom-0 sm:top-3 sm:right-3 sm:bottom-auto">
            Agotado
          </Badge>
        )}
      </div>

      <div className="flex min-w-0 flex-1 flex-col sm:px-5 sm:pt-1 sm:pb-5">
        <h3 className="font-display text-lg leading-tight font-bold">
          <Link href={href} className="after:absolute after:inset-0 after:rounded-3xl after:content-['']">
            {product.name}
          </Link>
        </h3>
        <div className="mt-1 flex flex-wrap gap-1 sm:hidden">
          {product.isVegetarian && <Badge variant="basil">🌱 Vegetariana</Badge>}
          {product.isSpicy && <Badge variant="brand">🌶️ Picante</Badge>}
        </div>
        <p className="mt-1.5 line-clamp-2 text-sm text-stone-600">{product.description}</p>

        <div className="mt-auto flex items-end justify-between gap-3 pt-4">
          <p className="leading-tight">
            {product.hasSizes && <span className="block text-xs text-stone-500">Desde</span>}
            <span className="font-display text-lg font-bold tabular-nums">
              {formatMoney(product.fromPrice, money)}
            </span>
          </p>
          {canQuickAdd ? (
            <QuickAddButton product={product} />
          ) : (
            <span
              className="inline-flex h-10 items-center rounded-full border border-stone-300 px-4 text-sm font-semibold text-stone-800 transition-colors group-hover:border-brand-600 group-hover:bg-brand-600 group-hover:text-white"
              aria-hidden
            >
              {product.isAvailable ? (product.isCustomizable ? "Personalizar" : "Elegir") : "Ver"}
            </span>
          )}
        </div>
      </div>
    </article>
  );
}
