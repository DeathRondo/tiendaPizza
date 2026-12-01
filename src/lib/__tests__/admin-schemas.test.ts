import { describe, expect, it } from "vitest";

import { formDataToObject } from "@/lib/admin/action-state";
import { buildSalesChartData, niceStep } from "@/lib/admin/sales-axis";
import {
  changePasswordSchema,
  createUserSchema,
  settingsSchema,
  updateUserSchema,
} from "@/lib/admin/schemas";

const validSettings = {
  storeName: "Horno de Piedra",
  currency: "USD",
  timeZone: "America/Lima",
  deliveryEnabled: "on",
  deliveryFee: "2.50",
  freeDeliveryThreshold: "",
  minOrderAmount: "8",
  estimatedDeliveryMinutes: "40",
  estimatedPickupMinutes: "20",
  acceptCash: "on",
};

describe("settingsSchema", () => {
  it("convierte checkboxes, montos y números del formulario", () => {
    const result = settingsSchema.parse(validSettings);
    expect(result).toMatchObject({
      deliveryEnabled: true,
      pickupEnabled: false,
      isOpen: false,
      deliveryFee: 250,
      freeDeliveryThreshold: null,
      minOrderAmount: 800,
      estimatedDeliveryMinutes: 40,
      acceptCash: true,
      acceptTransfer: false,
      tagline: null,
      email: null,
    });
  });

  it("exige al menos una forma de entrega y un método de pago", () => {
    const result = settingsSchema.safeParse({ ...validSettings, deliveryEnabled: undefined, acceptCash: undefined });
    expect(result.success).toBe(false);
    const fields = result.error?.issues.map((issue) => issue.path[0]);
    expect(fields).toContain("pickupEnabled");
    expect(fields).toContain("acceptCash");
  });

  it("pide los datos bancarios si se aceptan transferencias", () => {
    const result = settingsSchema.safeParse({ ...validSettings, acceptTransfer: "on" });
    expect(result.error?.issues[0]?.path).toEqual(["transferDetails"]);
  });

  it("rechaza montos, zonas horarias y monedas inválidos", () => {
    expect(settingsSchema.safeParse({ ...validSettings, deliveryFee: "-1" }).success).toBe(false);
    expect(settingsSchema.safeParse({ ...validSettings, timeZone: "Luna/Base" }).success).toBe(false);
    expect(settingsSchema.safeParse({ ...validSettings, currency: "BTC" }).success).toBe(false);
  });
});

describe("usuarios", () => {
  it("valida la creación y normaliza el correo", () => {
    const result = createUserSchema.parse({
      name: "Ana",
      email: "Ana@Example.COM",
      password: "segura123",
      role: "STAFF",
    });
    expect(result.email).toBe("ana@example.com");
    expect(
      createUserSchema.safeParse({ name: "Ana", email: "ana@example.com", password: "corta", role: "STAFF" })
        .success,
    ).toBe(false);
  });

  it("interpreta el checkbox de cuenta activa", () => {
    expect(updateUserSchema.parse({ id: "3", name: "Ana", role: "ADMIN" }).isActive).toBe(false);
    expect(updateUserSchema.parse({ id: "3", name: "Ana", role: "ADMIN", isActive: "on" }).isActive).toBe(true);
  });

  it("exige que la nueva contraseña coincida con la confirmación", () => {
    const result = changePasswordSchema.safeParse({
      currentPassword: "actual123",
      newPassword: "nueva12345",
      confirmPassword: "otra12345",
    });
    expect(result.error?.issues[0]?.path).toEqual(["confirmPassword"]);
  });
});

describe("formDataToObject", () => {
  it("ignora los campos internos de Next.js", () => {
    const formData = new FormData();
    formData.set("name", "Ana");
    formData.set("$ACTION_ID_abc", "");
    expect(formDataToObject(formData)).toEqual({ name: "Ana" });
  });
});

describe("eje del gráfico de ventas", () => {
  it("elige pasos redondos", () => {
    expect(niceStep(93, 4)).toBe(25);
    expect(niceStep(380, 4)).toBe(100);
    expect(niceStep(7, 4)).toBe(2);
  });

  it("formatea los textos en el servidor y cubre el máximo", () => {
    const data = buildSalesChartData(
      [
        { key: "2026-12-01", label: "lun 1", total: 9350, orders: 3 },
        { key: "2026-12-02", label: "mar 2", total: 0, orders: 0 },
      ],
      { currency: "USD", locale: "es-US" },
    );
    expect(data.top).toBe(100);
    expect(data.ticks.map((tick) => tick.value)).toEqual([0, 25, 50, 75, 100]);
    expect(data.days[0].totalLabel.replace(/\s/g, " ")).toBe("$93.50");
  });

  it("funciona sin ventas", () => {
    const data = buildSalesChartData([{ key: "d", label: "lun", total: 0, orders: 0 }], {
      currency: "USD",
      locale: "es-US",
    });
    expect(data.top).toBe(1);
    expect(data.ticks.length).toBe(2);
  });
});
