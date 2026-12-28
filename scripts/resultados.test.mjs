// O contador diz quantas visitas vêm da ficha do Google, sem mudar a conta das visitas nem dos toques.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";

const codigo = readFileSync(new URL("../public/resultados.js", import.meta.url), "utf8");

function abre(endereco, { guardado = {}, robo = false } = {}) {
  const contados = [];
  class Blob { constructor(p) { this.t = p.join(""); } }
  const alvos = {};
  const ouvir = (t, f) => { alvos[t] = f; };
  const loja = { ...guardado };
  vm.runInNewContext(codigo, {
    URLSearchParams, Blob, Element: class {}, window: {},
    location: new URL(endereco),
    navigator: { webdriver: robo, sendBeacon: (_u, b) => { contados.push(b.t); return true; } },
    localStorage: { getItem: (k) => loja[k] ?? null, setItem: (k, v) => { loja[k] = v; }, removeItem: (k) => { delete loja[k]; } },
    document: { addEventListener: ouvir }, addEventListener: ouvir,
  });
  return contados;
}

const casa = "https://bestpizzaandkebab.pt/";
const ficha = `${casa}?utm_source=google&utm_medium=organic&utm_campaign=ficha`;

test("uma visita normal conta uma vez, como antes", () => assert.deepEqual(abre(casa), ["visita"]));
test("pela ficha conta a visita e a origem", () => assert.deepEqual(abre(ficha), ["visita", "visita-ficha"]));
test("outra campanha não passa por ficha", () => assert.deepEqual(abre(`${casa}?utm_campaign=outra`), ["visita"]));
test("o aparelho da equipa e os robôs não contam", () => {
  assert.deepEqual(abre(ficha, { guardado: { "qn-nao-contar": "1" } }), []);
  assert.deepEqual(abre(`${ficha}&contar=nao`), []);
  assert.deepEqual(abre(ficha, { robo: true }), []);
});
