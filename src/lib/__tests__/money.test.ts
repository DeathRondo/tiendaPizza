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

  it("entiende los separadores de miles (ej. precios en pesos chilenos)", () => {
    expect(parseMoneyInput("12.990")).toBe(1299000);
    expect(parseMoneyInput("1.234.567")).toBe(123456700);
    expect(parseMoneyInput("1,500")).toBe(150000);
    expect(parseMoneyInput(" 20 000 ")).toBe(2000000);
  });

  it("entiende miles y decimales juntos", () => {
    expect(parseMoneyInput("1.234,56")).toBe(123456);
    expect(parseMoneyInput("1,234.56")).toBe(123456);
    expect(parseMoneyInput("12.990,5")).toBe(1299050);
  });

  it("sigue leyendo como decimales lo que no son grupos de 3 dígitos", () => {
    expect(parseMoneyInput("0.500")).toBe(50);
    expect(parseMoneyInput("12.9")).toBe(1290);
    expect(parseMoneyInput("1500.00")).toBe(150000);
  });

  it("rechaza separadores mezclados o mal ubicados", () => {
    expect(parseMoneyInput("1.234.56")).toBeNull();
    expect(parseMoneyInput("1.234,567.89")).toBeNull();
    expect(parseMoneyInput("12..5")).toBeNull();
  });

  it("devuelve null para valores vacíos, negativos o inválidos", () => {
    expect(parseMoneyInput("")).toBeNull();
    expect(parseMoneyInput(-3)).toBeNull();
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
