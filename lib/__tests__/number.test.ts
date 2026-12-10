import {
  formatDecimal,
  normalizeDecimalText,
  parseDecimal,
} from "@/lib/number";

describe("parseDecimal", () => {
  it("accepts dot and comma decimals and rejects text", () => {
    expect(parseDecimal("5,5")).toBe(5.5);
    expect(parseDecimal(" 1.62 ")).toBe(1.62);
    expect(parseDecimal("-3")).toBe(-3);
    expect(parseDecimal("nb")).toBeNull();
    expect(parseDecimal("")).toBeNull();
  });
});

describe("normalizeDecimalText", () => {
  it("turns a decimal comma into a dot", () => {
    expect(normalizeDecimalText("1,62")).toBe("1.62");
    expect(normalizeDecimalText(" -3,5 ")).toBe("-3.5");
    expect(normalizeDecimalText(",5")).toBe(".5");
  });

  it("leaves dot decimals, integers and non-numbers unchanged", () => {
    expect(normalizeDecimalText("1.62")).toBe("1.62");
    expect(normalizeDecimalText("12")).toBe("12");
    expect(normalizeDecimalText("nb")).toBe("nb");
    expect(normalizeDecimalText("Pd3")).toBe("Pd3");
    expect(normalizeDecimalText("5,5-6,0")).toBe("5,5-6,0");
    expect(normalizeDecimalText("1,2,3")).toBe("1,2,3");
    expect(normalizeDecimalText(null)).toBeNull();
  });

  it("is idempotent", () => {
    const once = normalizeDecimalText("1,62");
    expect(normalizeDecimalText(once)).toBe(once);
  });
});

describe("formatDecimal", () => {
  it("shows a decimal comma for numbers", () => {
    expect(formatDecimal("1.62")).toBe("1,62");
    expect(formatDecimal(5.5)).toBe("5,5");
    expect(formatDecimal("-0.5")).toBe("-0,5");
    expect(formatDecimal("12")).toBe("12");
  });

  it("leaves text and empty values alone", () => {
    expect(formatDecimal("h2")).toBe("h2");
    expect(formatDecimal("unvollständig")).toBe("unvollständig");
    expect(formatDecimal("10YR 4.5/3")).toBe("10YR 4.5/3");
    expect(formatDecimal(null)).toBe("");
    expect(formatDecimal(undefined)).toBe("");
  });
});
