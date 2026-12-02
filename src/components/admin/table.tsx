import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/** Tabla estándar del panel (con desplazamiento horizontal en pantallas chicas). */
export function Table({ minWidth = 720, children }: { minWidth?: number; children: ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-stone-200 bg-white shadow-xs">
      <table className="w-full text-left text-sm" style={{ minWidth }}>
        {children}
      </table>
    </div>
  );
}

export function THead({ columns }: { columns: (string | { label: string; className?: string; srOnly?: boolean })[] }) {
  return (
    <thead className="border-b border-stone-200 bg-stone-50 text-xs font-semibold tracking-wide text-stone-500 uppercase">
      <tr>
        {columns.map((column, index) => {
          const { label, className, srOnly } = typeof column === "string" ? { label: column } : column;
          return (
            <th key={index} scope="col" className={cn("px-4 py-3", className)}>
              {srOnly ? <span className="sr-only">{label}</span> : label}
            </th>
          );
        })}
      </tr>
    </thead>
  );
}

export function TBody({ children }: { children: ReactNode }) {
  return <tbody className="divide-y divide-stone-100">{children}</tbody>;
}

export function Td({ className, children }: { className?: string; children: ReactNode }) {
  return <td className={cn("px-4 py-3 align-middle", className)}>{children}</td>;
}

export function EmptyRow({ colSpan, children }: { colSpan: number; children: ReactNode }) {
  return (
    <tr>
      <td colSpan={colSpan} className="px-4 py-10 text-center text-stone-500">
        {children}
      </td>
    </tr>
  );
}
