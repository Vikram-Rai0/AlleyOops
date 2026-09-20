import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");

const files = [
  "src/pages/BookPage.jsx",
  "src/pages/Gallery.jsx",
  "src/pages/admin/AdminLogin.jsx",
  "src/pages/admin/AdminGallery.jsx",
  "src/pages/admin/Courts.jsx",
  "src/pages/admin/Bookings.jsx",
];

function strip(content) {
  let s = content;
  s = s.replace(/^import .* from ["']framer-motion["'];?\r?\n/gm, "");
  s = s.replace(/<AnimatePresence[^>]*>/g, "");
  s = s.replace(/<\/AnimatePresence>/g, "");
  s = s.replace(/<\/?motion\.(\w+)/g, (m, tag) => (m.startsWith("</") ? `</${tag}` : `<${tag}`));
  s = s.replace(/\s+initial=\{[\s\S]*?\}/g, "");
  s = s.replace(/\s+animate=\{[\s\S]*?\}/g, "");
  s = s.replace(/\s+exit=\{[\s\S]*?\}/g, "");
  s = s.replace(/\s+variants=\{[\s\S]*?\}/g, "");
  s = s.replace(/\s+transition=\{[\s\S]*?\}/g, "");
  s = s.replace(/\s+whileHover=\{[\s\S]*?\}/g, "");
  s = s.replace(/\s+whileTap=\{[\s\S]*?\}/g, "");
  s = s.replace(/\s+layoutId="[^"]*"/g, "");
  s = s.replace(/\s+custom=\{[^}]*\}/g, "");
  s = s.replace(/\s+mode="[^"]*"/g, "");
  s = s.replace(/const reducedMotion = useReducedMotion\(\);\s*/g, "");
  return s;
}

for (const rel of files) {
  const actual = path.join(root, rel);
  fs.writeFileSync(actual, strip(fs.readFileSync(actual, "utf8")));
  console.log("stripped", rel);
}
