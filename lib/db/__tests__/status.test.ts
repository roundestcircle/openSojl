import type { HorizontData } from "@/lib/db/horizontQueries";
import {
  HORIZONT_REQUIRED_FOR_VOLLSTAENDIG,
  aufnahmeCloseWarnings,
  aufnahmeUserDataChanged,
  horizontStatus,
  horizontUserDataChanged,
  standortStatus,
  STANDORT_REQUIRED_FOR_VOLLSTAENDIG,
} from "@/lib/db/status";
import { parseNbFields, serializeNbFields } from "@/lib/db/nbFields";

/** A Horizont with every required field filled. */
function completeHorizont(): Partial<HorizontData> {
  const h: Record<string, unknown> = {};
  for (const c of HORIZONT_REQUIRED_FOR_VOLLSTAENDIG) h[c] = "x";
  h.ph_cacl2 = 5.5;
  return h as Partial<HorizontData>;
}

describe("nb_fields", () => {
  it("serialises sorted and unique, null when empty", () => {
    expect(serializeNbFields(["ph_cacl2", "a", "a"])).toBe('["a","ph_cacl2"]');
    expect(serializeNbFields([])).toBeNull();
  });

  it("parses tolerantly", () => {
    expect([...parseNbFields('["ph_cacl2"]')]).toEqual(["ph_cacl2"]);
    expect(parseNbFields(null).size).toBe(0);
    expect(parseNbFields("kaputt").size).toBe(0);
    expect(parseNbFields('{"a":1}').size).toBe(0);
    expect([...parseNbFields('["a", 3]')]).toEqual(["a"]);
  });
});

describe("horizontStatus", () => {
  it("is vollstaendig when every required field is filled", () => {
    expect(horizontStatus(completeHorizont())).toBe("vollstaendig");
  });

  it("counts a pH marked nb as filled", () => {
    const h = { ...completeHorizont(), ph_cacl2: null };
    expect(horizontStatus(h)).toBe("angefangen");
    expect(horizontStatus({ ...h, nb_fields: '["ph_cacl2"]' })).toBe(
      "vollstaendig",
    );
  });

  it("is leer without user input", () => {
    expect(horizontStatus({})).toBe("leer");
    expect(horizontStatus({ probennummern: "[]" })).toBe("leer");
  });

  it("is angefangen when only a field marked nb is set", () => {
    expect(horizontStatus({ nb_fields: '["ph_cacl2"]' })).toBe("angefangen");
  });
});

describe("standortStatus", () => {
  const complete = () => {
    const a: Record<string, unknown> = { gps_lat: 51, utm_easting: 1 };
    for (const c of STANDORT_REQUIRED_FOR_VOLLSTAENDIG) a[c] = "x";
    return a as Parameters<typeof standortStatus>[0];
  };

  it("derives leer / begonnen / abgeschlossen", () => {
    const empty = {} as Parameters<typeof standortStatus>[0];
    expect(standortStatus(empty)).toBe("leer");
    expect(standortStatus({ ...empty, gps_lat: 51 })).toBe("begonnen");
    expect(standortStatus(complete())).toBe("abgeschlossen");
    expect(
      standortStatus({ ...complete(), gps_lat: null, utm_easting: null }),
    ).toBe("begonnen");
  });

  it("counts a numeric field marked nb as filled", () => {
    const a = { ...complete(), m_ue_nn: null };
    expect(standortStatus(a)).toBe("begonnen");
    expect(standortStatus({ ...a, nb_fields: '["m_ue_nn"]' })).toBe(
      "abgeschlossen",
    );
  });
});

describe("user data change detection", () => {
  it("ignores empty-value spellings", () => {
    const before = { horizontname: "Ah", ph_cacl2: 5.5, probennummern: null };
    expect(
      horizontUserDataChanged(before, {
        horizontname: "Ah",
        ph_cacl2: 5.5,
        probennummern: "[]",
      }),
    ).toBe(false);
  });

  it("detects changed Horizont input and nb flags", () => {
    const before = { horizontname: "Ah", ph_cacl2: 5.5 };
    expect(horizontUserDataChanged(before, { ...before, ph_cacl2: 6 })).toBe(
      true,
    );
    expect(
      horizontUserDataChanged(
        { ph_cacl2: null },
        { ph_cacl2: null, nb_fields: '["ph_cacl2"]' },
      ),
    ).toBe(true);
  });

  it("detects changed Standortdaten, including Gründigkeit", () => {
    const before = { bodentyp: "Braunerde", grundigkeit: null, m_ue_nn: 350 };
    expect(aufnahmeUserDataChanged(before, { ...before })).toBe(false);
    expect(
      aufnahmeUserDataChanged(before, { ...before, grundigkeit: 80 }),
    ).toBe(true);
    expect(aufnahmeUserDataChanged(before, { ...before, m_ue_nn: 351 })).toBe(
      true,
    );
  });
});

describe("aufnahmeCloseWarnings", () => {
  it("is empty when everything is complete", () => {
    expect(
      aufnahmeCloseWarnings("abgeschlossen", [{ status: "vollstaendig" }]),
    ).toEqual([]);
  });

  it("lists incomplete Standortdaten and Horizonte", () => {
    expect(
      aufnahmeCloseWarnings("begonnen", [
        { status: "vollstaendig" },
        { status: "angefangen" },
        { status: "leer" },
      ]),
    ).toEqual([
      "Standortdaten sind unvollständig.",
      "2 von 3 Horizonten unvollständig.",
    ]);
  });

  it("warns when there are no Horizonte", () => {
    expect(aufnahmeCloseWarnings("abgeschlossen", [])).toEqual([
      "Es gibt keine Horizonte.",
    ]);
  });
});
