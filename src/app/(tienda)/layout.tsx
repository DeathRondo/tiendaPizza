import type { Metadata } from "next";
import { Suspense } from "react";
import { Toaster } from "sonner";

import { CartDrawer } from "@/components/store/cart-drawer";
import { CartHydrator } from "@/components/store/cart-hydrator";
import { MobileCartBar } from "@/components/store/mobile-cart-bar";
import { SiteFooter } from "@/components/store/site-footer";
import { SiteHeader } from "@/components/store/site-header";
import { StoreSettingsProvider } from "@/components/store/store-settings-provider";
import { getStoreSettings } from "@/lib/data/store";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getStoreSettings();
  return {
    title: {
      default: `${settings.storeName} · Pizzas a domicilio`,
      template: `%s · ${settings.storeName}`,
    },
    description:
      settings.tagline ?? "Pide tus pizzas favoritas en línea: elige tamaño, masa e ingredientes.",
  };
}

/** Layout de la tienda pública: anuncio, encabezado, carrito y pie de página. */
export default async function StoreLayout({ children }: LayoutProps<"/">) {
  const settings = await getStoreSettings();

  return (
    <StoreSettingsProvider settings={settings}>
      {settings.announcement && (
        <p className="bg-brand-700 px-4 py-2 text-center text-sm font-medium text-white">
          {settings.announcement}
        </p>
      )}
      <SiteHeader storeName={settings.storeName} />
      <main className="flex-1">{children}</main>
      <SiteFooter settings={settings} />

      <CartDrawer />
      {/* Usa usePathname(): con Cache Components debe ir dentro de <Suspense>. */}
      <Suspense>
        <MobileCartBar />
      </Suspense>
      <CartHydrator />
      <Toaster position="top-center" richColors closeButton />
    </StoreSettingsProvider>
  );
}
