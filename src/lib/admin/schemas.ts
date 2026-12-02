/**
 * Validación (Zod) de los formularios del panel. Los formularios envían texto,
 * así que aquí también se convierten checkboxes, números y montos.
 */
import { z } from "zod";

import { MIN_PASSWORD_LENGTH } from "@/lib/admin/constants";
import { CURRENCY_OPTIONS, parseMoneyInput } from "@/lib/money";
import { isValidTimeZone } from "@/lib/time";

// ─── Ayudantes ──────────────────────────────────────────────────────────────

/** Texto opcional: "" → null */
export const optionalText = (max: number, message = `Máximo ${max} caracteres.`) =>
  z
    .string()
    .trim()
    .max(max, message)
    .optional()
    .transform((value) => (value ? value : null));

/** Checkbox de formulario: "on" / "true" → true; ausente → false */
export const checkbox = z
  .union([z.string(), z.boolean()])
  .optional()
  .transform((value) => value === true || value === "on" || value === "true");

/** Monto obligatorio en el formato del input ("12.50") → centavos */
export const money = (message = "Ingresa un monto válido.") =>
  z
    .string()
    .trim()
    .transform((value, ctx) => {
      const cents = parseMoneyInput(value === "" ? "0" : value);
      if (cents === null) {
        ctx.addIssue({ code: "custom", message });
        return z.NEVER;
      }
      return cents;
    });

/** Monto opcional: "" → null */
export const optionalMoney = (message = "Ingresa un monto válido.") =>
  z
    .string()
    .trim()
    .optional()
    .transform((value, ctx) => {
      if (!value) return null;
      const cents = parseMoneyInput(value);
      if (cents === null) {
        ctx.addIssue({ code: "custom", message });
        return z.NEVER;
      }
      return cents;
    });

export const integer = (min: number, max: number, message: string) =>
  z.coerce.number({ error: message }).int(message).min(min, message).max(max, message);

// ─── Configuración de la tienda ─────────────────────────────────────────────

const currencyCodes = CURRENCY_OPTIONS.map((option) => option.currency) as [string, ...string[]];

export const settingsSchema = z
  .object({
    storeName: z.string().trim().min(2, "Ingresa el nombre de la tienda.").max(60),
    tagline: optionalText(160),
    announcement: optionalText(160),
    phone: optionalText(30),
    whatsapp: optionalText(30),
    email: z
      .union([z.literal(""), z.email("Ingresa un correo válido.")])
      .optional()
      .transform((value) => (value ? value.toLowerCase() : null)),
    address: optionalText(200),
    openingHours: optionalText(120),
    currency: z.enum(currencyCodes, { error: "Elige una moneda." }),
    timeZone: z.string().refine(isValidTimeZone, "Elige una zona horaria válida."),
    isOpen: checkbox,
    crustSelectionEnabled: checkbox,
    deliveryEnabled: checkbox,
    pickupEnabled: checkbox,
    deliveryFee: money(),
    freeDeliveryThreshold: optionalMoney(),
    minOrderAmount: money(),
    estimatedDeliveryMinutes: integer(5, 240, "Entre 5 y 240 minutos."),
    estimatedPickupMinutes: integer(5, 240, "Entre 5 y 240 minutos."),
    acceptCash: checkbox,
    acceptCard: checkbox,
    acceptTransfer: checkbox,
    transferDetails: optionalText(300),
  })
  .superRefine((data, ctx) => {
    if (!data.deliveryEnabled && !data.pickupEnabled) {
      ctx.addIssue({
        code: "custom",
        path: ["pickupEnabled"],
        message: "Activa al menos una forma de entrega.",
      });
    }
    if (!data.acceptCash && !data.acceptCard && !data.acceptTransfer) {
      ctx.addIssue({
        code: "custom",
        path: ["acceptCash"],
        message: "Activa al menos un método de pago.",
      });
    }
    if (data.acceptTransfer && !data.transferDetails) {
      ctx.addIssue({
        code: "custom",
        path: ["transferDetails"],
        message: "Indica los datos para transferir.",
      });
    }
  });

// ─── Usuarios ───────────────────────────────────────────────────────────────

const password = z
  .string()
  .min(MIN_PASSWORD_LENGTH, `La contraseña debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres.`)
  .max(100, "La contraseña es demasiado larga.");

const role = z.enum(["ADMIN", "STAFF"], { error: "Elige un rol." });

export const createUserSchema = z.object({
  name: z.string().trim().min(2, "Ingresa el nombre.").max(60),
  email: z.email("Ingresa un correo válido.").transform((value) => value.toLowerCase()),
  password,
  role,
});

export const updateUserSchema = z.object({
  id: z.coerce.number().int().positive(),
  name: z.string().trim().min(2, "Ingresa el nombre.").max(60),
  role,
  isActive: checkbox,
});

export const resetPasswordSchema = z.object({
  id: z.coerce.number().int().positive(),
  password,
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Ingresa tu contraseña actual."),
    newPassword: password,
    confirmPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "Las contraseñas no coinciden.",
  });
