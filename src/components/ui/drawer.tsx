"use client";

import { X } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";

import { cn } from "@/lib/utils";

/**
 * Panel lateral basado en el elemento nativo <dialog>: incluye fondo oscuro,
 * cierre con Escape y foco atrapado dentro del panel sin librerías extra.
 */
export function Drawer({
  open,
  onClose,
  title,
  children,
  footer,
  side = "right",
  className,
}: {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  side?: "left" | "right";
  className?: string;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      document.documentElement.style.overflow = "hidden";
    } else if (!open && dialog.open) {
      dialog.close();
    }
    if (!open) document.documentElement.style.overflow = "";
  }, [open]);

  // Restaura el scroll si el componente se desmonta con el panel abierto.
  useEffect(() => () => void (document.documentElement.style.overflow = ""), []);

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      onClick={(event) => {
        // Clic en el fondo (fuera del panel) cierra el diálogo.
        if (event.target === event.currentTarget) onClose();
      }}
      aria-labelledby="drawer-title"
      className={cn(
        "fixed inset-y-0 m-0 h-dvh max-h-dvh w-full max-w-md bg-white p-0 text-stone-900 shadow-2xl",
        "translate-x-0 transition-[translate,display,overlay] transition-discrete duration-300 ease-out",
        side === "right"
          ? "right-0 left-auto starting:translate-x-full not-open:translate-x-full"
          : "right-auto left-0 starting:-translate-x-full not-open:-translate-x-full",
        "backdrop:bg-stone-950/40 backdrop:backdrop-blur-[2px]",
        className,
      )}
    >
      <div className="flex h-full flex-col">
        <header className="flex items-center justify-between border-b border-stone-200 px-5 py-4">
          <h2 id="drawer-title" className="font-display text-xl font-bold">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="flex size-9 items-center justify-center rounded-full text-stone-500 transition-colors hover:bg-stone-100 hover:text-stone-800"
            aria-label="Cerrar"
          >
            <X className="size-5" />
          </button>
        </header>
        <div className="flex-1 overflow-y-auto">{children}</div>
        {footer && <footer className="border-t border-stone-200 p-5">{footer}</footer>}
      </div>
    </dialog>
  );
}
