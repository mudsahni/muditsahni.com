import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const DIR = "art/out";

// Credit lines keyed by vignette slug. Keep in sync with art/SOURCES.md.
const CREDITS = {
  blackhole: {
    credit: "after NASA/JPL-Caltech",
    alt: "ASCII illustration of a black hole with a relativistic jet, after a NASA artist's concept",
  },
  "crab-nebula": {
    credit: "after NASA/JPL-Caltech",
    alt: "ASCII illustration of the Crab Nebula's filamentary gas clouds",
  },
  trilobite: {
    credit: "after Ernst Haeckel, 1904",
    alt: "ASCII illustration of a trilobite, after an engraving plate from Ernst Haeckel's Kunstformen der Natur",
  },
};

export default function () {
  return readdirSync(DIR)
    .filter((f) => f.endsWith(".twinkle.html"))
    .sort()
    .map((f) => {
      const slug = f.replace(/\.twinkle\.html$/, "");
      const meta = CREDITS[slug] ?? { credit: "", alt: "ASCII illustration" };
      return { slug, html: readFileSync(join(DIR, f), "utf8"), ...meta };
    });
}
