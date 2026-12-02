"use server";

import { refresh } from "next/cache";

import { formDataToObject, invalidResult, type ActionState } from "@/lib/admin/action-state";
import { couponSchema } from "@/lib/admin/catalog-schemas";
import { requireAdmin } from "@/lib/auth/dal";
import { isUniqueViolation } from "@/lib/data/catalog-admin";
import { getStoreSettingsFresh } from "@/lib/data/store";
import { prisma } from "@/lib/db";
import { addDaysInTimeZone, isValidTimeZone, startOfDayInTimeZone } from "@/lib/time";

type Result = { ok: boolean; error?: string };

/** "2026-12-31" → instante en que empieza ese día en la zona horaria de la tienda. */
function dayStart(date: string, timeZone: string) {
  const [year, month, day] = date.split("-").map(Number);
  return startOfDayInTimeZone(new Date(Date.UTC(year, month - 1, day, 12)), timeZone);
}

export async function saveCoupon(_previous: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const parsed = couponSchema.safeParse(formDataToObject(formData));
  if (!parsed.success) return invalidResult(parsed.error);

  const { id, startsAt, expiresAt, ...data } = parsed.data;
  const settings = await getStoreSettingsFresh();
  const timeZone = isValidTimeZone(settings.timeZone) ? settings.timeZone : "UTC";

  const values = {
    ...data,
    startsAt: startsAt ? dayStart(startsAt, timeZone) : null,
    // Vence al terminar el día indicado (inicio del día siguiente - 1 ms).
    expiresAt: expiresAt
      ? new Date(addDaysInTimeZone(dayStart(expiresAt, timeZone), 1, timeZone).getTime() - 1)
      : null,
  };

  try {
    if (id) await prisma.coupon.update({ where: { id }, data: values });
    else await prisma.coupon.create({ data: values });
  } catch (error) {
    if (isUniqueViolation(error)) {
      return { ok: false, error: "Revisa los campos marcados.", fieldErrors: { code: "Ya existe un cupón con ese código." } };
    }
    throw error;
  }

  refresh();
  return { ok: true, message: id ? "Cupón actualizado" : "Cupón creado" };
}

export async function setCouponActive(id: number, isActive: boolean): Promise<Result> {
  await requireAdmin();
  await prisma.coupon.update({ where: { id }, data: { isActive: Boolean(isActive) } });
  refresh();
  return { ok: true };
}

/** Los pedidos que lo usaron conservan el código y el descuento aplicado. */
export async function deleteCoupon(id: number): Promise<Result> {
  await requireAdmin();
  await prisma.coupon.delete({ where: { id } });
  refresh();
  return { ok: true };
}
