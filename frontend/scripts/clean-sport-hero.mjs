/**
 * Sport page hero cleanup: drop Ken-Burns, glass blur, Sparkles, pill radii.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const pages = ["BasketballPage.jsx", "PickleballPage.jsx", "Taekwondo.jsx"].map(
  (f) => path.join(__dirname, "..", "src", "pages", f),
);

const HERO_STYLE_RE =
  /\{\/\* Ken-Burns keyframes[\s\S]*?<\/style>\s*\n\s*/g;

const HERO_HEIGHT_STYLE = `{/* Hero height */}
      <style>{\`
        .sport-hero-wrap {
          height: 100vh;
          height: 100svh;
          min-height: 580px;
          max-height: 920px;
        }
      \`}</style>

`;

const SINGLE_OVERLAY = `{/* Overlay */}
        <div
          className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-t from-[#191825]/90 via-[#191825]/35 to-[#191825]/20"
          aria-hidden="true"
        />

`;

for (const file of pages) {
  let src = fs.readFileSync(file, "utf8");
  const before = src;

  src = src.replace(HERO_STYLE_RE, HERO_HEIGHT_STYLE);
  src = src.replace(/\b(bb|pb|tkd)-hero-wrap\b/g, "sport-hero-wrap");
  src = src.replace(
    /className=\{`absolute inset-0 w-full h-full object-cover object-center \$\{[^}]+\}`\}/g,
    'className="absolute inset-0 w-full h-full object-cover object-center"',
  );
  src = src.replace(
    /className=\{`absolute inset-0 w-full h-full object-cover object-center \$\{\s*\n[^}]+\}`\}/g,
    'className="absolute inset-0 w-full h-full object-cover object-center"',
  );

  src = src.replace(
    /\{\/\* Gradient overlay — same dual-gradient as HomePage \*\/\s*<div className="pointer-events-none absolute inset-0 z-10">\s*<div className="absolute inset-0 bg-gradient-to-r from-black\/70 via-black\/40 to-black\/10" \/>\s*<div className="absolute inset-0 bg-gradient-to-t from-black\/75 via-transparent to-black\/25" \/>\s*<\/div>/g,
    SINGLE_OVERLAY.trim(),
  );

  src = src.replace(/,\s*Sparkles,?\n/g, "\n");
  src = src.replace(
    /<Sparkles[\s\S]*?\/>\s*\n\s*/g,
    "",
  );

  src = src.replace(/rounded-3xl sm:rounded-3xl/g, "rounded-md");
  src = src.replace(/backdrop-blur-sm /g, "");
  src = src.replace(/ backdrop-blur/g, "");
  src = src.replace(
    /bg-white\/10 hover:bg-white\/25 border border-white\/20\s+/g,
    "bg-black/35 hover:bg-black/50 border border-white/20 ",
  );
  src = src.replace(
    /transition-all duration-200 hover:scale-110 active:scale-95/g,
    "transition-colors duration-200",
  );
  src = src.replace(/ hover:scale-\[1\.02\]/g, "");
  src = src.replace(
    /bg-\[#191825\] backdrop-blur/g,
    "bg-[#191825]",
  );

  if (src !== before) {
    fs.writeFileSync(file, src);
    console.log("cleaned", path.basename(file));
  }
}
