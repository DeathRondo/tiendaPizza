/**
 * Validación de los formularios del catálogo (productos, categorías, tamaños,
 * masas, ingredientes y cupones).
 */
import { z } from "zod";

import { checkbox, money, optionalMoney, optionalText } from "@/lib/admin/schemas";
import { normalizeCouponCode } from "@/lib/coupons";
import { parseMoneyInput } from "@/lib/money";

/** Id opcional: vacío al crear, número al editar. */
const optionalId = z
  .string()
  .optional()
  .transform((value) => (value ? Number(value) : undefined))
  .pipe(z.number().int().positive().optional());

const name = (max = 60) => z.string().trim().min(2, "Ingresa un nombre.").max(max, `Máximo ${max} caracteres.`);

/** Slug opcional: si viene vacío se genera a partir del nombre. */
const slug = z
  .string()
  .trim()
  .max(80, "Máximo 80 caracteres.")
  .optional()
  .transform((value) => value ?? "")
  .refine((value) => value === "" || /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value), {
    message: "Usa solo minúsculas, números y guiones (ej. cuatro-quesos).",
  });

const sortOrder = z
  .string()
  .optional()
  .transform((value, ctx) => {
    const number = value === undefined || value === "" ? 0 : Number(value);
    if (!Number.isInteger(number) || number < 0 || number > 9999) {
      ctx.addIssue({ code: "custom", message: "Ingresa un número entre 0 y 9999." });
      return z.NEVER;
    }
    return number;
  });

/** Convierte un campo con JSON en un valor y lo valida con el esquema dado. */
const jsonField = <T extends z.ZodType>(schema: T) =>
  z
    .string()
    .optional()
    .transform((value, ctx) => {
      try {
        return JSON.parse(value || "[]") as unknown;
      } catch {
        ctx.addIssue({ code: "custom", message: "Datos inválidos." });
        return z.NEVER;
      }
    })
    .pipe(schema);

// ─── Categorías, tamaños, masas e ingredientes ──────────────────────────────

export const categorySchema = z.object({
  id: optionalId,
  name: name(),
  slug,
  description: optionalText(200),
  sortOrder,
  isActive: checkbox,
});

export const sizeSchema = z.object({
  id: optionalId,
  name: name(40),
  description: optionalText(80),
  extraMultiplier: z.coerce
    .number({ error: "Ingresa un número, ej. 1.5." })
    .min(0.1, "Debe ser al menos 0.1.")
    .max(10, "Debe ser como máximo 10."),
  sortOrder,
  isActive: checkbox,
});

export const crustSchema = z.object({
  id: optionalId,
  name: name(),
  description: optionalText(120),
  price: money(),
  sortOrder,
  isActive: checkbox,
});

export const ingredientSchema = z.object({
  id: optionalId,
  name: name(),
  extraPrice: money(),
  isExtra: checkbox,
  isAvailable: checkbox,
});

// ─── Cupones ────────────────────────────────────────────────────────────────

const dateString = z
  .string()
  .optional()
  .transform((value) => value || null)
  .refine((value) => value === null || /^\d{4}-\d{2}-\d{2}$/.test(value), "Fecha inválida.");

export const couponSchema = z
  .object({
    id: optionalId,
    code: z
      .string()
      .transform(normalizeCouponCode)
      .pipe(
        z
          .string()
          .min(3, "Mínimo 3 caracteres.")
          .max(30, "Máximo 30 caracteres.")
          .regex(/^[A-Z0-9_-]+$/, "Usa solo letras, números, guiones o guiones bajos."),
      ),
    description: optionalText(120),
    discountType: z.enum(["PERCENTAGE", "FIXED"], { error: "Elige el tipo de descuento." }),
    value: z.string().trim(),
    minOrderAmount: money(),
    maxUses: z
      .string()
      .optional()
      .transform((value, ctx) => {
        if (!value) return null;
        const number = Number(value);
        if (!Number.isInteger(number) || number < 1) {
          ctx.addIssue({ code: "custom", message: "Debe ser un número entero mayor a 0." });
          return z.NEVER;
        }
        return number;
      }),
    startsAt: dateString,
    expiresAt: dateString,
    isActive: checkbox,
  })
  .transform((data, ctx) => {
    let value: number | null;
    if (data.discountType === "PERCENTAGE") {
      const percent = Number(data.value);
      value = Number.isInteger(percent) && percent >= 1 && percent <= 100 ? percent : null;
      if (value === null) {
        ctx.addIssue({ code: "custom", path: ["value"], message: "Ingresa un porcentaje entre 1 y 100." });
      }
    } else {
      value = parseMoneyInput(data.value);
      if (!value) {
        ctx.addIssue({ code: "custom", path: ["value"], message: "Ingresa un monto mayor a 0." });
      }
    }
    if (data.startsAt && data.expiresAt && data.expiresAt < data.startsAt) {
      ctx.addIssue({
        code: "custom",
        path: ["expiresAt"],
        message: "La fecha de fin debe ser posterior a la de inicio.",
      });
    }
    if (value === null) return z.NEVER;
    return { ...data, value };
  });

// ─── Productos ──────────────────────────────────────────────────────────────

const imageUrl = z
  .string()
  .trim()
  .max(500)
  .optional()
  .transform((value) => value || null)
  .refine(
    (value) => value === null || /^https?:\/\/\S+$/i.test(value) || /^\/\S+$/.test(value),
    "Ingresa una URL que empiece con https:// (o una ruta /imagen.jpg).",
  );

export const productSchema = z
  .object({
    id: optionalId,
    name: name(80),
    slug,
    description: z.string().trim().max(500, "Máximo 500 caracteres.").optional().transform((v) => v ?? ""),
    categoryId: z.coerce.number({ error: "Elige una categoría." }).int().positive("Elige una categoría."),
    imageUrl,
    pricingMode: z.enum(["single", "sizes"]),
    basePrice: optionalMoney("Ingresa un precio válido."),
    sizes: jsonField(z.array(z.object({ sizeId: z.number().int().positive(), price: z.string() })).max(20)),
    ingredients: jsonField(
      z.array(z.object({ ingredientId: z.number().int().positive(), isRemovable: z.boolean() })).max(40),
    ),
    isCustomizable: checkbox,
    isAvailable: checkbox,
    isFeatured: checkbox,
    isVegetarian: checkbox,
    isSpicy: checkbox,
    sortOrder,
  })
  .transform((data, ctx) => {
    const sizes: { sizeId: number; price: number }[] = [];
    if (data.pricingMode === "sizes") {
      if (data.sizes.length === 0) {
        ctx.addIssue({ code: "custom", path: ["sizes"], message: "Elige al menos un tamaño con su precio." });
      }
      for (const size of data.sizes) {
        const price = parseMoneyInput(size.price);
        if (!price) {
          ctx.addIssue({ code: "custom", path: ["sizes"], message: "Cada tamaño elegido necesita un precio mayor a 0." });
          break;
        }
        sizes.push({ sizeId: size.sizeId, price });
      }
    } else if (!data.basePrice) {
      ctx.addIssue({ code: "custom", path: ["basePrice"], message: "Ingresa el precio del producto." });
    }

    const ingredientIds = data.ingredients.map((item) => item.ingredientId);
    if (new Set(ingredientIds).size !== ingredientIds.length) {
      ctx.addIssue({ code: "custom", path: ["ingredients"], message: "Hay ingredientes repetidos." });
    }

    return {
      ...data,
      basePrice: data.pricingMode === "single" ? (data.basePrice ?? 0) : 0,
      sizes,
    };
  });

export type ProductInput = z.output<typeof productSchema>;
