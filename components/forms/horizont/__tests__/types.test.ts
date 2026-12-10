import {
  toHorizontData,
  toHorizontFormDefaults,
} from "@/components/forms/horizont/types";

describe("Horizont row ⇄ form mapping", () => {
  it("stores pH 'nb' as NULL with a flag and restores it on load", () => {
    const values = toHorizontFormDefaults(null);
    values.ph_cacl2 = "nb";
    const data = toHorizontData(values);
    expect(data.ph_cacl2).toBeNull();
    expect(data.nb_fields).toBe('["ph_cacl2"]');
    expect(toHorizontFormDefaults(data).ph_cacl2).toBe("nb");
  });

  it("clears the flag when a number is entered", () => {
    const values = toHorizontFormDefaults({
      ph_cacl2: null,
      nb_fields: '["ph_cacl2"]',
    });
    values.ph_cacl2 = "5,5";
    const data = toHorizontData(values);
    expect(data.ph_cacl2).toBe(5.5);
    expect(data.nb_fields).toBeNull();
    expect(toHorizontFormDefaults(data).ph_cacl2).toBe("5.5");
  });

  it("stores numeric text with a dot decimal, other text unchanged", () => {
    const values = toHorizontFormDefaults(null);
    values.tonanteil = "12,5";
    values.anteil = "7,5";
    values.tiefe_oben = "nb";
    values.notizen = "3,5 cm Steine";
    const data = toHorizontData(values);
    expect(data.tonanteil).toBe("12.5");
    expect(data.anteil).toBe("7.5");
    expect(data.tiefe_oben).toBe("nb");
    expect(data.notizen).toBe("3,5 cm Steine");
    expect(data.horizontname).toBeNull();
  });

  it("round-trips probennummern and has no form field for nb_fields", () => {
    const values = toHorizontFormDefaults({ probennummern: '["P1"]' });
    expect(values.probennummern).toEqual([{ value: "P1" }]);
    expect("nb_fields" in values).toBe(false);
    values.probennummern.push({ value: "" });
    expect(toHorizontData(values).probennummern).toBe('["P1"]');
  });
});
