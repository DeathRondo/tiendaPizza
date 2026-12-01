import { useId, type ComponentProps, type ReactNode } from "react";

import { cn } from "@/lib/utils";

export const inputStyles =
  "w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 shadow-xs transition-colors placeholder:text-stone-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 focus:outline-none disabled:bg-stone-100 disabled:text-stone-500 aria-invalid:border-red-500 aria-invalid:focus:ring-red-500/20";

type FieldProps = {
  label: ReactNode;
  hint?: ReactNode;
  error?: string;
  optional?: boolean;
  className?: string;
};

/** Etiqueta, ayuda y error comunes a todos los campos. */
function FieldShell({
  id,
  label,
  hint,
  error,
  optional,
  className,
  children,
}: FieldProps & { id: string; children: ReactNode }) {
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 flex items-baseline justify-between text-sm font-medium">
        <span>{label}</span>
        {optional && <span className="text-xs font-normal text-stone-400">Opcional</span>}
      </label>
      {children}
      {hint && !error && (
        <p id={`${id}-hint`} className="mt-1 text-xs text-stone-500">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="mt-1 text-xs font-medium text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}

function useFieldIds(hint: ReactNode, error: string | undefined) {
  const id = useId();
  const describedBy = [hint && !error && `${id}-hint`, error && `${id}-error`]
    .filter(Boolean)
    .join(" ");
  return {
    id,
    aria: {
      "aria-invalid": error ? true : undefined,
      "aria-describedby": describedBy || undefined,
    },
  };
}

export function TextField({
  label,
  hint,
  error,
  optional,
  className,
  ...props
}: FieldProps & Omit<ComponentProps<"input">, "className">) {
  const { id, aria } = useFieldIds(hint, error);
  return (
    <FieldShell {...{ id, label, hint, error, optional, className }}>
      <input id={id} className={inputStyles} {...aria} {...props} />
    </FieldShell>
  );
}

export function TextAreaField({
  label,
  hint,
  error,
  optional,
  className,
  ...props
}: FieldProps & Omit<ComponentProps<"textarea">, "className">) {
  const { id, aria } = useFieldIds(hint, error);
  return (
    <FieldShell {...{ id, label, hint, error, optional, className }}>
      <textarea id={id} rows={3} className={cn(inputStyles, "resize-none")} {...aria} {...props} />
    </FieldShell>
  );
}
