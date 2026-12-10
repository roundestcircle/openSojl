import {
  ciede2000,
  labToMunsell,
  linearRgbToMunsell,
  POOR_MATCH_DELTA_E00,
} from "@/lib/color/munsellLookup";
import {
  GREY_CARD_LINEAR,
  srgbToLinear,
  whiteBalance,
} from "@/lib/color/colorMath";
import { MUNSELL_DATA } from "@/data/munsellData";

describe("ciede2000", () => {
  // Reference pairs from Sharma, Wu & Dalal (2005), "The CIEDE2000
  // color-difference formula: implementation notes, supplementary test data
  // and mathematical observations", Table 1.
  it.each([
    [[50, 2.6772, -79.7751], [50, 0, -82.7485], 2.0425],
    [[50, 3.1571, -77.2803], [50, 0, -82.7485], 2.8615],
    [[50, 2.8361, -74.02], [50, 0, -82.7485], 3.4412],
    [[50, 0, 0], [50, -1, 2], 2.3669],
    // Hue-angle discontinuity around a' = 0 / b' = 0.
    [[50, 2.49, -0.001], [50, -2.49, 0.0009], 7.1792],
    [[50, 2.49, -0.001], [50, -2.49, 0.0011], 7.2195],
    [[50, -0.001, 2.49], [50, 0.0009, -2.49], 4.8045],
    [[50, -0.001, 2.49], [50, 0.0011, -2.49], 4.7461],
    [[50, 2.5, 0], [73, 25, -18], 27.1492],
    [[50, 2.5, 0], [61, -5, 29], 22.8977],
    [[60.2574, -34.0099, 36.2677], [60.4626, -34.1751, 39.4387], 1.2644],
  ])("%j vs %j → ΔE00 %f", ([L1, a1, b1], [L2, a2, b2], expected) => {
    const lab1 = { L: L1, a: a1, b: b1 };
    const lab2 = { L: L2, a: a2, b: b2 };
    expect(ciede2000(lab1, lab2)).toBeCloseTo(expected, 3);
    // Symmetric.
    expect(ciede2000(lab2, lab1)).toBeCloseTo(expected, 3);
  });
});

describe("labToMunsell", () => {
  // Every 50th chip keeps the test fast while covering all hue families.
  const sample = MUNSELL_DATA.filter((_, i) => i % 50 === 0);

  it.each(sample.map((c) => [c.munsell, c]))(
    "maps a slightly shifted Lab of %s back to that chip",
    (_name, chip) => {
      // A small offset (well below the spacing between chips) must not move
      // the match to a neighbour, and the reported distance must reflect it.
      const shifted = {
        L: chip.lab.L + 0.3,
        a: chip.lab.a - 0.2,
        b: chip.lab.b + 0.2,
      };
      const res = labToMunsell(shifted);
      expect(res.munsell).toBe(chip.munsell);
      expect(res.distance).toBeCloseTo(ciede2000(shifted, chip.lab), 10);
      expect(res.distance).toBeGreaterThan(0);
      expect(res.distance).toBeLessThan(1);
    },
  );

  it("flags a colour outside the chip range as a poor match", () => {
    // Pure black is darker than the darkest chip (Value 1).
    const res = linearRgbToMunsell({ r: 0, g: 0, b: 0 });
    expect(res.distance).toBeGreaterThan(POOR_MATCH_DELTA_E00);
  });
});

describe("linearRgbToMunsell", () => {
  // Chips with a display channel at 0 or 255 lie (partly) outside sRGB; their
  // stored r,g,b are clipped and cannot round-trip.
  const inSrgb = MUNSELL_DATA.filter((c) =>
    [c.r, c.g, c.b].every((v) => v > 0 && v < 255),
  );

  it.each(inSrgb.filter((_, i) => i % 25 === 0).map((c) => [c.munsell, c]))(
    "finds %s (or an adjacent chip) from its 8-bit sRGB display value",
    (_name, chip) => {
      // The stored r,g,b are rounded to 8 bit, so the match may land on a
      // neighbouring chip — but it must stay perceptually very close.
      const res = linearRgbToMunsell({
        r: srgbToLinear(chip.r / 255),
        g: srgbToLinear(chip.g / 255),
        b: srgbToLinear(chip.b / 255),
      });
      expect(res.distance).toBeLessThan(1);
    },
  );
});

describe("reference set", () => {
  const SOIL_HUES = ["10R", "2.5YR", "5YR", "7.5YR", "10YR", "2.5Y", "5Y"];
  const GLEY_HUES = ["10Y", "5GY", "10GY", "5G", "10G", "5BG", "10BG", "5B"];
  const ALLOWED_HUES = new Set([...SOIL_HUES, ...GLEY_HUES, "10B", "5PB"]);
  const CHIP_RE = /^(\S+) (\d+(?:\.5)?)\/(\d*)$/;

  it("contains only soil-chart and Gley hues with chart values/chromas", () => {
    for (const { munsell } of MUNSELL_DATA) {
      const m = munsell.match(CHIP_RE);
      expect(m).not.toBeNull();
      const [, hue, value, chroma] = m!;
      expect(["2", "2.5", "3", "4", "5", "6", "7", "8"]).toContain(value);
      if (hue === "N") {
        expect(chroma).toBe("");
      } else {
        expect(ALLOWED_HUES).toContain(hue);
        expect(["1", "2", "3", "4", "6", "8"]).toContain(chroma);
      }
    }
  });

  it("has unique notations and neutrals N 2/ … N 8/ incl. N 2.5/", () => {
    const names = MUNSELL_DATA.map((c) => c.munsell);
    expect(new Set(names).size).toBe(names.length);
    expect(names.filter((n) => n.startsWith("N "))).toEqual([
      "N 2/",
      "N 2.5/",
      "N 3/",
      "N 4/",
      "N 5/",
      "N 6/",
      "N 7/",
      "N 8/",
    ]);
  });

  it("stores neutrals as achromatic Lab", () => {
    for (const c of MUNSELL_DATA.filter((e) => e.munsell.startsWith("N "))) {
      expect(Math.abs(c.lab.a)).toBeLessThan(0.01);
      expect(Math.abs(c.lab.b)).toBeLessThan(0.01);
    }
  });
});

describe("matching real chips", () => {
  // Linear sRGB (D65) of renotation chips, computed independently of
  // munsellData.ts with colour-science: munsell_colour_to_xyY (illuminant C,
  // ASTM D1535 Y) → Bradford C → D65 → linear sRGB.
  it.each([
    ["10YR 4/3", { r: 0.17265, g: 0.10713, b: 0.05261 }],
    ["10YR 2/1", { r: 0.03834, g: 0.02899, b: 0.02224 }],
    ["10YR 2.5/2", { r: 0.06486, g: 0.04129, b: 0.02354 }],
    ["7.5YR 5/6", { r: 0.35468, g: 0.15923, b: 0.04901 }],
    ["2.5Y 6/2", { r: 0.3442, g: 0.28798, b: 0.19619 }],
    ["10R 3/6", { r: 0.17239, g: 0.03561, b: 0.02205 }],
    ["5GY 6/1", { r: 0.28412, g: 0.3009, b: 0.24498 }],
    ["5B 5/1", { r: 0.16567, g: 0.19903, b: 0.21018 }],
    ["N 5/", { r: 0.19272, g: 0.19273, b: 0.19269 }],
  ])("finds %s from its linear sRGB", (munsell, lin) => {
    const res = linearRgbToMunsell(lin);
    expect(res.munsell).toBe(munsell);
    expect(res.distance).toBeLessThan(0.1);
  });

  it("maps neutral greys to N chips, not to a bluish hue", () => {
    // ASTM D1535 luminance factors of N 3/, N 5/ and N 7/.
    expect(
      linearRgbToMunsell({ r: 0.0639, g: 0.0639, b: 0.0639 }).munsell,
    ).toBe("N 3/");
    expect(
      linearRgbToMunsell({ r: 0.1927, g: 0.1927, b: 0.1927 }).munsell,
    ).toBe("N 5/");
    expect(
      linearRgbToMunsell({ r: 0.4306, g: 0.4306, b: 0.4306 }).munsell,
    ).toBe("N 7/");
  });

  it("matches the 18 % grey card itself as N 5/", () => {
    const res = linearRgbToMunsell({
      r: GREY_CARD_LINEAR,
      g: GREY_CARD_LINEAR,
      b: GREY_CARD_LINEAR,
    });
    expect(res.munsell).toBe("N 5/");
    expect(res.distance).toBeLessThan(POOR_MATCH_DELTA_E00);
  });

  it("recovers 10YR 4/3 from a colour-cast, under-exposed photo", () => {
    // Warm light and half exposure: every channel of card and soil is scaled
    // by the same unknown gain; the white balance must undo it.
    const gain = { r: 0.6, g: 0.45, b: 0.3 };
    const cast = (c: { r: number; g: number; b: number }) => ({
      r: c.r * gain.r,
      g: c.g * gain.g,
      b: c.b * gain.b,
    });
    const card = cast({ r: 0.18, g: 0.18, b: 0.18 });
    const soil = cast({ r: 0.17265, g: 0.10713, b: 0.05261 });
    expect(linearRgbToMunsell(whiteBalance(soil, card)).munsell).toBe(
      "10YR 4/3",
    );
  });
});
