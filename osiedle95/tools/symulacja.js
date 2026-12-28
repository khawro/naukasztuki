/*
 * Laduje logike gry (bez grafiki na ekranie i bez dzwieku) do Node'a.
 * Pliki z web/js to zwykle skrypty przegladarkowe, wiec skladamy je razem
 * i wykonujemy w osobnym kontekscie.
 */

const fs = require("fs");
const path = require("path");
const vm = require("vm");

const WEB = path.join(__dirname, "..", "web");
const LOGIC = ["gfx", "font", "props", "zima", "level", "plansza1", "plansza2", "world"];

function load() {
  const code = LOGIC.map((n) => fs.readFileSync(path.join(WEB, "js", n + ".js"), "utf8")).join("\n");
  const box = vm.createContext({ console, Uint8Array, Uint32Array, Math, Map, Set });
  return vm.runInContext(code + "\n;({ Gfx, Font, Props, Level, World })", box);
}

module.exports = { load, WEB };
