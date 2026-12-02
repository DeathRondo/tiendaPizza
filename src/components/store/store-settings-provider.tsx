"use client";

import { createContext, use, useCallback, type ReactNode } from "react";

import type { StoreSettingsData } from "@/lib/data/store";
import { formatMoney } from "@/lib/money";

const StoreSettingsContext = createContext<StoreSettingsData | null>(null);

/** Comparte la configuración pública de la tienda con los componentes cliente. */
export function StoreSettingsProvider({
  settings,
  children,
}: {
  settings: StoreSettingsData;
  children: ReactNode;
}) {
  return <StoreSettingsContext value={settings}>{children}</StoreSettingsContext>;
}

export function useStoreSettings() {
  const settings = use(StoreSettingsContext);
  if (!settings) {
    throw new Error("useStoreSettings debe usarse dentro de <StoreSettingsProvider>");
  }
  return settings;
}

/** Devuelve una función para formatear centavos con la moneda de la tienda. */
export function useFormatMoney() {
  const { currency, locale } = useStoreSettings();
  return useCallback((cents: number) => formatMoney(cents, { currency, locale }), [currency, locale]);
}
