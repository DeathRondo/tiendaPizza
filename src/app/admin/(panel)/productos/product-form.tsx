"use client";

import { Loader2, Search } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { startTransition, useActionState, useState, type ReactNode } from "react";
import { toast } from "sonner";

import { saveProduct, type SaveProductState } from "@/app/admin/(panel)/productos/actions";
import { ProductArt } from "@/components/product-art";
import { Button, buttonStyles } from "@/components/ui/button";
import { TextAreaField, TextField, inputStyles } from "@/components/ui/field";
import { centsToInputValue, formatMoney, parseMoneyInput, type MoneyFormat } from "@/lib/money";
import { cn, slugify } from "@/lib/utils";

export type ProductFormValues = {
  id: number;
  name: string;
  slug: string;
  description: string;
  categoryId: number;
  imageUrl: string | null;
  basePrice: number;
  isCustomizable: boolean;
  isAvailable: boolean;
  isFeatured: boolean;
  isVegetarian: boolean;
  isSpicy: boolean;
  sortOrder: number;
  sizes: { sizeId: number; price: number }[];
  ingredients: { ingredientId: number; isRemovable: boolean }[];
};

export type ProductFormOptions = {
  categories: { id: number; name: string; slug: string; isActive: boolean }[];
  sizes: { id: number; name: string; description: string | null; isActive: boolean }[];
  ingredients: { id: number; name: string; isAvailable: boolean }[];
};

type ProductFormProps = {
  product?: ProductFormValues;
  options: ProductFormOptions;
  money: MoneyFormat;
  /** Categoría elegida al crear un producto (desde "Agregar producto" → categoría). */
  defaultCategoryId?: number;
};

/**
 * Next.js conserva las páginas visitadas (con <Activity>), así que el formulario
 * mantendría lo escrito al volver a "Nuevo producto". Tras guardar se vuelve a
 * montar con una `key` nueva para empezar limpio.
 */
export function ProductForm(props: ProductFormProps) {
  const [formKey, setFormKey] = useState(0);
  return <ProductFormFields key={formKey} {...props} onSaved={() => setFormKey((key) => key + 1)} />;
}

function ProductFormFields({
  product,
  options,
  money,
  defaultCategoryId,
  onSaved,
}: ProductFormProps & { onSaved: () => void }) {
  const router = useRouter();

  // Campos que alimentan la vista previa
  const [name, setName] = useState(product?.name ?? "");
  const [imageUrl, setImageUrl] = useState(product?.imageUrl ?? "");
  const [categoryId, setCategoryId] = useState(
    product?.categoryId ?? defaultCategoryId ?? options.categories[0]?.id ?? 0,
  );
  const [isCustomizable, setIsCustomizable] = useState(product?.isCustomizable ?? true);

  // Precios
  const [pricingMode, setPricingMode] = useState<"sizes" | "single">(
    product ? (product.sizes.length > 0 ? "sizes" : "single") : "sizes",
  );
  const [sizePrices, setSizePrices] = useState<Record<number, { enabled: boolean; price: string }>>(() =>
    Object.fromEntries(
      options.sizes.map((size) => {
        const existing = product?.sizes.find((item) => item.sizeId === size.id);
        return [size.id, { enabled: Boolean(existing), price: existing ? centsToInputValue(existing.price, money) : "" }];
      }),
    ),
  );

  // Ingredientes (en el orden en que se muestran al cliente)
  const [selected, setSelected] = useState(product?.ingredients ?? []);
  const [filter, setFilter] = useState("");

  const [state, formAction, pending] = useActionState<SaveProductState, FormData>(async (previous, formData) => {
    const result = await saveProduct(previous, formData);
    if (result.ok) {
      toast.success(result.message ?? "Producto guardado");
      router.push("/admin/productos");
      startTransition(onSaved);
      return result;
    }
    toast.error(result.error ?? "Revisa los campos marcados");
    return result;
  }, {});
  const errors = state.fieldErrors ?? {};

  const ingredientName = (id: number) => options.ingredients.find((item) => item.id === id)?.name ?? "";
  const toggleIngredient = (id: number) =>
    setSelected((list) =>
      list.some((item) => item.ingredientId === id)
        ? list.filter((item) => item.ingredientId !== id)
        : [...list, { ingredientId: id, isRemovable: true }],
    );
  const visibleIngredients = options.ingredients.filter((item) =>
    item.name.toLowerCase().includes(filter.trim().toLowerCase()),
  );
  const category = options.categories.find((item) => item.id === categoryId);
  const enabledSizes = Object.entries(sizePrices).filter(([, value]) => value.enabled);
  const lowestPrice = pricingMode === "sizes"
    ? Math.min(...enabledSizes.map(([, value]) => parseMoneyInput(value.price) ?? Infinity))
    : null;

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        const formData = new FormData(event.currentTarget);
        startTransition(() => formAction(formData));
      }}
      noValidate
      className="grid gap-6 lg:grid-cols-[1fr_320px]"
    >
      {product && <input type="hidden" name="id" value={product.id} />}
      <input type="hidden" name="pricingMode" value={pricingMode} />
      <input
        type="hidden"
        name="sizes"
        value={JSON.stringify(enabledSizes.map(([sizeId, value]) => ({ sizeId: Number(sizeId), price: value.price })))}
      />
      <input type="hidden" name="ingredients" value={JSON.stringify(selected)} />

      <div className="space-y-6">
        <Section title="Información">
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField
              label="Nombre"
              name="name"
              required
              maxLength={80}
              value={name}
              onChange={(event) => setName(event.target.value)}
              error={errors.name}
            />
            <TextField
              label="Slug (URL)"
              name="slug"
              optional
              maxLength={80}
              defaultValue={product?.slug}
              placeholder={slugify(name) || "se-genera-del-nombre"}
              error={errors.slug}
              hint="Dirección del producto: /producto/slug"
            />
            <TextAreaField
              label="Descripción"
              name="description"
              optional
              rows={2}
              maxLength={500}
              defaultValue={product?.description}
              className="sm:col-span-2"
              error={errors.description}
            />
            <div>
              <label htmlFor="categoryId" className="mb-1.5 block text-sm font-medium">Categoría</label>
              <select
                id="categoryId"
                name="categoryId"
                value={categoryId}
                onChange={(event) => setCategoryId(Number(event.target.value))}
                className={inputStyles}
                aria-invalid={errors.categoryId ? true : undefined}
              >
                {options.categories.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.name}
                    {!option.isActive && " (oculta)"}
                  </option>
                ))}
              </select>
              {errors.categoryId && <p className="mt-1 text-xs font-medium text-red-600">{errors.categoryId}</p>}
            </div>
            <TextField
              label="Imagen (URL)"
              name="imageUrl"
              type="url"
              optional
              value={imageUrl}
              onChange={(event) => setImageUrl(event.target.value)}
              placeholder="https://…/pizza.jpg"
              error={errors.imageUrl}
              hint="Si la dejas vacía, se usa la ilustración automática."
            />
          </div>
        </Section>

        <Section title="Precio">
          <div className="mb-4 inline-flex rounded-xl bg-stone-100 p-1 text-sm font-semibold" role="radiogroup" aria-label="Tipo de precio">
            {(
              [
                ["sizes", "Precio por tamaño"],
                ["single", "Precio único"],
              ] as const
            ).map(([mode, label]) => (
              <button
                key={mode}
                type="button"
                role="radio"
                aria-checked={pricingMode === mode}
                onClick={() => setPricingMode(mode)}
                className={cn(
                  "rounded-lg px-4 py-1.5 transition-colors",
                  pricingMode === mode ? "bg-white text-stone-900 shadow-sm" : "text-stone-500 hover:text-stone-800",
                )}
              >
                {label}
              </button>
            ))}
          </div>

          {pricingMode === "sizes" ? (
            <div className="space-y-2">
              {options.sizes.length === 0 && (
                <p className="text-sm text-stone-500">
                  No hay tamaños creados. <Link href="/admin/tamanos" className="font-semibold text-brand-700 underline">Crea uno</Link> o usa precio único.
                </p>
              )}
              {options.sizes.map((size) => {
                const value = sizePrices[size.id];
                return (
                  <div key={size.id} className={cn("flex items-center gap-3 rounded-xl border px-3 py-2", value.enabled ? "border-brand-300 bg-brand-50/50" : "border-stone-200")}>
                    <label className="flex flex-1 cursor-pointer items-center gap-3 text-sm">
                      <input
                        type="checkbox"
                        checked={value.enabled}
                        onChange={(event) =>
                          setSizePrices((prices) => ({ ...prices, [size.id]: { ...prices[size.id], enabled: event.target.checked } }))
                        }
                        className="size-4 rounded accent-brand-600"
                      />
                      <span>
                        <span className="font-semibold">{size.name}</span>
                        {!size.isActive && <span className="ml-1 text-xs text-stone-400">(inactivo)</span>}
                        {size.description && <span className="block text-xs text-stone-500">{size.description}</span>}
                      </span>
                    </label>
                    <input
                      type="number"
                      min={0}
                      step="0.01"
                      inputMode="decimal"
                      aria-label={`Precio ${size.name}`}
                      placeholder="0.00"
                      value={value.price}
                      // Escribir un precio activa el tamaño automáticamente.
                      onChange={(event) =>
                        setSizePrices((prices) => ({
                          ...prices,
                          [size.id]: { enabled: event.target.value !== "" || prices[size.id].enabled, price: event.target.value },
                        }))
                      }
                      className={cn(inputStyles, "w-32 text-right", !value.enabled && "bg-stone-50 text-stone-400")}
                    />
                  </div>
                );
              })}
              {errors.sizes && <p className="text-xs font-medium text-red-600">{errors.sizes}</p>}
            </div>
          ) : (
            <TextField
              label="Precio"
              name="basePrice"
              type="number"
              min={0}
              step="0.01"
              inputMode="decimal"
              className="max-w-xs"
              defaultValue={product && product.basePrice > 0 ? centsToInputValue(product.basePrice, money) : ""}
              error={errors.basePrice}
            />
          )}
        </Section>

        <Section
          title="Ingredientes"
          description="Los ingredientes base del producto, en el orden en que se muestran. Marca cuáles puede quitar el cliente."
        >
          {selected.length > 0 && (
            <ol className="mb-4 space-y-2">
              {selected.map((item, index) => (
                <li key={item.ingredientId} className="flex items-center gap-3 rounded-xl bg-stone-50 px-3 py-2 text-sm">
                  <span className="w-5 text-right text-stone-400 tabular-nums">{index + 1}.</span>
                  <span className="flex-1 font-medium">{ingredientName(item.ingredientId)}</span>
                  <label className="flex items-center gap-2 text-stone-600">
                    <input
                      type="checkbox"
                      checked={item.isRemovable}
                      onChange={(event) =>
                        setSelected((list) =>
                          list.map((entry) =>
                            entry.ingredientId === item.ingredientId ? { ...entry, isRemovable: event.target.checked } : entry,
                          ),
                        )
                      }
                      className="size-4 rounded accent-brand-600"
                    />
                    Se puede quitar
                  </label>
                  <button
                    type="button"
                    onClick={() => toggleIngredient(item.ingredientId)}
                    className="text-xs font-semibold text-stone-500 hover:text-red-600"
                  >
                    Quitar
                  </button>
                </li>
              ))}
            </ol>
          )}
          <div className="relative mb-3 max-w-xs">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-stone-400" aria-hidden />
            <input
              value={filter}
              onChange={(event) => setFilter(event.target.value)}
              placeholder="Buscar ingrediente"
              aria-label="Buscar ingrediente"
              className={cn(inputStyles, "pl-9")}
            />
          </div>
          <div className="flex flex-wrap gap-2">
            {visibleIngredients.map((ingredient) => {
              const isSelected = selected.some((item) => item.ingredientId === ingredient.id);
              return (
                <button
                  key={ingredient.id}
                  type="button"
                  onClick={() => toggleIngredient(ingredient.id)}
                  aria-pressed={isSelected}
                  className={cn(
                    "rounded-full border px-3 py-1.5 text-sm font-medium transition-colors",
                    isSelected
                      ? "border-brand-600 bg-brand-600 text-white"
                      : "border-stone-300 bg-white text-stone-700 hover:border-stone-400",
                    !ingredient.isAvailable && !isSelected && "text-stone-400",
                  )}
                >
                  {ingredient.name}
                </button>
              );
            })}
          </div>
          {errors.ingredients && <p className="mt-2 text-xs font-medium text-red-600">{errors.ingredients}</p>}
        </Section>

        <Section title="Opciones">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="flex items-start gap-3 rounded-xl border border-stone-200 px-4 py-3 text-sm has-checked:border-brand-500 has-checked:bg-brand-50/50 sm:col-span-2">
              <input
                type="checkbox"
                name="isCustomizable"
                checked={isCustomizable}
                onChange={(event) => setIsCustomizable(event.target.checked)}
                className="mt-0.5 size-4 rounded accent-brand-600"
              />
              <span>
                <span className="block font-semibold">Personalizable</span>
                <span className="text-stone-500">El cliente puede elegir la masa, agregar extras y quitar ingredientes (pizzas).</span>
              </span>
            </label>
            <FlagCheckbox name="isAvailable" label="Disponible" description="Se puede pedir" defaultChecked={product?.isAvailable ?? true} />
            <FlagCheckbox name="isFeatured" label="⭐ Destacado" description="Aparece en “Las favoritas”" defaultChecked={product?.isFeatured ?? false} />
            <FlagCheckbox name="isVegetarian" label="🌱 Vegetariano" defaultChecked={product?.isVegetarian ?? false} />
            <FlagCheckbox name="isSpicy" label="🌶️ Picante" defaultChecked={product?.isSpicy ?? false} />
          </div>
          <TextField
            label="Orden"
            name="sortOrder"
            type="number"
            min={0}
            className="mt-4 max-w-40"
            defaultValue={product?.sortOrder ?? 0}
            error={errors.sortOrder}
            hint="Dentro de su categoría, de menor a mayor."
          />
        </Section>
      </div>

      {/* Vista previa */}
      <aside className="lg:sticky lg:top-6 lg:self-start">
        <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-semibold tracking-wide text-stone-500 uppercase">Vista previa</p>
          <div className="mx-auto mt-4 max-w-56 rounded-full bg-gradient-to-b from-cheese-100/70 to-transparent p-4">
            <ProductArt
              art={{
                name: name || "Producto",
                categorySlug: category?.slug ?? "",
                imageUrl: imageUrl.trim() || null,
                isCustomizable,
                toppings: selected.map((item) => ingredientName(item.ingredientId)),
              }}
              className="aspect-square w-full"
            />
          </div>
          <p className="mt-4 font-display text-xl font-bold">{name || "Nombre del producto"}</p>
          <p className="text-sm text-stone-500">{category?.name}</p>
          {lowestPrice !== null && Number.isFinite(lowestPrice) && (
            <p className="mt-2 text-sm">
              Desde <span className="font-semibold">{formatMoney(lowestPrice, money)}</span>
            </p>
          )}
        </div>

        <div className="mt-4 flex gap-2">
          <Link href="/admin/productos" className={buttonStyles({ variant: "outline", className: "flex-1" })}>
            Cancelar
          </Link>
          <Button type="submit" disabled={pending} className="flex-1">
            {pending && <Loader2 className="size-4 animate-spin" aria-hidden />}
            {product ? "Guardar cambios" : "Crear producto"}
          </Button>
        </div>
        {state.error && (
          <p role="alert" className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-sm font-medium text-red-700">
            {state.error}
          </p>
        )}
      </aside>
    </form>
  );
}

function Section({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-xs sm:p-6">
      <h2 className="font-semibold">{title}</h2>
      {description && <p className="text-sm text-stone-500">{description}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

function FlagCheckbox({
  name,
  label,
  description,
  defaultChecked,
}: {
  name: string;
  label: string;
  description?: string;
  defaultChecked: boolean;
}) {
  return (
    <label className="flex items-start gap-3 rounded-xl border border-stone-200 px-4 py-3 text-sm has-checked:border-brand-500 has-checked:bg-brand-50/50">
      <input type="checkbox" name={name} defaultChecked={defaultChecked} className="mt-0.5 size-4 rounded accent-brand-600" />
      <span>
        <span className="block font-semibold">{label}</span>
        {description && <span className="text-stone-500">{description}</span>}
      </span>
    </label>
  );
}
