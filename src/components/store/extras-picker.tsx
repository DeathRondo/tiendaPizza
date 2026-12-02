"use client";

import { Check, Plus, Search, X } from "lucide-react";
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";

import { inputStyles } from "@/components/ui/field";
import { cn } from "@/lib/utils";

type Extra = { id: number; name: string; price: number };

/** Para buscar sin importar tildes ni mayúsculas: "Champiñones" → "champinones". */
const normalize = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim();

/**
 * Botón "Agregar extra" que despliega un menú con buscador para elegir los
 * ingredientes extra. Los elegidos se muestran como etiquetas que se pueden quitar.
 */
export function ExtrasPicker({
  extras,
  selectedIds,
  onChange,
  max,
  formatPrice,
}: {
  extras: Extra[];
  selectedIds: number[];
  onChange: (ids: number[]) => void;
  max: number;
  /** Precio del extra ya ajustado al tamaño elegido, con formato de moneda. */
  formatPrice: (extra: Extra) => string;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const panelId = useId();

  const selected = selectedIds
    .map((id) => extras.find((extra) => extra.id === id))
    .filter((extra): extra is Extra => Boolean(extra));
  const results = extras.filter((extra) => normalize(extra.name).includes(normalize(query)));
  const limitReached = selectedIds.length >= max;

  function close({ restoreFocus = false } = {}) {
    setOpen(false);
    setQuery("");
    if (restoreFocus) triggerRef.current?.focus();
  }

  function openPanel() {
    setOpen(true);
    // En pantallas chicas, asegura que el menú quede a la vista.
    requestAnimationFrame(() => panelRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }));
  }

  function toggle(id: number) {
    if (selectedIds.includes(id)) onChange(selectedIds.filter((item) => item !== id));
    else if (!limitReached) onChange([...selectedIds, id]);
  }

  // Cierra el menú al hacer clic fuera de él o al presionar Escape.
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false);
        setQuery("");
      }
    };
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        setQuery("");
        triggerRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  /** Flechas ↑ ↓ para moverse entre el buscador y las opciones. */
  function handlePanelKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    const focusables = [
      ...(panelRef.current?.querySelectorAll<HTMLElement>("input, [data-extra-option]:not(:disabled)") ?? []),
    ];
    const index = focusables.indexOf(document.activeElement as HTMLElement);
    const next = event.key === "ArrowDown" ? index + 1 : index - 1;
    if (next >= 0 && next < focusables.length) {
      event.preventDefault();
      focusables[next].focus();
    }
  }

  return (
    <div ref={containerRef} className="relative">
      {selected.length > 0 && (
        <ul className="mb-3 flex flex-wrap gap-2" aria-label="Extras elegidos">
          {selected.map((extra) => (
            <li
              key={extra.id}
              className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 py-1 pr-1 pl-3 text-sm font-medium text-brand-800 ring-1 ring-brand-200"
            >
              {extra.name}
              <span className="text-brand-700/80 tabular-nums">+{formatPrice(extra)}</span>
              <button
                type="button"
                onClick={() => toggle(extra.id)}
                className="flex size-6 items-center justify-center rounded-full transition-colors hover:bg-brand-100"
                aria-label={`Quitar ${extra.name}`}
              >
                <X className="size-3.5" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}

      <button
        ref={triggerRef}
        type="button"
        onClick={() => (open ? close() : openPanel())}
        aria-expanded={open}
        aria-controls={panelId}
        className={cn(
          "inline-flex items-center gap-2 rounded-xl border-2 border-dashed px-4 py-2.5 text-sm font-semibold transition-colors",
          open
            ? "border-brand-500 bg-brand-50 text-brand-700"
            : "border-stone-300 text-stone-700 hover:border-brand-500 hover:text-brand-700",
        )}
      >
        <Plus className="size-4" aria-hidden />
        Agregar extra
        {selected.length > 0 && (
          <span className="rounded-full bg-stone-900 px-2 py-0.5 text-xs text-white tabular-nums">
            {selected.length}
          </span>
        )}
      </button>

      {open && (
        <div
          ref={panelRef}
          id={panelId}
          role="dialog"
          aria-label="Agregar extras"
          onKeyDown={handlePanelKeyDown}
          className="absolute left-0 z-20 mt-2 w-full max-w-md scroll-mb-28 rounded-2xl border border-stone-200 bg-white p-3 shadow-xl"
        >
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-stone-400"
              aria-hidden
            />
            <input
              ref={searchRef}
              autoFocus
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Buscar ingrediente…"
              aria-label="Buscar extra"
              className={cn(inputStyles, "pr-10 pl-9 [&::-webkit-search-cancel-button]:hidden")}
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  searchRef.current?.focus();
                }}
                className="absolute top-1/2 right-2 flex size-7 -translate-y-1/2 items-center justify-center rounded-full text-stone-400 transition-colors hover:bg-stone-100 hover:text-stone-700"
                aria-label="Borrar búsqueda"
              >
                <X className="size-4" aria-hidden />
              </button>
            )}
          </div>

          <ul className="mt-2 max-h-64 overflow-y-auto overscroll-contain">
            {results.length === 0 && (
              <li className="px-3 py-6 text-center text-sm text-stone-500">
                No encontramos “{query.trim()}”.
              </li>
            )}
            {results.map((extra) => {
              const checked = selectedIds.includes(extra.id);
              const disabled = !checked && limitReached;
              return (
                <li key={extra.id}>
                  <button
                    type="button"
                    data-extra-option
                    aria-pressed={checked}
                    disabled={disabled}
                    onClick={() => toggle(extra.id)}
                    className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition-colors hover:bg-stone-50 focus-visible:bg-stone-100 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <span
                      className={cn(
                        "flex size-5 shrink-0 items-center justify-center rounded-md border transition-colors",
                        checked ? "border-brand-600 bg-brand-600 text-white" : "border-stone-300 bg-white",
                      )}
                      aria-hidden
                    >
                      {checked && <Check className="size-3.5" />}
                    </span>
                    <span className="flex-1 font-medium">{extra.name}</span>
                    <span className="text-stone-600 tabular-nums">+{formatPrice(extra)}</span>
                  </button>
                </li>
              );
            })}
          </ul>

          <div className="mt-2 flex items-center justify-between border-t border-stone-100 pt-3">
            <span className={cn("text-xs", limitReached ? "font-semibold text-brand-700" : "text-stone-500")}>
              {selectedIds.length} de {max} extras{limitReached && " (máximo)"}
            </span>
            <button
              type="button"
              onClick={() => close({ restoreFocus: true })}
              className="rounded-lg bg-stone-900 px-3.5 py-1.5 text-sm font-semibold text-white transition-colors hover:bg-stone-800"
            >
              Listo
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
