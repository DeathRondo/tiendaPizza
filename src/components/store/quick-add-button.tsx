"use client";

import { Plus } from "lucide-react";
import { toast } from "sonner";

import type { MenuProduct } from "@/lib/data/store";
import { useCartStore } from "@/stores/cart-store";

/** Agrega al carrito, desde el menú, un producto sin opciones (bebidas, postres...). */
export function QuickAddButton({ product }: { product: MenuProduct }) {
  const addItem = useCartStore((state) => state.addItem);
  const openCart = useCartStore((state) => state.openCart);

  return (
    <button
      type="button"
      onClick={() => {
        addItem({
          productId: product.id,
          slug: product.slug,
          name: product.name,
          art: {
            name: product.name,
            categorySlug: product.categorySlug,
            imageUrl: product.imageUrl,
            isCustomizable: product.isCustomizable,
            toppings: product.toppings,
          },
          size: null,
          crust: null,
          extras: [],
          removed: [],
          notes: "",
          unitPrice: product.fromPrice,
          quantity: 1,
        });
        toast.success(`Se agregó ${product.name} al carrito`, {
          action: { label: "Ver carrito", onClick: openCart },
        });
      }}
      className="relative z-10 inline-flex h-10 items-center gap-1.5 rounded-full bg-brand-600 px-4 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-700 active:bg-brand-800"
      aria-label={`Agregar ${product.name} al carrito`}
    >
      <Plus className="size-4" aria-hidden />
      Agregar
    </button>
  );
}
