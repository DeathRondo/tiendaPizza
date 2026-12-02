import type { Metadata, Viewport } from "next";

// Tipografías servidas desde node_modules (no requieren conexión a Google Fonts al compilar).
import "@fontsource-variable/inter";
import "@fontsource-variable/bricolage-grotesque";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Tienda de Pizzas",
    template: "%s · Tienda de Pizzas",
  },
  description: "Pide tus pizzas favoritas en línea: elige tamaño, masa e ingredientes.",
};

export const viewport: Viewport = {
  themeColor: "#e94b2c",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className="h-full">
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
