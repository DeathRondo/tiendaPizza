import Link from "next/link";

import { buttonStyles } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-4 py-24 text-center">
      <p className="text-7xl" aria-hidden>
        🍕
      </p>
      <h1 className="mt-6 font-display text-4xl font-extrabold tracking-tight">
        Esta página no existe
      </h1>
      <p className="mt-3 max-w-md text-stone-600">
        Puede que el enlace esté mal escrito o que el producto ya no esté en el menú.
      </p>
      <Link href="/" className={buttonStyles({ size: "lg", className: "mt-8" })}>
        Volver al menú
      </Link>
    </div>
  );
}
