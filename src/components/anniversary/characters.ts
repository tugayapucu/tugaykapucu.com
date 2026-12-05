// Pixel-art sprites for the anniversary game.
// Each sprite is a grid of characters; each character maps to a colour in the
// palette ("." is transparent). Every row of a sprite must be the same width.

/** Neutral sprite ids (names come from the encrypted album content): p1, p2 = the couple; f1, f2 = friends. */
export type CharacterId = "p1" | "p1s" | "p2" | "f1" | "f2";
export type Pose = "stand" | "stepA" | "stepB";
export type Face = "normal" | "blink" | "happy";

export type CharacterSprite = {
  /** Display name, shown in the name tag above the head. */
  name: string;
  /** Name tag colour. */
  tagColor: string;
  palette: Record<string, string>;
  /** Head + torso rows, top to bottom. */
  body: string[];
  /** Face-row overrides, keyed by row index into `body`. */
  faces: Record<Exclude<Face, "normal">, Record<number, string>>;
  /** Leg rows appended under the body, per walking pose. */
  legs: Record<Pose, string[]>;
  /** Colour overrides for a given year (1–10): outfit, hair, beard. */
  lookForYear: (year: number) => Record<string, string>;
};

export const FIRST_YEAR = 1;
export const LAST_YEAR = 10;

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

/** Linear mix between two #rrggbb colours; t = 0 gives a, t = 1 gives b. */
function mix(a: string, b: string, t: number): string {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return (
    "#" +
    pa
      .map((v, i) => Math.round(v + (pb[i] - v) * clamp01(t)).toString(16).padStart(2, "0"))
      .join("")
  );
}

/** Picks the entry for a year from a 10-item list (year 1 = index 0). */
const forYear = <T,>(list: T[], year: number): T =>
  list[Math.min(list.length, Math.max(1, Math.round(year))) - 1];

// Outfits, year 1 → year 10. Placeholders until we match real outfits from photos.
// p2: c/C = cardigan / jacket, w = top, j/J = trousers.
const P2_OUTFITS: Record<string, string>[] = [
  { c: "#e48aa3", C: "#c66d87", w: "#f4f1ec", j: "#3e5072", J: "#2f3d58" }, // 1 pink cardigan
  { c: "#e8c45a", C: "#c9a43e", w: "#f4f1ec", j: "#3e5072", J: "#2f3d58" }, // 2 yellow
  { c: "#a98bc9", C: "#8a6dab", w: "#f4f1ec", j: "#2f3d58", J: "#233049" }, // 3 lilac
  { c: "#5d7fb5", C: "#47679b", w: "#f4f1ec", j: "#2b2b30", J: "#1f1f24" }, // 4 denim jacket
  { c: "#c8463f", C: "#a33630", w: "#f4f1ec", j: "#3e5072", J: "#2f3d58" }, // 5 red
  { c: "#d6bf9c", C: "#b9a17f", w: "#3b3a40", j: "#3e5072", J: "#2f3d58" }, // 6 beige
  { c: "#8cc0e0", C: "#6fa2c4", w: "#f4f1ec", j: "#e9e4da", J: "#cfc8bb" }, // 7 sky blue
  { c: "#9fd3b5", C: "#80b598", w: "#f4f1ec", j: "#3e5072", J: "#2f3d58" }, // 8 mint
  { c: "#7d2e3a", C: "#5f2230", w: "#efe6d6", j: "#2b2b30", J: "#1f1f24" }, // 9 burgundy
  { c: "#7a7e86", C: "#5b5f67", w: "#f4f1ec", j: "#3e5072", J: "#2f3d58" }, // 10 grey knit (photo)
];

// p1: c/C = coat / jacket, t = shirt, p/P = trousers, u = buttons.
const P1_OUTFITS: Record<string, string>[] = [
  { c: "#2c3e66", C: "#1f2d4d", t: "#d9d4c7", p: "#3e5072", P: "#2f3d58", u: "#0f0f0f" }, // 1 navy hoodie
  { c: "#4a6fa5", C: "#37578a", t: "#f1ede4", p: "#2b2e36", P: "#1f2229", u: "#c9ccd1" }, // 2 denim jacket
  { c: "#c9a13b", C: "#a7832c", t: "#f1ede4", p: "#3d3a36", P: "#2c2a27", u: "#6b5320" }, // 3 mustard sweater
  { c: "#6c7078", C: "#53575e", t: "#2b2e36", p: "#3e5072", P: "#2f3d58", u: "#0f0f0f" }, // 4 grey jacket
  { c: "#6b4130", C: "#4f2e22", t: "#e8e3d8", p: "#2b2e36", P: "#1f2229", u: "#c9a15a" }, // 5 brown leather
  { c: "#7d2e3a", C: "#5f2230", t: "#d9d4c7", p: "#3e5072", P: "#2f3d58", u: "#3a1218" }, // 6 maroon sweater
  { c: "#c2a27c", C: "#a08360", t: "#3b3a40", p: "#2b2e36", P: "#1f2229", u: "#5c4630" }, // 7 beige trench
  { c: "#233456", C: "#18243f", t: "#c9ccd1", p: "#55585f", P: "#404349", u: "#0f0f0f" }, // 8 navy coat
  { c: "#2a2a2e", C: "#1b1b1e", t: "#8c8f94", p: "#2b2e36", P: "#1f2229", u: "#5a5a60" }, // 9 black coat
  { c: "#b3343c", C: "#8a252c", t: "#8c8f94", p: "#2b2e36", P: "#1f2229", u: "#2a0d10" }, // 10 red coat
];

const p2: CharacterSprite = {
  name: "p2",
  tagColor: "#ff5d8f",
  palette: {
    o: "#2b1e1b", // outline / eyes
    h: "#8b5a3c", // hair
    H: "#b07c52", // hair highlight
    d: "#5e3b2a", // hair parting / tips
    s: "#ecc09e", // skin
    S: "#d8a07f", // skin shadow
    g: "#57505c", // glasses (lighter than the eyes so they read separately)
    e: "#140d0b", // eyes
    b: "#f3a0a0", // blush
    m: "#c0605a", // mouth
    w: "#f4f1ec", // white top
    c: "#7a7e86", // grey knit
    C: "#5b5f67", // grey knit shadow
    j: "#3e5072", // jeans
    J: "#2f3d58", // jeans shadow
    k: "#2a2626", // shoes
  },
  body: [
    "....oooooooo....",
    "...ohHhddhHho...",
    "..ohHhhddhhHho..",
    ".ohhhhdssdhhhho.",
    ".ohhhdssssdhhho.",
    ".ohhsssssssshho.",
    ".ohhggssssgghho.",
    ".ohgseggggesgho.",
    ".ohhggssssgghho.",
    ".ohhsbssssbshho.",
    ".ohhsssmmssshho.",
    ".ohhSssssssShho.",
    ".ohhhooSSoohhho.",
    ".ohhcccwwccchho.",
    ".ohhcCcwwcCchho.",
    ".odhccwwwwcchdo.",
    "..oCccwwwwccCo..",
    "..oscCwwwwCcso..",
    "...occcccccco...",
  ],
  faces: {
    blink: { 7: ".ohgsSggggSsgho." },
    happy: {
      7: ".ohgsSggggSsgho.",
      9: ".ohhbbssssbbhho.",
      10: ".ohhssmssmsshho.",
      11: ".ohhSssmmssShho.",
    },
  },
  legs: {
    stand: [
      "...ojjjjjjjjo...",
      "...ojjJooJjjo...",
      "...ojjo..ojjo...",
      "..okkko..okkko..",
      "..ooooo..ooooo..",
    ],
    stepA: [
      "...ojjjjjjjjo...",
      "...ojjJooJjjo...",
      "..okkko..ojjo...",
      "..ooooo..okkko..",
      ".........ooooo..",
    ],
    stepB: [
      "...ojjjjjjjjo...",
      "...ojjJooJjjo...",
      "...ojjo..okkko..",
      "..okkko..ooooo..",
      "..ooooo.........",
    ],
  },
  lookForYear: (year) => forYear(P2_OUTFITS, year),
};

const p1: CharacterSprite = {
  name: "p1",
  tagColor: "#4a9dff",
  palette: {
    o: "#241a17", // outline / eyes
    G: "#a9a7a3", // grey hair
    L: "#dcdad6", // light grey hair
    D: "#3b322e", // dark hair (sides, brows)
    s: "#efc3a2", // skin
    S: "#d9a483", // skin shadow
    B: "#3f3532", // beard
    b: "#6f6661", // grey in the beard
    m: "#5c2b27", // mouth
    w: "#f4efe6", // teeth
    c: "#2f3a2d", // coat
    C: "#222a20", // coat shadow
    u: "#0f0f0f", // buttons
    t: "#8c8f94", // grey tee
    p: "#2b2e36", // trousers
    P: "#1f2229", // trousers shadow
    k: "#191919", // shoes
  },
  body: [
    ".....oo..oo.....",
    "....oLGooGLo....",
    "...oGLGGGGLGGo..",
    "..oGGLGGLGGGGLo.",
    ".oDGGGGGGGGGGDo.",
    ".oDDssssssssDDo.",
    ".oDsDDssssDDsDo.",
    ".oDsoossssoosDo.",
    ".osssssSSssssso.",
    ".oBsssBBBBsssBo.",
    ".oBBBsmmmmsBBBo.",
    "..oBBbBBBBbBBo..",
    "...ooBBBBBBoo...",
    "..occcttttccco..",
    ".occccCttCcccco.",
    ".occcccCCccccco.",
    ".occcccuCccccco.",
    ".occcccCCccccco.",
    ".oCccccCCccccCo.",
    ".osCcccuCcccCso.",
    "..occccCCcccco..",
  ],
  faces: {
    blink: { 7: ".oDsSSssssSSsDo." },
    happy: {
      7: ".oDsSSssssSSsDo.",
      10: ".oBBBmwwwwmBBBo.",
      11: "..oBBbmmmmbBBo..",
    },
  },
  legs: {
    stand: [
      "...oppppppppo...",
      "...oppPooPppo...",
      "...oppo..oppo...",
      "..okkko..okkko..",
      "..ooooo..ooooo..",
    ],
    stepA: [
      "...oppppppppo...",
      "...oppPooPppo...",
      "..okkko..oppo...",
      "..ooooo..okkko..",
      ".........ooooo..",
    ],
    stepB: [
      "...oppppppppo...",
      "...oppPooPppo...",
      "...oppo..okkko..",
      "..okkko..ooooo..",
      "..ooooo.........",
    ],
  },
  lookForYear: (year) => {
    // Hair: dark in the early years, turning silver gradually from year 3 to today's look in year 10.
    const grey = clamp01((year - 3) / 7);
    // Beard: light stubble in year 1, full by year 5; grey creeps in from year 7.
    const beard = clamp01((year - 1) / 4);
    const beardGrey = clamp01((year - 7) / 3);
    const beardColor = mix("#b88e74", "#3f3532", beard);
    return {
      ...forYear(P1_OUTFITS, year),
      G: mix("#3b322e", "#a9a7a3", grey),
      L: mix("#5a4a42", "#dcdad6", grey),
      B: beardColor,
      b: mix(beardColor, "#6f6661", beardGrey),
    };
  },
};

// Friends who appear in a scene or two: built from the main sprites with their own colours.

/** Adds curl texture to hair: alternate the hair colour with its highlight in a checker pattern. */
const curl = (row: string, y: number) =>
  row.replace(/[hH]/g, (_c, i: number) => ((i + y) % 2 ? "H" : "h"));

/** f1: p2's build, no glasses, darker (esmer) skin, curly dark hair, a green coat. */
const f1Body = p2.body.map((row, y) => {
  // A rounder, bumpier silhouette on top for the curls
  if (y === 0) return "...oo.oooo.oo...";
  if (y === 1) return "..ohHohHhHohHo..";
  if (y === 2) return ".ohHhHhddhHhHho.";
  return y < 16 ? curl(row, y) : row;
});
const f1: CharacterSprite = {
  ...p2,
  name: "f1",
  tagColor: "#3fa36b",
  palette: {
    ...p2.palette,
    h: "#24160f", // curly dark hair
    H: "#4a2f22",
    d: "#1a0f0a",
    s: "#c9926a", // esmer skin
    S: "#ab764f",
    g: "#c9926a", // no glasses: the frame pixels become skin
    b: "#d98a7a",
  },
  body: f1Body,
  // p2's face rows (the glasses pixels are skin here), with the curl texture
  faces: {
    blink: Object.fromEntries(Object.entries(p2.faces.blink).map(([y, r]) => [y, curl(r, +y)])),
    happy: Object.fromEntries(Object.entries(p2.faces.happy).map(([y, r]) => [y, curl(r, +y)])),
  },
  lookForYear: () => ({ c: "#4f8f5f", C: "#3b7049", w: "#f4f1ec", j: "#2f3d58", J: "#233049" }),
};

/** f2: p1's build, darker skin tone, black hair, no beard, a maroon hoodie. */
const f2: CharacterSprite = {
  ...p1,
  name: "f2",
  tagColor: "#c0504d",
  palette: { ...p1.palette, s: "#8d5a3b", S: "#734630", D: "#1a1210", m: "#4a2018" },
  lookForYear: () => ({
    G: "#1f1613",
    L: "#33251f",
    B: "#8d5a3b",
    b: "#8d5a3b",
    c: "#7a2e35",
    C: "#5c2027",
    t: "#d9d4c7",
    u: "#3a1218",
    p: "#2b2e36",
    P: "#1f2229",
  }),
};

/** p1s: p1 in a shaggy phase: longer, messy hair down the sides and a full, darker beard. */
const p1s: CharacterSprite = {
  ...p1,
  name: "p1s",
  body: [
    "....oooooooo....",
    "...oGLGGGGLGo...",
    "..oGLGGGGGGLGo..",
    ".oGGLGGLGGGGLGo.",
    ".oGGGGGGGGGGGGo.",
    ".oGDssssssssDGo.",
    ".oGsDDssssDDsGo.",
    ".oGsoossssoosGo.",
    ".oGssssSSssssGo.",
    ".oBBssBBBBssBBo.",
    ".oBBBsmmmmsBBBo.",
    "..oBBBBBBBBBBo..",
    "...ooBBBBBBoo...",
    ...p1.body.slice(13),
  ],
  faces: {
    blink: { 7: ".oGsSSssssSSsGo." },
    happy: {
      7: ".oGsSSssssSSsGo.",
      10: ".oBBBmwwwwmBBBo.",
      11: "..oBBBmmmmBBBo..",
    },
  },
  lookForYear: (year) => ({ ...p1.lookForYear(year), B: "#4a3a32", b: "#4a3a32" }),
};

export const characters: Record<CharacterId, CharacterSprite> = {
  p1,
  p1s,
  p2,
  f1,
  f2,
};

/** Builds the row grid and palette for a character in a given pose, face and year. */
export function composeSprite(
  sprite: CharacterSprite,
  pose: Pose = "stand",
  face: Face = "normal",
  year: number = LAST_YEAR
): { rows: string[]; palette: Record<string, string> } {
  const overrides = face === "normal" ? {} : sprite.faces[face];
  const body = sprite.body.map((row, i) => overrides[i] ?? row);
  return {
    rows: [...body, ...sprite.legs[pose]],
    palette: { ...sprite.palette, ...sprite.lookForYear(year) },
  };
}
