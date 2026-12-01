import type { Metadata } from "next";

import { Checkout } from "@/components/store/checkout-form";

export const metadata: Metadata = {
  title: "Finalizar pedido",
  robots: { index: false },
};

export default function CheckoutPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 pt-8 pb-16">
      <Checkout />
    </div>
  );
}
