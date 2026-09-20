/**
 * Unwrap no-op animation wrapper components (post–Framer Motion strip).
 * Keeps children; removes imports and wrapper tags.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, "..", "src");

const WRAPPERS = [
  "FadeUp",
  "BlurReveal",
  "ScaleReveal",
  "SlideRight",
  "ZoomImage",
  "StaggerContainer",
  "StaggerItem",
  "MagneticButton",
];

const files = process.argv.slice(2).length
  ? process.argv.slice(2)
  : [
      "pages/HomePage.jsx",
      "pages/BasketballPage.jsx",
      "pages/PickleballPage.jsx",
      "pages/Taekwondo.jsx",
    ].map((f) => path.join(root, f));

for (const file of files) {
  if (!fs.existsSync(file)) continue;
  let src = fs.readFileSync(file, "utf8");
  const before = src;

  for (const name of WRAPPERS) {
    src = src.replace(
      new RegExp(`^import ${name} from [^\n]+\\n`, "gm"),
      "",
    );
    // Self-closing: <FadeUp /> or <FadeUp className="x" />
    src = src.replace(
      new RegExp(`<${name}(\\s[^>]*)?\\s*/>`, "g"),
      "",
    );
    // Opening tags with optional props
    src = src.replace(new RegExp(`<${name}(\\s[^>]*)?>`, "g"), "");
    src = src.replace(new RegExp(`</${name}>`, "g"), "");
  }

  if (src !== before) {
    fs.writeFileSync(file, src);
    console.log("stripped", path.relative(root, file));
  }
}
