import { describe, expect, it } from "vitest";

import { centsToInputValue, currencyDecimals, formatMoney, parseMoneyInput } from "@/lib/money";

// Intl puede usar espacios especiales (NBSP) según el locale: los normalizamos.
const clean = (text: string) => text.replace(/\s/g, " ");

describe("formatMoney", () => {
  it("formatea centavos con la moneda por defecto (USD)", () => {
    expect(clean(formatMoney(1299))).toBe("$12.99");
  });

  it("respeta monedas sin decimales como el peso chileno", () => {
    expect(clean(formatMoney(1299000, { currency: "CLP", locale: "es-CL" }))).toBe("$12.990");
  });

  it("usa el formato por defecto si la configuración es inválida", () => {
    expect(clean(formatMoney(500, { currency: "XXXX", locale: "es-US" }))).toBe("$5.00");
  });
});

describe("currencyDecimals", () => {
  it("detecta los decimales de cada moneda", () => {
    expect(currencyDecimals({ currency: "USD", locale: "es-US" })).toBe(2);
    expect(currencyDecimals({ currency: "CLP", locale: "es-CL" })).toBe(0);
  });
});

describe("parseMoneyInput", () => {
  it("convierte texto con punto o coma decimal a centavos", () => {
    expect(parseMoneyInput("12.99")).toBe(1299);
    expect(parseMoneyInput("12,5")).toBe(1250);
    expect(parseMoneyInput("8")).toBe(800);
    expect(parseMoneyInput(3.5)).toBe(350);
  });

  it("devuelve null para valores vacíos, negativos o inválidos", () => {
    expect(parseMoneyInput("")).toBeNull();
    expect(parseMoneyInput("-5")).toBeNull();
    expect(parseMoneyInput("abc")).toBeNull();
    expect(parseMoneyInput(null)).toBeNull();
  });
});

describe("centsToInputValue", () => {
  it("muestra los decimales que corresponden a la moneda", () => {
    expect(centsToInputValue(1299)).toBe("12.99");
    expect(centsToInputValue(1299000, { currency: "CLP", locale: "es-CL" })).toBe("12990");
  });
});
