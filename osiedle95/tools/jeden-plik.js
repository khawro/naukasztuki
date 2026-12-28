/*
 * Pakuje cala gre do jednego pliku HTML - bez serwera i bez sieci.
 *
 *   node tools/jeden-plik.js            -> app/gra.js (modul dla aplikacji)
 *   node tools/jeden-plik.js gra.html   -> zwykly plik HTML
 */

const fs = require("fs");
const path = require("path");
const { WEB } = require("./symulacja");

function bundle() {
  let html = fs.readFileSync(path.join(WEB, "index.html"), "utf8");
  html = html.replace(/<script src="([^"]+)"><\/script>\r?\n?/g, (all, src) => {
    const js = fs.readFileSync(path.join(WEB, src), "utf8").replace(/<\/script/gi, "<\\/script");
    return `<script>\n${js}</script>\n`;
  });
  // w jednym pliku nie ma czego instalowac ani zapisywac na zapas
  return html
    .replace(/^<link [^>]*>\r?\n/gm, "")
    .replace(/^[ \t]*if \("serviceWorker"[^\n]*\n/m, "");
}

module.exports = { bundle };

if (require.main === module) {
  const out = process.argv[2];
  const html = bundle();
  if (out) fs.writeFileSync(out, html);
  else {
    const file = path.join(__dirname, "..", "app", "gra.js");
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, `// Plik wygenerowany przez tools/jeden-plik.js - nie edytuj recznie.\nexport default ${JSON.stringify(html)};\n`);
  }
  console.log(`${out || "app/gra.js"}: ${(html.length / 1024).toFixed(0)} KB`);
}
