import { describe, expect, it } from "vitest";

import { canTransition, getNextStatus, getStatusFlow, isFinalStatus } from "@/lib/order-status";

describe("flujo de estados", () => {
  it("usa 'En camino' para envíos y 'Listo para retirar' para retiro en local", () => {
    expect(getStatusFlow("DELIVERY")).toContain("OUT_FOR_DELIVERY");
    expect(getStatusFlow("DELIVERY")).not.toContain("READY");
    expect(getStatusFlow("PICKUP")).toContain("READY");
    expect(getStatusFlow("PICKUP")).not.toContain("OUT_FOR_DELIVERY");
  });

  it("calcula el siguiente estado", () => {
    expect(getNextStatus("DELIVERY", "PENDING")).toBe("CONFIRMED");
    expect(getNextStatus("DELIVERY", "PREPARING")).toBe("OUT_FOR_DELIVERY");
    expect(getNextStatus("PICKUP", "PREPARING")).toBe("READY");
    expect(getNextStatus("PICKUP", "DELIVERED")).toBeNull();
    expect(getNextStatus("PICKUP", "CANCELLED")).toBeNull();
  });

  it("solo permite avanzar o cancelar pedidos no finalizados", () => {
    expect(canTransition("DELIVERY", "PENDING", "PREPARING")).toBe(true);
    expect(canTransition("DELIVERY", "PREPARING", "PENDING")).toBe(false);
    expect(canTransition("DELIVERY", "PREPARING", "CANCELLED")).toBe(true);
    expect(canTransition("DELIVERY", "DELIVERED", "CANCELLED")).toBe(false);
    expect(canTransition("PICKUP", "PREPARING", "OUT_FOR_DELIVERY")).toBe(false);
  });

  it("identifica estados finales", () => {
    expect(isFinalStatus("DELIVERED")).toBe(true);
    expect(isFinalStatus("CANCELLED")).toBe(true);
    expect(isFinalStatus("PREPARING")).toBe(false);
  });
});
