/*
 * Numer wersji gry w web/sw.js: skrot z tresci wszystkich plikow, ktore maja
 * dzialac bez internetu. Zmiana numeru to dla telefonow znak, ze jest nowa gra,
 * dlatego uruchamiaj to przed kazdym wystawieniem.
 *
 *   node tools/wersja.js             -> wpisz aktualny numer
 *   node tools/wersja.js --sprawdz   -> tylko sprawdz
 */

const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const { WEB } = require("./symulacja");

const read = (f, enc = "utf8") => fs.readFileSync(path.join(WEB, f), enc);
const sw = read("sw.js");
const { VERSION, FILES } = vm.runInNewContext(sw + "\n;({ VERSION, FILES })", { self: { addEventListener() {} } });

// czego strona uzywa, a czego nie byloby bez internetu
const used = ["index.html", "manifest.webmanifest", ...[...read("index.html").matchAll(/ (?:src|href)="([^"]+)"/g)].map((m) => m[1]), ...JSON.parse(read("manifest.webmanifest")).icons.map((i) => i.src)];
const missing = [...new Set(used)].filter((f) => !FILES.includes(f));
if (missing.length) {
  console.log(`BLAD  brakuje w sw.js: ${missing.join(", ")}`);
  process.exit(1);
}

const sum = crypto.createHash("sha1");
// konce linii ujednolicone, zeby Windows dawal ten sam numer
FILES.filter((f) => f !== "./").forEach((f) => sum.update(f + "\n" + read(f, "latin1").replace(/\r\n/g, "\n"), "latin1"));
const now = sum.digest("hex").slice(0, 10);

if (now === VERSION) console.log(`OK    wersja ${now} jest aktualna (${FILES.length - 1} plikow)`);
else if (process.argv.includes("--sprawdz")) {
  console.log(`BLAD  w sw.js jest wersja ${VERSION || "(brak)"}, a pliki maja ${now}`);
  process.exit(1);
} else {
  fs.writeFileSync(path.join(WEB, "sw.js"), sw.replace(/^const VERSION = ".*";/m, `const VERSION = "${now}";`));
  console.log(`OK    wpisano wersje ${now} (${FILES.length - 1} plikow)`);
}
