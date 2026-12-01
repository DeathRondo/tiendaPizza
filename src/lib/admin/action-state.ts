import type { ZodError } from "zod";

/** Resultado estándar de las Server Actions del panel (para useActionState). */
export type ActionState = {
  ok?: boolean;
  message?: string;
  error?: string;
  fieldErrors?: Record<string, string>;
};

/** Primer mensaje de error de Zod por campo: { name: "Ingresa un nombre." } */
export function fieldErrorsFromZod(error: ZodError): Record<string, string> {
  const fieldErrors: Record<string, string> = {};
  for (const issue of error.issues) {
    const field = issue.path[0];
    if (typeof field === "string" && !fieldErrors[field]) fieldErrors[field] = issue.message;
  }
  return fieldErrors;
}

export function invalidResult(error: ZodError): ActionState {
  return {
    ok: false,
    error: "Revisa los campos marcados.",
    fieldErrors: fieldErrorsFromZod(error),
  };
}

/** Convierte FormData en un objeto plano; los checkboxes marcados llegan como "on". */
export function formDataToObject(formData: FormData) {
  const data: Record<string, string> = {};
  for (const [key, value] of formData.entries()) {
    if (typeof value === "string" && !key.startsWith("$ACTION")) data[key] = value;
  }
  return data;
}
