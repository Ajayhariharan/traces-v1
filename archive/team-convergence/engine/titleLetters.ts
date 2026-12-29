// Wedge serifs and tapered stems, drawn on a 100-unit cap height.
// Each silhouette is continuous so the bevel never cuts across the joins.
const outlines: Record<string, [number, string]> = {
  A: [100, "M0 100 L9 93 L48 -4 H51 L92 93 L100 100 H61 L69 94 L60 70 H28 L19 94 L28 100 Z M31 62 H57 L44 28 Z"],
  J: [48, "M3 0 H47 L37 7 V79 Q37 116 -4 125 Q15 111 15 82 V8 Z"],
  Y: [96, "M0 0 H42 L34 7 L55 46 L77 7 L70 0 H96 L87 8 L59 56 V92 L70 100 H26 L37 92 V58 L9 8 Z"],
  G: [98, "M87 29 Q76 6 55 6 C13 6 13 94 55 94 Q65 94 73 89 V60 L61 53 H100 L94 60 V90 Q77 102 53 102 C-16 102 -16 -2 54 -2 Q72 -2 87 4 Z"],
  O: [102, "M51 -2 C119 -2 119 102 51 102 C-17 102 -17 -2 51 -2 Z M51 5 C14 5 14 95 51 95 C88 95 88 5 51 5 Z"],
  K: [98, "M0 0 H40 L31 7 V49 L74 6 L68 0 H95 L84 7 L48 44 L84 89 L99 100 H65 L31 54 V93 L40 100 H0 L9 93 V7 Z"],
  U: [98, "M0 0 H40 L31 7 V65 C31 103 81 103 81 65 V7 L72 0 H98 L90 7 V65 C90 115 9 115 9 65 V7 Z"],
  L: [78, "M0 0 H43 L31 7 V92 H59 L78 73 L73 100 H0 L9 93 V7 Z"],
  X: [96, "M0 0 H41 L34 6 L54 39 L77 6 L71 0 H96 L86 7 L59 46 L87 93 L96 100 H55 L62 94 L40 58 L17 94 L24 100 H0 L8 94 L36 51 L9 7 Z"],
};

const paths = new Map<string, Path2D>();
export function letterPath(letter: string) {
  let path = paths.get(letter);
  if (!path) {
    path = new Path2D(outlines[letter][1]);
    paths.set(letter, path);
  }
  return path;
}

export const letterWidth = (letter: string) => outlines[letter][0];
export const tracking = 7;

// Sample the upper silhouette once. Leave the spaces between stems cold.
function fireSources() {
  const pen = document.createElement("canvas").getContext("2d")!;
  const sources = [];
  let offset = tracking / 2;
  for (const letter of "GOKUL") {
    const path = letterPath(letter);
    for (let x = 4; x < letterWidth(letter); x += 4) {
      for (let y = 2; y < 38; y += 2) {
        if (!pen.isPointInPath(path, x, y, "evenodd")) continue;
        sources.push({ x: (offset + x) / 110, y: y / 190, nx: 0, ny: -1 });
        break;
      }
    }
    offset += letterWidth(letter) + tracking;
  }
  return sources;
}

let sources: ReturnType<typeof fireSources> | undefined;
export const flameRoots = () => sources ??= fireSources();
