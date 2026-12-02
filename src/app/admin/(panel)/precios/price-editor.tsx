"use client";

import { Loader2, Percent, Plus, Save, Search, Undo2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState, useTransition } from "react";
import { toast } from "sonner";

import { savePrices } from "@/app/admin/(panel)/precios/actions";
import { Button } from "@/components/ui/button";
import { inputStyles } from "@/components/ui/field";
import {
  adjustPrice,
  basePriceKey,
  parsePrice,
  roundingOptions,
  sizePriceKey,
  type PriceEditorCategory,
} from "@/lib/admin/price-editor";
import { centsToInputValue, formatMoney, type MoneyFormat } from "@/lib/money";
import { cn } from "@/lib/utils";

/** Para buscar sin importar tildes ni mayúsculas. */
const normalize = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim();

/** Precio original (centavos) de cada casilla, según el servidor. */
function originalPrices(categories: PriceEditorCategory[]) {
  const prices: Record<string, number> = {};
  for (const category of categories) {
    for (const product of category.products) {
      if (product.basePrice !== null) prices[basePriceKey(product.id)] = product.basePrice;
      for (const { productSizeId, price } of Object.values(product.sizes)) {
        prices[sizePriceKey(productSizeId)] = price;
      }
    }
  }
  return prices;
}

const toInputValues = (prices: Record<string, number>, money: MoneyFormat) =>
  Object.fromEntries(Object.entries(prices).map(([key, cents]) => [key, centsToInputValue(cents, money)]));

function currencySymbol(money: MoneyFormat) {
  try {
    return (
      new Intl.NumberFormat(money.locale, { style: "currency", currency: money.currency })
        .formatToParts(0)
        .find((part) => part.type === "currency")?.value ?? "$"
    );
  } catch {
    return "$";
  }
}

/** Claves de las casillas de un producto. */
function productKeys(product: PriceEditorCategory["products"][number]) {
  const keys = Object.values(product.sizes).map(({ productSizeId }) => sizePriceKey(productSizeId));
  if (product.basePrice !== null) keys.push(basePriceKey(product.id));
  return keys;
}

/**
 * Editor de precios en bloque: todas las categorías en tablas, con búsqueda,
 * ajuste por porcentaje (con redondeo) y un solo botón para guardar lo cambiado.
 */
export function PriceEditor({
  categories,
  version,
  money,
}: {
  categories: PriceEditorCategory[];
  /** Huella de los precios del servidor: si cambia, el editor parte de los nuevos. */
  version: string;
  money: MoneyFormat;
}) {
  const original = useMemo(() => originalPrices(categories), [categories]);
  // Lo que se muestra al cargar. En monedas sin decimales un monto guardado con
  // centavos (ej. tras cambiar de USD a CLP) se ve redondeado: solo cuenta como
  // cambio lo que edites, no ese redondeo.
  const initialValues = useMemo(() => toInputValues(original, money), [original, money]);
  const [values, setValues] = useState(initialValues);
  const [query, setQuery] = useState("");
  const [pending, startTransition] = useTransition();

  // Tras guardar (o si otra persona cambió precios), se toman los valores nuevos del servidor.
  const [loadedVersion, setLoadedVersion] = useState(version);
  if (version !== loadedVersion) {
    setLoadedVersion(version);
    setValues(initialValues);
  }

  const symbol = useMemo(() => currencySymbol(money), [money]);
  const roundings = useMemo(() => roundingOptions(money), [money]);
  const [direction, setDirection] = useState<"up" | "down">("up");
  const [percent, setPercent] = useState("10");
  const [scope, setScope] = useState("all");
  const [roundingId, setRoundingId] = useState(roundings[0].id);

  // Estado de cada casilla: sin tocar, cambiada o con un monto inválido.
  const cells = useMemo(() => {
    const result: Record<string, { changed: boolean; invalid: boolean }> = {};
    for (const key of Object.keys(original)) {
      const value = values[key] ?? "";
      if (value === initialValues[key]) {
        result[key] = { changed: false, invalid: false };
        continue;
      }
      const parsed = parsePrice(value);
      result[key] = { invalid: parsed === null, changed: parsed !== null && parsed !== parsePrice(initialValues[key]) };
    }
    return result;
  }, [original, initialValues, values]);
  const changedKeys = Object.keys(cells).filter((key) => cells[key].changed);
  const invalidCount = Object.values(cells).filter((cell) => cell.invalid).length;
  const dirty = changedKeys.length > 0 || invalidCount > 0;

  // Filtro por nombre: se ocultan las categorías sin coincidencias.
  const visibleCategories = useMemo(() => {
    const search = normalize(query);
    return categories
      .map((category) => ({
        ...category,
        products: search
          ? category.products.filter((product) => normalize(product.name).includes(search))
          : category.products,
      }))
      .filter((category) => category.products.length > 0);
  }, [categories, query]);

  // Casillas a las que se aplica el ajuste: las visibles de la categoría elegida.
  const scopeKeys = visibleCategories
    .filter((category) => scope === "all" || String(category.id) === scope)
    .flatMap((category) => category.products.flatMap(productKeys));

  // Avisa antes de cerrar o recargar la pestaña con cambios sin guardar.
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  function setValue(key: string, value: string) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  function applyAdjustment() {
    const amount = Number(percent.replace(",", "."));
    const max = direction === "up" ? 300 : 90;
    if (!Number.isFinite(amount) || amount <= 0 || amount > max) {
      toast.error(`Ingresa un porcentaje entre 1 y ${max}.`);
      return;
    }
    const rounding = roundings.find((option) => option.id === roundingId) ?? roundings[0];
    const signed = direction === "up" ? amount : -amount;
    setValues((current) => {
      const next = { ...current };
      for (const key of scopeKeys) {
        // Parte del valor que hay en la casilla (aunque ya lo hayas editado).
        const base = parsePrice(current[key] ?? "") ?? original[key];
        next[key] = centsToInputValue(adjustPrice(base, signed, rounding), money);
      }
      return next;
    });
    toast.success(
      `Ajustamos ${scopeKeys.length} ${scopeKeys.length === 1 ? "precio" : "precios"}. Revisa la tabla y guarda los cambios.`,
    );
  }

  function discard() {
    setValues(initialValues);
  }

  function save() {
    const sizes: { id: number; price: string }[] = [];
    const products: { id: number; price: string }[] = [];
    for (const key of changedKeys) {
      const [kind, id] = key.split(":");
      (kind === "size" ? sizes : products).push({ id: Number(id), price: values[key] });
    }
    startTransition(async () => {
      const result = await savePrices({ sizes, products });
      if (result.ok) {
        toast.success(result.updated === 1 ? "Se guardó 1 precio" : `Se guardaron ${result.updated} precios`);
      } else {
        toast.error(result.error);
      }
    });
  }

  const priceInput = (key: string, label: string) => {
    const cell = cells[key];
    const before = formatMoney(original[key], money);
    return (
      <div className="inline-flex flex-col items-end">
        <div className="relative">
          <span
            className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-stone-400"
            aria-hidden
          >
            {symbol}
          </span>
          <input
            type="text"
            inputMode="decimal"
            autoComplete="off"
            value={values[key] ?? ""}
            onChange={(event) => setValue(key, event.target.value)}
            aria-label={label}
            aria-invalid={cell.invalid || undefined}
            title={cell.changed ? `Antes: ${before}` : undefined}
            className={cn(
              "h-9 w-28 rounded-lg border border-stone-300 bg-white pr-2.5 text-right tabular-nums transition-colors focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 focus:outline-none",
              symbol.length > 1 ? "pl-9" : "pl-6",
              cell.changed && "border-cheese-500 bg-cheese-100/70",
              cell.invalid && "border-red-500 bg-red-50 focus:border-red-500 focus:ring-red-500/20",
            )}
          />
        </div>
        {cell.changed && <span className="mt-0.5 text-[11px] text-stone-500">antes {before}</span>}
        {cell.invalid && <span className="mt-0.5 text-[11px] font-medium text-red-600">Monto inválido</span>}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Herramientas: búsqueda y ajuste por porcentaje */}
      <div className="grid gap-4 xl:grid-cols-[minmax(0,18rem)_1fr]">
        <div className="relative self-start">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-stone-400"
            aria-hidden
          />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Buscar producto…"
            aria-label="Buscar producto"
            className={cn(inputStyles, "pl-9")}
          />
        </div>

        <section className="rounded-2xl border border-stone-200 bg-white p-4" aria-label="Ajuste rápido">
          <p className="flex items-center gap-2 font-semibold">
            <Percent className="size-4 text-brand-600" aria-hidden /> Ajuste rápido
          </p>
          <p className="mt-0.5 text-sm text-stone-500">
            Sube o baja varios precios a la vez. Se aplica en la tabla para que lo revises antes de guardar.
          </p>
          <div className="mt-3 flex flex-wrap items-end gap-3">
            <label className="text-sm">
              <span className="mb-1 block text-xs font-medium text-stone-600">Acción</span>
              <select
                value={direction}
                onChange={(event) => setDirection(event.target.value as "up" | "down")}
                className={cn(inputStyles, "w-auto")}
              >
                <option value="up">Subir</option>
                <option value="down">Bajar</option>
              </select>
            </label>
            <label className="text-sm">
              <span className="mb-1 block text-xs font-medium text-stone-600">Porcentaje</span>
              <span className="relative block">
                <input
                  type="text"
                  inputMode="decimal"
                  value={percent}
                  onChange={(event) => setPercent(event.target.value)}
                  className={cn(inputStyles, "w-24 pr-8 text-right tabular-nums")}
                />
                <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-stone-400">
                  %
                </span>
              </span>
            </label>
            <label className="text-sm">
              <span className="mb-1 block text-xs font-medium text-stone-600">Aplicar a</span>
              <select value={scope} onChange={(event) => setScope(event.target.value)} className={cn(inputStyles, "w-auto")}>
                <option value="all">Todas las categorías</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-sm">
              <span className="mb-1 block text-xs font-medium text-stone-600">Redondeo</span>
              <select
                value={roundingId}
                onChange={(event) => setRoundingId(event.target.value)}
                className={cn(inputStyles, "w-auto")}
              >
                {roundings.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
            <Button variant="secondary" onClick={applyAdjustment} disabled={scopeKeys.length === 0 || pending}>
              Aplicar a {scopeKeys.length} {scopeKeys.length === 1 ? "precio" : "precios"}
            </Button>
          </div>
          {query && (
            <p className="mt-2 text-xs text-stone-500">Con la búsqueda activa, el ajuste solo afecta a los productos que se ven.</p>
          )}
        </section>
      </div>

      {visibleCategories.length === 0 && (
        <p className="rounded-2xl border border-dashed border-stone-300 bg-white p-8 text-center text-stone-600">
          No hay productos que coincidan con “{query.trim()}”.
        </p>
      )}

      {visibleCategories.map((category) => (
        <section key={category.id} className="overflow-hidden rounded-2xl border border-stone-200 bg-white">
          <header className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 px-4 py-3">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold">
              {category.name}
              {!category.isActive && (
                <span className="rounded-full bg-stone-100 px-2 py-0.5 font-sans text-xs font-medium text-stone-500">
                  Oculta en la tienda
                </span>
              )}
            </h2>
            <Link
              href={`/admin/productos/nuevo?categoria=${category.id}`}
              className="inline-flex items-center gap-1 text-sm font-semibold text-brand-700 hover:underline"
            >
              <Plus className="size-4" aria-hidden /> Agregar producto
            </Link>
          </header>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-stone-50 text-xs font-semibold tracking-wide text-stone-500 uppercase">
                <tr>
                  <th scope="col" className="px-4 py-2.5 text-left">
                    Producto
                  </th>
                  {category.sizeColumns.map((column) => (
                    <th key={column.id} scope="col" className="px-3 py-2.5 text-right whitespace-nowrap">
                      {column.name}
                    </th>
                  ))}
                  {category.hasSinglePrice && (
                    <th scope="col" className="px-3 py-2.5 text-right whitespace-nowrap">
                      {category.sizeColumns.length > 0 ? "Precio único" : "Precio"}
                    </th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {category.products.map((product) => (
                  <tr key={product.id} className="align-top">
                    <th scope="row" className="min-w-40 px-4 py-3 text-left font-medium">
                      <Link href={`/admin/productos/${product.id}`} className="hover:text-brand-700">
                        {product.name}
                      </Link>
                      {!product.isAvailable && (
                        <span className="block text-xs font-normal text-stone-400">No disponible</span>
                      )}
                    </th>
                    {category.sizeColumns.map((column) => {
                      const entry = product.sizes[column.id];
                      return (
                        <td key={column.id} className="px-3 py-2 text-right">
                          {entry ? (
                            priceInput(sizePriceKey(entry.productSizeId), `Precio de ${product.name}, tamaño ${column.name}`)
                          ) : (
                            <span className="inline-block py-2 text-stone-300" title="No se ofrece en este tamaño">
                              —
                            </span>
                          )}
                        </td>
                      );
                    })}
                    {category.hasSinglePrice && (
                      <td className="px-3 py-2 text-right">
                        {product.basePrice !== null ? (
                          priceInput(basePriceKey(product.id), `Precio de ${product.name}`)
                        ) : (
                          <span className="inline-block py-2 text-stone-300">—</span>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ))}

      {/* Barra para guardar: queda fija abajo mientras haya cambios */}
      {dirty && (
        <div className="sticky bottom-4 z-20 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-white/95 px-4 py-3 shadow-xl backdrop-blur">
          <p className="text-sm" role="status">
            <span className="font-semibold">
              {changedKeys.length} {changedKeys.length === 1 ? "precio modificado" : "precios modificados"}
            </span>
            {invalidCount > 0 && (
              <span className="ml-2 font-medium text-red-600">
                · {invalidCount} {invalidCount === 1 ? "monto inválido" : "montos inválidos"}
              </span>
            )}
          </p>
          <div className="flex gap-2">
            <Button variant="ghost" onClick={discard} disabled={pending}>
              <Undo2 className="size-4" aria-hidden /> Descartar
            </Button>
            <Button onClick={save} disabled={pending || invalidCount > 0 || changedKeys.length === 0}>
              {pending ? (
                <Loader2 className="size-4 animate-spin" aria-hidden />
              ) : (
                <Save className="size-4" aria-hidden />
              )}
              Guardar cambios
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
