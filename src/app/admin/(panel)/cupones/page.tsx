import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";

import { deleteCoupon, setCouponActive } from "@/app/admin/(panel)/cupones/actions";
import { ActionSwitch } from "@/components/admin/action-switch";
import { CouponDialog, type CouponFormData } from "@/components/admin/catalog-dialogs";
import { DeleteButton } from "@/components/admin/delete-button";
import { PageHeader } from "@/components/admin/page-header";
import { EmptyRow, TBody, THead, Table, Td } from "@/components/admin/table";
import { Badge } from "@/components/ui/badge";
import { requireAdmin } from "@/lib/auth/dal";
import { getAdminCoupons } from "@/lib/data/catalog-admin";
import { getStoreSettingsFresh } from "@/lib/data/store";
import { centsToInputValue, formatMoney } from "@/lib/money";
import { dayKeyInTimeZone, isValidTimeZone } from "@/lib/time";

export const metadata: Metadata = { title: "Cupones" };

export default function CouponsPage() {
  return (
    <>
      <PageHeader title="Cupones" description="Códigos de descuento que los clientes ingresan en el checkout." />
      <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-stone-200/70" aria-hidden />}>
        <CouponsTable />
      </Suspense>
    </>
  );
}

async function CouponsTable() {
  await requireAdmin();
  await connection(); // Compara con la fecha actual.
  const [coupons, settings] = await Promise.all([getAdminCoupons(), getStoreSettingsFresh()]);
  const money = { currency: settings.currency, locale: settings.locale };
  const timeZone = isValidTimeZone(settings.timeZone) ? settings.timeZone : "UTC";
  const now = new Date();
  const dateLabel = new Intl.DateTimeFormat("es", { day: "numeric", month: "short", year: "numeric", timeZone });

  const toFormData = (coupon: (typeof coupons)[number]): CouponFormData => ({
    id: coupon.id,
    code: coupon.code,
    description: coupon.description,
    discountType: coupon.discountType,
    valueInput: coupon.discountType === "PERCENTAGE" ? String(coupon.value) : centsToInputValue(coupon.value, money),
    minOrderAmount: coupon.minOrderAmount,
    maxUses: coupon.maxUses,
    startsAt: coupon.startsAt ? dayKeyInTimeZone(coupon.startsAt, timeZone) : "",
    expiresAt: coupon.expiresAt ? dayKeyInTimeZone(coupon.expiresAt, timeZone) : "",
    isActive: coupon.isActive,
  });

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <CouponDialog money={money} />
      </div>
      <Table minWidth={860}>
        <THead columns={["Código", "Descuento", "Pedido mínimo", "Usos", "Vigencia", "Activo", { label: "Acciones", srOnly: true }]} />
        <TBody>
          {coupons.length === 0 && <EmptyRow colSpan={7}>Aún no hay cupones.</EmptyRow>}
          {coupons.map((coupon) => {
            const expired = coupon.expiresAt !== null && coupon.expiresAt < now;
            const upcoming = coupon.startsAt !== null && coupon.startsAt > now;
            const exhausted = coupon.maxUses !== null && coupon.usedCount >= coupon.maxUses;
            return (
              <tr key={coupon.id} className={coupon.isActive ? "" : "text-stone-400"}>
                <Td>
                  <span className="block font-mono font-semibold">{coupon.code}</span>
                  {coupon.description && <span className="text-xs text-stone-500">{coupon.description}</span>}
                </Td>
                <Td className="tabular-nums">
                  {coupon.discountType === "PERCENTAGE" ? `${coupon.value}%` : formatMoney(coupon.value, money)}
                </Td>
                <Td className="tabular-nums">
                  {coupon.minOrderAmount > 0 ? formatMoney(coupon.minOrderAmount, money) : "—"}
                </Td>
                <Td className="tabular-nums">
                  {coupon.usedCount}
                  {coupon.maxUses !== null && ` / ${coupon.maxUses}`}
                  {exhausted && <Badge variant="neutral" className="ml-2">Agotado</Badge>}
                </Td>
                <Td className="text-stone-600">
                  {coupon.startsAt || coupon.expiresAt ? (
                    <>
                      {coupon.startsAt ? dateLabel.format(coupon.startsAt) : "Siempre"} →{" "}
                      {coupon.expiresAt ? dateLabel.format(coupon.expiresAt) : "sin fin"}
                    </>
                  ) : (
                    "Sin vencimiento"
                  )}
                  {expired && <Badge variant="neutral" className="ml-2">Vencido</Badge>}
                  {upcoming && <Badge variant="cheese" className="ml-2">Próximo</Badge>}
                </Td>
                <Td>
                  <ActionSwitch checked={coupon.isActive} action={setCouponActive.bind(null, coupon.id)} label={`Activar ${coupon.code}`} />
                </Td>
                <Td>
                  <div className="flex justify-end gap-1">
                    <CouponDialog coupon={toFormData(coupon)} money={money} />
                    <DeleteButton
                      itemName={coupon.code}
                      action={deleteCoupon.bind(null, coupon.id)}
                      description="Los pedidos que ya lo usaron conservan el código y el descuento aplicado."
                      successMessage="Cupón eliminado"
                    />
                  </div>
                </Td>
              </tr>
            );
          })}
        </TBody>
      </Table>
    </div>
  );
}
