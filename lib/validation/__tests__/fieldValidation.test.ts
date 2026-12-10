import {
  validateTiefe,
  validatePh,
  validateBodenart,
  validateMunsell,
  tiefeOrderInvalid,
} from "@/lib/validation/fieldValidation";
import { MUNSELL_DATA } from "@/data/munsellData";

describe("numeric validators", () => {
  it("accept empty input and the 'nb' sentinel", () => {
    expect(validateTiefe("")).toEqual({ valid: true });
    expect(validateTiefe(" NB ")).toEqual({ valid: true, normalized: "nb" });
  });

  it("accept a decimal comma", () => {
    expect(validatePh("5,5").valid).toBe(true);
  });

  it("reject out-of-range, non-integer and non-numeric values", () => {
    expect(validatePh("9.5").valid).toBe(false);
    expect(validateTiefe("12.5").valid).toBe(false);
    expect(validateTiefe("abc").valid).toBe(false);
  });

  it("returns a range suggestion on failure", () => {
    const res = validateTiefe("300");
    expect(res).toMatchObject({
      valid: false,
      suggestion: { kind: "range", min: 0, max: 250, unit: "cm" },
    });
  });
});

describe("validateBodenart", () => {
  it("normalises case to the canonical code", () => {
    expect(validateBodenart("su2")).toEqual({ valid: true, normalized: "Su2" });
  });

  it("accepts bare groups (mapped explicitly in the calculations)", () => {
    expect(validateBodenart("su")).toEqual({ valid: true, normalized: "Su" });
    expect(validateBodenart("Lt")).toEqual({ valid: true, normalized: "Lt" });
  });

  it("rejects unknown codes with a list suggestion", () => {
    expect(validateBodenart("Xx")).toMatchObject({
      valid: false,
      suggestion: { kind: "list" },
    });
  });
});

describe("validateMunsell", () => {
  it("normalises spacing and case", () => {
    expect(validateMunsell("10yr  4/4")).toEqual({
      valid: true,
      normalized: "10YR 4/4",
    });
  });

  // The RIT dataset only has even chromas; soil charts also use 1 and 3.
  it.each(["10YR 4/3", "10YR 3/1", "7.5yr 5/3", "2.5Y 6/1"])(
    "accepts soil-chart chroma 1/3: %s",
    (input) => {
      expect(validateMunsell(input)).toEqual({
        valid: true,
        normalized: input.toUpperCase(),
      });
    },
  );

  it("still rejects other odd chromas and unknown hue/value pages", () => {
    expect(validateMunsell("10YR 4/5").valid).toBe(false);
    expect(validateMunsell("11YR 4/3").valid).toBe(false);
    expect(validateMunsell("10YR 0/1").valid).toBe(false);
  });

  it("rejects malformed notation", () => {
    expect(validateMunsell("braun").valid).toBe(false);
  });

  it("accepts neutral colours of the dataset in canonical form", () => {
    const neutral = MUNSELL_DATA.find((c) => c.munsell.startsWith("N "));
    if (!neutral) return; // dataset without neutrals
    const value = neutral.munsell.slice(2, -1);
    for (const input of [`n${value}/`, `N ${value}/0`, ` N ${value} / `]) {
      expect(validateMunsell(input)).toEqual({
        valid: true,
        normalized: neutral.munsell,
      });
    }
    expect(validateMunsell("N 9.9/").valid).toBe(false);
  });
});

describe("tiefeOrderInvalid", () => {
  it("flags oben ≥ unten only when both parse", () => {
    expect(tiefeOrderInvalid("30", "10")).toBe(true);
    expect(tiefeOrderInvalid("30", "30")).toBe(true);
    expect(tiefeOrderInvalid("0", "30")).toBe(false);
    expect(tiefeOrderInvalid("", "30")).toBe(false);
  });
});

// Cross-module consistency: every code the lookup tables know must also be
// accepted by the form validator, otherwise a calculable Bodenart would be
// shown as invalid while typing.
describe("reference data vs. validator", () => {
  it("accepts every Munsell chip of the RIT dataset", () => {
    const rejected = MUNSELL_DATA.map((c) => c.munsell).filter(
      (m) => !validateMunsell(m).valid,
    );
    expect(rejected).toEqual([]);
  });
});
