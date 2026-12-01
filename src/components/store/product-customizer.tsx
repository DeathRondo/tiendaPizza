"use client";

import { Check, Info, Lock, ShoppingBag } from "lucide-react";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";

import { crustStyleFromName, PizzaArt, ProductArt } from "@/components/product-art";
import { useFormatMoney, useStoreSettings } from "@/components/store/store-settings-provider";
import { Badge } from "@/components/ui/badge";
import { QuantityStepper } from "@/components/ui/quantity-stepper";
import { MAX_EXTRAS, MAX_ITEM_QUANTITY, MAX_NOTES_LENGTH } from "@/lib/cart";
import type { CustomizationOptions, ProductDetail } from "@/lib/data/store";
import { computeUnitPrice, scaleBySize } from "@/lib/pricing";
import { cn } from "@/lib/utils";
import { useCartStore } from "@/stores/cart-store";

/**
 * Vista de detalle con el armado del producto: tamaño, masa, ingredientes,
 * extras, notas y cantidad. El precio y la ilustración se actualizan en vivo.
 */
export function ProductCustomizer({
  product,
  options,
}: {
  product: ProductDetail;
  options: CustomizationOptions;
}) {
  const settings = useStoreSettings();
  const formatMoney = useFormatMoney();
  const addItem = useCartStore((state) => state.addItem);
  const openCart = useCartStore((state) => state.openCart);

  const crusts = product.isCustomizable ? options.crusts : [];
  const extras = product.isCustomizable ? options.extras : [];
  // Por defecto, el tamaño intermedio (ej. "Mediana") si hay más de uno.
  const defaultSize = product.sizes[product.sizes.length > 1 ? 1 : 0];

  const [sizeId, setSizeId] = useState<number | null>(defaultSize?.id ?? null);
  const [crustId, setCrustId] = useState<number | null>(crusts[0]?.id ?? null);
  const [extraIds, setExtraIds] = useState<number[]>([]);
  const [removedIds, setRemovedIds] = useState<number[]>([]);
  const [notes, setNotes] = useState("");
  const [quantity, setQuantity] = useState(1);

  const size = product.sizes.find((option) => option.id === sizeId) ?? null;
  const crust = crusts.find((option) => option.id === crustId) ?? null;
  const multiplier = size?.extraMultiplier ?? 1;
  const selectedExtras = extras.filter((extra) => extraIds.includes(extra.id));
  const removed = product.ingredients.filter((ingredient) => removedIds.includes(ingredient.id));

  const price = computeUnitPrice({
    basePrice: size?.price ?? product.basePrice,
    sizeMultiplier: multiplier,
    crustPrice: crust?.price ?? 0,
    extraPrices: selectedExtras.map((extra) => extra.price),
  });

  const toppings = [
    ...product.ingredients
      .filter((ingredient) => !removedIds.includes(ingredient.id))
      .map((ingredient) => ingredient.name),
    ...selectedExtras.map((extra) => extra.name),
  ];
  const isPizza = product.isCustomizable || product.ingredients.length > 0;
  const needsSize = product.sizes.length > 0 && !size;
  const canAdd = product.isAvailable && !needsSize;

  const toggle = (list: number[], id: number) =>
    list.includes(id) ? list.filter((item) => item !== id) : [...list, id];

  function handleAddToCart() {
    if (!canAdd) return;
    addItem({
      productId: product.id,
      slug: product.slug,
      name: product.name,
      art: {
        name: product.name,
        categorySlug: product.category.slug,
        imageUrl: product.imageUrl,
        isCustomizable: product.isCustomizable,
        toppings,
      },
      size: size ? { id: size.id, name: size.name } : null,
      crust: crust ? { id: crust.id, name: crust.name } : null,
      extras: selectedExtras.map((extra) => ({
        id: extra.id,
        name: extra.name,
        price: scaleBySize(extra.price, multiplier),
      })),
      removed: removed.map((ingredient) => ({ id: ingredient.id, name: ingredient.name })),
      notes,
      unitPrice: price.unitPrice,
      quantity,
    });
    toast.success(
      quantity > 1
        ? `Se agregaron ${quantity} × ${product.name} al carrito`
        : `Se agregó ${product.name} al carrito`,
      { action: { label: "Ver carrito", onClick: openCart } },
    );
    setQuantity(1);
  }

  return (
    <div className="mt-6 grid gap-8 lg:grid-cols-2 lg:gap-14">
      {/* Imagen */}
      <div className="lg:sticky lg:top-24 lg:self-start">
        <div className="relative mx-auto aspect-square w-full max-w-72 rounded-[2.5rem] sm:max-w-md bg-gradient-to-br from-cheese-100 via-cream to-brand-100 p-6 sm:p-10">
          {isPizza && !product.imageUrl ? (
            <PizzaArt
              seed={product.name}
              toppings={toppings}
              label={product.name}
              crust={crustStyleFromName(crust?.name)}
              className="size-full drop-shadow-xl transition-transform duration-500"
            />
          ) : (
            <ProductArt
              art={{
                name: product.name,
                categorySlug: product.category.slug,
                imageUrl: product.imageUrl,
                isCustomizable: product.isCustomizable,
                toppings,
              }}
              className="size-full"
            />
          )}
        </div>
      </div>

      {/* Detalle y opciones */}
      <div>
        <Link
          href={`/#${product.category.slug}`}
          className="text-sm font-semibold text-brand-700 hover:underline"
        >
          {product.category.name}
        </Link>
        <h1 className="mt-1 font-display text-4xl font-extrabold tracking-tight sm:text-5xl">
          {product.name}
        </h1>
        <div className="mt-3 flex flex-wrap gap-2">
          {product.isVegetarian && <Badge variant="basil">🌱 Vegetariana</Badge>}
          {product.isSpicy && <Badge variant="brand">🌶️ Picante</Badge>}
          {!product.isAvailable && <Badge variant="dark">Agotado</Badge>}
        </div>
        {product.description && (
          <p className="mt-4 text-lg text-stone-600">{product.description}</p>
        )}

        {!settings.isOpen && (
          <Notice>
            La tienda está cerrada en este momento. Puedes armar tu pedido, pero solo podrás
            enviarlo cuando volvamos a abrir.
          </Notice>
        )}
        {!product.isAvailable && (
          <Notice>Este producto está agotado por ahora. ¡Vuelve a intentarlo más tarde!</Notice>
        )}

        <div className="mt-8 space-y-8">
          {product.sizes.length > 0 && (
            <OptionGroup title="Elige el tamaño" required>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {product.sizes.map((option) => (
                  <label
                    key={option.id}
                    className="relative flex cursor-pointer flex-col rounded-2xl border border-stone-200 bg-white p-4 transition-colors hover:border-stone-300 has-checked:border-brand-600 has-checked:bg-brand-50 has-checked:ring-1 has-checked:ring-brand-600 has-focus-visible:ring-2 has-focus-visible:ring-brand-500"
                  >
                    <input
                      type="radio"
                      name="size"
                      value={option.id}
                      checked={sizeId === option.id}
                      onChange={() => setSizeId(option.id)}
                      className="sr-only"
                    />
                    <span className="font-semibold">{option.name}</span>
                    {option.description && (
                      <span className="text-sm text-stone-500">{option.description}</span>
                    )}
                    <span className="mt-2 font-display text-lg font-bold tabular-nums">
                      {formatMoney(option.price)}
                    </span>
                    {sizeId === option.id && (
                      <Check className="absolute top-3 right-3 size-5 text-brand-600" aria-hidden />
                    )}
                  </label>
                ))}
              </div>
            </OptionGroup>
          )}

          {crusts.length > 0 && (
            <OptionGroup title="Tipo de masa" required>
              <div className="space-y-2">
                {crusts.map((option) => {
                  const surcharge = scaleBySize(option.price, multiplier);
                  return (
                    <label
                      key={option.id}
                      className="flex cursor-pointer items-center gap-3 rounded-2xl border border-stone-200 bg-white px-4 py-3 transition-colors hover:border-stone-300 has-checked:border-brand-600 has-checked:bg-brand-50 has-focus-visible:ring-2 has-focus-visible:ring-brand-500"
                    >
                      <input
                        type="radio"
                        name="crust"
                        value={option.id}
                        checked={crustId === option.id}
                        onChange={() => setCrustId(option.id)}
                        className="size-4 accent-brand-600"
                      />
                      <span className="flex-1">
                        <span className="block font-semibold">{option.name}</span>
                        {option.description && (
                          <span className="block text-sm text-stone-500">{option.description}</span>
                        )}
                      </span>
                      <span className="text-sm font-semibold text-stone-700 tabular-nums">
                        {surcharge > 0 ? `+${formatMoney(surcharge)}` : "Incluida"}
                      </span>
                    </label>
                  );
                })}
              </div>
            </OptionGroup>
          )}

          {product.ingredients.length > 0 && (
            <OptionGroup
              title="Ingredientes"
              hint={
                product.isCustomizable
                  ? "Desmarca los que no quieras."
                  : undefined
              }
            >
              <div className="flex flex-wrap gap-2">
                {product.ingredients.map((ingredient) => {
                  const included = !removedIds.includes(ingredient.id);
                  const locked = !product.isCustomizable || !ingredient.isRemovable;
                  return (
                    <label
                      key={ingredient.id}
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-sm font-medium transition-colors has-focus-visible:ring-2 has-focus-visible:ring-brand-500",
                        included
                          ? "border-stone-300 bg-white text-stone-800"
                          : "border-dashed border-stone-300 bg-transparent text-stone-400 line-through",
                        locked ? "cursor-default" : "cursor-pointer hover:border-stone-400",
                      )}
                      title={locked ? "Este ingrediente no se puede quitar" : undefined}
                    >
                      <input
                        type="checkbox"
                        checked={included}
                        disabled={locked}
                        onChange={() => setRemovedIds((list) => toggle(list, ingredient.id))}
                        className="sr-only"
                      />
                      {locked ? (
                        <Lock className="size-3.5 text-stone-400" aria-hidden />
                      ) : included ? (
                        <Check className="size-3.5 text-basil-600" aria-hidden />
                      ) : null}
                      {ingredient.name}
                    </label>
                  );
                })}
              </div>
            </OptionGroup>
          )}

          {extras.length > 0 && (
            <OptionGroup
              title="Agrega extras"
              hint={`Hasta ${MAX_EXTRAS}. ${size ? `Precios para tamaño ${size.name}.` : ""}`}
            >
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {extras.map((extra) => {
                  const checked = extraIds.includes(extra.id);
                  const disabled = !checked && extraIds.length >= MAX_EXTRAS;
                  return (
                    <label
                      key={extra.id}
                      className={cn(
                        "flex items-center gap-3 rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-sm transition-colors has-checked:border-brand-600 has-checked:bg-brand-50 has-focus-visible:ring-2 has-focus-visible:ring-brand-500",
                        disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer hover:border-stone-300",
                      )}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        disabled={disabled}
                        onChange={() => setExtraIds((list) => toggle(list, extra.id))}
                        className="size-4 rounded accent-brand-600"
                      />
                      <span className="flex-1 font-medium">{extra.name}</span>
                      <span className="text-stone-600 tabular-nums">
                        +{formatMoney(scaleBySize(extra.price, multiplier))}
                      </span>
                    </label>
                  );
                })}
              </div>
            </OptionGroup>
          )}

          {product.isCustomizable && (
            <OptionGroup title="Instrucciones especiales">
              <textarea
                value={notes}
                onChange={(event) => setNotes(event.target.value.slice(0, MAX_NOTES_LENGTH))}
                rows={2}
                maxLength={MAX_NOTES_LENGTH}
                placeholder="Ej: bien cocida, cortada en 8 porciones…"
                className="w-full resize-none rounded-2xl border border-stone-200 bg-white px-4 py-3 text-sm placeholder:text-stone-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 focus:outline-none"
              />
              <p className="mt-1 text-right text-xs text-stone-400 tabular-nums">
                {notes.length}/{MAX_NOTES_LENGTH}
              </p>
            </OptionGroup>
          )}
        </div>

        {/* Barra de acción: fija abajo en móviles, normal en escritorio */}
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-stone-200 bg-white/95 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] backdrop-blur-md lg:static lg:mt-10 lg:rounded-3xl lg:border lg:p-5 lg:shadow-sm">
          <div className="mx-auto flex max-w-6xl items-center gap-3">
            <QuantityStepper value={quantity} max={MAX_ITEM_QUANTITY} onChange={setQuantity} />
            <button
              type="button"
              onClick={handleAddToCart}
              disabled={!canAdd}
              className="flex h-12 flex-1 items-center justify-between gap-3 rounded-xl bg-brand-600 px-5 font-semibold text-white shadow-sm transition-colors hover:bg-brand-700 active:bg-brand-800 disabled:cursor-not-allowed disabled:bg-stone-300"
            >
              <span className="flex items-center gap-2">
                <ShoppingBag className="size-5" aria-hidden />
                {product.isAvailable ? "Agregar" : "Agotado"}
              </span>
              <span className="tabular-nums">{formatMoney(price.unitPrice * quantity)}</span>
            </button>
          </div>
          {(price.crust > 0 || price.extras > 0) && (
            <p className="mx-auto mt-2 max-w-6xl text-xs text-stone-500 tabular-nums">
              {formatMoney(price.base)} base
              {price.crust > 0 && ` + ${formatMoney(price.crust)} masa`}
              {price.extras > 0 && ` + ${formatMoney(price.extras)} extras`}
              {quantity > 1 && ` · ${formatMoney(price.unitPrice)} c/u`}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

function OptionGroup({
  title,
  hint,
  required = false,
  children,
}: {
  title: string;
  hint?: string;
  required?: boolean;
  children: ReactNode;
}) {
  return (
    <fieldset>
      <legend className="flex w-full items-center justify-between gap-3">
        <span className="font-display text-xl font-bold">{title}</span>
        <Badge variant={required ? "brand" : "neutral"}>{required ? "Obligatorio" : "Opcional"}</Badge>
      </legend>
      {hint && <p className="mt-0.5 text-sm text-stone-500">{hint}</p>}
      <div className="mt-3">{children}</div>
    </fieldset>
  );
}

function Notice({ children }: { children: ReactNode }) {
  return (
    <p className="mt-5 flex gap-3 rounded-2xl bg-cheese-100 px-4 py-3 text-sm text-cheese-700">
      <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
      <span>{children}</span>
    </p>
  );
}
