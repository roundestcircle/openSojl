import { aufnahmeTitle, count, defaultAufnahmeName } from "@/lib/text";

describe("count", () => {
  it("uses the singular only for exactly one", () => {
    expect(count(1, "Horizont", "Horizonte")).toBe("1 Horizont");
    expect(count(0, "Horizont", "Horizonte")).toBe("0 Horizonte");
    expect(count(3, "Aufnahme ist", "Aufnahmen sind")).toBe("3 Aufnahmen sind");
  });
});

describe("aufnahmeTitle", () => {
  it("shows the name alone", () => {
    expect(aufnahmeTitle({ id: 17, nummer: 3, name: "WP12" })).toBe("WP12");
  });

  it("falls back to 'Aufnahme <nummer>', then the id", () => {
    expect(aufnahmeTitle({ id: 17, nummer: 2, name: null })).toBe("Aufnahme 2");
    expect(aufnahmeTitle({ id: 17, nummer: 2, name: "  " })).toBe("Aufnahme 2");
    expect(aufnahmeTitle({ id: 17, nummer: null, name: null })).toBe(
      "Aufnahme 17",
    );
  });

  it("matches the default name", () => {
    expect(defaultAufnahmeName(4)).toBe("Aufnahme 4");
  });
});
