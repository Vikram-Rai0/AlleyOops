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

function fix(content) {
  let s = content;
  s = s.replace(/key="([^"]+)"\}\}+/g, 'key="$1"');
  s = s.replace(/key=\{([^}]+)\}\}+/g, "key={$1}");
  s = s.replace(/(<[a-zA-Z][a-zA-Z0-9]*)\}\}+/g, "$1");
  s = s.replace(/(\}\)\s*)\}\}+>/g, "$1>");
  s = s.replace(/style=\{\{([^}]+)\}\}\}\}+/g, "style={{$1}}");
  s = s.replace(/\}\}+\s*\n(\s*>)/g, "\n$1");
  s = s.replace(/style=\{\{([^}\n]+)\n(\s*)>/g, "style={{$1}}\n$2>");
  s = s.replace(/(\w+="[^"]+)"\}\}+\}/g, '$1"');
  return s;
}

for (const rel of files) {
  const actual = path.join(root, rel);
  fs.writeFileSync(actual, fix(fs.readFileSync(actual, "utf8")));
  console.log("fixed", rel);
}
