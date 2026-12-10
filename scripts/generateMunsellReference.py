"""
Generates data/munsellData.ts — the Munsell reference chips the colour tool
matches against — with colour-science (https://www.colour-science.org).

Only the chips of the soil colour charts are generated:
  * soil pages  10R, 2.5YR, 5YR, 7.5YR, 10YR, 2.5Y, 5Y
                values 2, 2.5, 3–8, chromas 1, 2, 3, 4, 6, 8
  * Gley 1      10Y, 5GY, 10GY, 5G at chroma 1 (5GY, 5G also chroma 2),
                values 2.5, 3–8
  * Gley 2      10G, 5BG, 10BG, 5B, 10B, 5PB at chroma 1, values 2.5, 3–8
  * neutrals    N 2, 2.5, 3–8 (written "N 5/")
A chromatic chip is kept only if it lies inside the renotation gamut: the
"real" renotation data (colour-science's MUNSELL_COLOURS_REAL, i.e. real.dat)
must contain the bracketing samples (integer values around V, even chroma at
or above C) and its xyY must lie inside the MacAdam limits for illuminant C.
Everything else (e.g. 10YR 2/6) is skipped and listed on stdout.

Conversion (must match lib/color/munsellLookup.ts):
  1. colour.munsell_colour_to_xyY → xyY, illuminant C. Y follows ASTM D1535:
     reflectance relative to the perfect diffuser (ideal white = 1.0; N 5 →
     0.193). The camera side uses the same scale: the white balance maps the
     18 % grey card to linear 0.18.
  2. xyY → XYZ → Bradford adaptation C → D65 (white points: C from
     colour-science, D65 = 0.95047 / 1 / 1.08883, the white the app's
     linear-sRGB → XYZ matrix produces for RGB 1,1,1). Neutral chips thus land
     on a* = b* = 0, exactly like a white-balanced grey on the camera side.
  3. XYZ (D65) → CIE-Lab with the same constants as the app (ε = 0.008856,
     κ-form 7.787 t + 16/116).
  4. r, g, b: sRGB 0–255 for display only (clipped if outside sRGB).

Setup (once, outside the repo), then run:
  python -m venv <somewhere>/venv
  <somewhere>/venv/Scripts/pip install colour-science scipy   (Windows)
  <somewhere>/venv/Scripts/python scripts/generateMunsellReference.py
or with any Python that has colour-science + scipy: npm run generate:munsell
"""

import datetime
import math
import os
import sys
import warnings

warnings.filterwarnings("ignore", message=r".*related API features are not available.*")

import numpy as np  # noqa: E402

try:
    import colour  # noqa: E402
    from colour.notation.datasets.munsell import MUNSELL_COLOURS_REAL  # noqa: E402
    from colour.volume.datasets import OPTIMAL_COLOUR_STIMULI_ILLUMINANTS  # noqa: E402
    from scipy.spatial import Delaunay  # noqa: E402
except ImportError:
    sys.exit("colour-science/scipy missing: pip install colour-science scipy")

SOIL_HUES = ["10R", "2.5YR", "5YR", "7.5YR", "10YR", "2.5Y", "5Y"]
SOIL_VALUES = [2, 2.5, 3, 4, 5, 6, 7, 8]
SOIL_CHROMAS = [1, 2, 3, 4, 6, 8]

GLEY_VALUES = [2.5, 3, 4, 5, 6, 7, 8]
GLEY_HUES = {
    # Gley 1
    "10Y": [1],
    "5GY": [1, 2],
    "10GY": [1],
    "5G": [1, 2],
    # Gley 2
    "10G": [1],
    "5BG": [1],
    "10BG": [1],
    "5B": [1],
    "10B": [1],
    "5PB": [1],
}
NEUTRAL_VALUES = [2, 2.5, 3, 4, 5, 6, 7, 8]

# White points (XYZ, Y = 1).
XYZ_C = colour.xy_to_XYZ(
    colour.CCS_ILLUMINANTS["CIE 1931 2 Degree Standard Observer"]["C"]
)
XYZ_D65 = np.array([0.95047, 1.0, 1.08883])
ADAPT_C_TO_D65 = colour.adaptation.matrix_chromatic_adaptation_VonKries(
    XYZ_C, XYZ_D65, transform="Bradford"
)

# XYZ (D65) → linear sRGB, inverse of the matrix in munsellLookup.ts.
XYZ_TO_SRGB = np.array(
    [
        [3.2406, -1.5372, -0.4986],
        [-0.9689, 1.8758, 0.0415],
        [0.0557, -0.2040, 1.0570],
    ]
)

REAL_SPECS = {(h, float(v), float(c)) for (h, v, c), _ in MUNSELL_COLOURS_REAL}

# MacAdam limits (object-colour solid) for illuminant C. colour-science's
# is_within_macadam_limits() triangulates only its tabulated optimal colours,
# which start at Y = 0.10, so every darker chip would count as "outside". The
# solid is convex and contains black and the illuminant's white, so both are
# added to the hull here.
MACADAM_C = Delaunay(
    np.vstack(
        [
            colour.xyY_to_XYZ(
                OPTIMAL_COLOUR_STIMULI_ILLUMINANTS["C"] * np.array([1, 1, 0.01])
            ),
            [0.0, 0.0, 0.0],
            XYZ_C,
        ]
    )
)


def within_macadam_limits(xyY):
    return MACADAM_C.find_simplex(colour.xyY_to_XYZ(xyY), tol=1e-12) >= 0


def fmt(n):
    return f"{n:g}"


def in_renotation_gamut(hue, value, chroma):
    """True if the real renotation data bracket this chip."""
    values = {math.floor(value), math.ceil(value)}
    chroma_even = 2 * math.ceil(chroma / 2)
    return all((hue, float(v), float(chroma_even)) in REAL_SPECS for v in values)


def lab_d65(XYZ):
    def f(t):
        return t ** (1 / 3) if t > 0.008856 else 7.787 * t + 16 / 116

    fx, fy, fz = (f(t) for t in XYZ / XYZ_D65)
    return 116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)


def srgb8(XYZ):
    out = []
    for c in XYZ_TO_SRGB @ XYZ:
        c = min(1.0, max(0.0, c))
        c = 12.92 * c if c <= 0.0031308 else 1.055 * c ** (1 / 2.4) - 0.055
        out.append(int(round(c * 255)))
    return out


def entry(notation, xyY):
    XYZ = ADAPT_C_TO_D65 @ colour.xyY_to_XYZ(xyY)
    L, a, b = lab_d65(XYZ)
    r, g, bb = srgb8(XYZ)
    return notation, r, g, bb, (round(L, 3), round(a, 3) + 0.0, round(b, 3) + 0.0)


def main():
    entries = []
    skipped = []
    pages = {}

    def add_chromatic(page, hue, value, chroma):
        notation = f"{hue} {fmt(value)}/{fmt(chroma)}"
        if not in_renotation_gamut(hue, value, chroma):
            skipped.append(notation)
            return
        try:
            xyY = colour.munsell_colour_to_xyY(notation)
        except Exception:  # noqa: BLE001 — anything colour-science can't convert
            skipped.append(notation)
            return
        if not within_macadam_limits(xyY):
            skipped.append(notation)
            return
        entries.append(entry(notation, xyY))
        pages[page] = pages.get(page, 0) + 1

    for hue in SOIL_HUES:
        for value in SOIL_VALUES:
            for chroma in SOIL_CHROMAS:
                add_chromatic(hue, hue, value, chroma)
    for hue, chromas in GLEY_HUES.items():
        page = "Gley 2" if hue in ("10G", "5BG", "10BG", "5B", "10B", "5PB") else "Gley 1"
        for value in GLEY_VALUES:
            for chroma in chromas:
                add_chromatic(page, hue, value, chroma)
    for value in NEUTRAL_VALUES:
        xyY = colour.munsell_colour_to_xyY(f"N{fmt(value)}")
        entries.append(entry(f"N {fmt(value)}/", xyY))
        pages["N"] = pages.get("N", 0) + 1

    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    out_path = os.path.join(root, "data", "munsellData.ts")
    page_summary = ", ".join(f"{p}: {n}" for p, n in pages.items())
    lines = [
        "/**",
        " * Munsell reference chips of the soil colour charts (soil pages 10R-5Y,",
        " * Gley 1, Gley 2, neutrals), generated with colour-science",
        f" * {colour.__version__} by scripts/generateMunsellReference.py.",
        " *",
        f" * Generated on: {datetime.date.today().isoformat()}",
        f" * Total entries: {len(entries)} ({page_summary})",
        f" * Skipped (outside the renotation gamut): {len(skipped)}",
        " *",
        " * Conversion: Munsell -> xyY (illuminant C, Y per ASTM D1535, ideal white = 1)",
        " *   -> XYZ -> Bradford adaptation to D65.",
        " *   - r,g,b: sRGB (0-255) for display only, clipped to the sRGB gamut.",
        " *   - lab:   CIE-Lab (D65) computed directly from XYZ for matching.",
        " * DO NOT EDIT MANUALLY. Re-run: npm run generate:munsell",
        " */",
        "",
        "export interface MunsellEntry {",
        "  munsell: string;",
        "  r: number;",
        "  g: number;",
        "  b: number;",
        "  lab: { L: number; a: number; b: number };",
        "}",
        "",
        "export const MUNSELL_DATA: MunsellEntry[] = [",
    ]
    for notation, r, g, b, (L, A, B) in entries:
        lines.append(
            f'  {{ munsell: "{notation}", r: {r}, g: {g}, b: {b}, '
            f"lab: {{ L: {L:g}, a: {A:g}, b: {B:g} }} }},"
        )
    lines.append("];")
    with open(out_path, "w", encoding="utf-8", newline="\n") as fh:
        fh.write("\n".join(lines) + "\n")

    print(f"Generated {out_path}")
    print(f"  Total entries: {len(entries)} ({page_summary})")
    print(f"  Skipped ({len(skipped)}): {', '.join(skipped)}")


if __name__ == "__main__":
    main()
