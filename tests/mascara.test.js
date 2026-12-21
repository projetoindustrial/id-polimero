// Regressão P2: PS nunca reconhecido por energia espúria < 800 cm-1 (node tests/mascara.test.js)
const fs = require("fs"), path = require("path"), F = require("../ftir_core.js");
const lib = F.loadLibrary(JSON.parse(fs.readFileSync(path.join(__dirname, "..", "lib.json"), "utf8")));
const g = lib.g, vec = (nm) => Float64Array.from(lib.vec.subarray(lib.names.indexOf(nm) * g, (lib.names.indexOf(nm) + 1) * g));
let falhas = 0; const ok = (c, m) => { if (!c) { falhas++; console.error("FALHOU:", m); } else console.log("ok:", m); };
const k0 = Math.ceil((F.MASK_HI - F.GRID_LO) / F.GRID_STEP);
// 1) A biblioteca positiva não tem energia < 800 (premissa da máscara)
for (const nm of ["PE", "PET", "PLA", "PP", "PS"]) { const v = vec(nm); let e = 0, t = 0; for (let k = 0; k < g; k++) { t += v[k] ** 2; if (k < k0) e += v[k] ** 2; } ok(e / t < 0.01, `${nm}: ${(100 * e / t).toFixed(2)}% da energia < 800 cm-1`); }
// 2) Amostra de PS com ruído/base espúrios só abaixo de 800 cm-1 (pior caso do relato: PS r1 0,556 contra ABS 0,77)
const ps = vec("PS"), abs = lib.names.find((n) => n.includes("ABS")), av = vec(abs);
let eNeg = 0, tNeg = 0; for (let k = 0; k < g; k++) { tNeg += av[k] ** 2; if (k < k0) eNeg += av[k] ** 2; }
ok(eNeg / tNeg > 0.3, `${abs}: ${(100 * eNeg / tNeg).toFixed(0)}% da energia < 800 cm-1 (por isso atrai amostras sem máscara)`);
const amostra = Float64Array.from(ps); for (let k = 0; k < k0; k++) amostra[k] += 5 * av[k];   // artefato < 800 com perfil do ABS
const norm = (y) => { let m = 0; for (const v of y) m += v; m /= y.length; const o = y.map((v) => v - m); const n = Math.sqrt(o.reduce((s, v) => s + v * v, 0)); return o.map((v) => v / n); };
const semMascara = F.identify(lib, norm(amostra), 0.30, 0.15), comMascara = F.identify(lib, F.maskAndNormalize(amostra, F.MASK_HI), 0.30, 0.15);
ok(semMascara.ranking[0][0] !== "PS", `sem máscara o PS perde (topo: ${semMascara.ranking[0][0]})`);
ok(comMascara.label === "PS", `com máscara o PS é reconhecido (r1=${comMascara.r1.toFixed(2)}, label=${comMascara.label})`);
// 3) Os demos continuam certos
const d = path.join(__dirname, "..", "demo") + "/", rd = (f) => fs.readFileSync(d + f, "utf8");
ok(F.run(rd("pet.sample.csv"), rd("pet.bg.csv"), rd("pet.bg2.csv"), lib, {}).label === "PET", "demo PET -> PET");
ok(F.run(rd("fibra_poliamida.sample.csv"), rd("fibra_poliamida.bg.csv"), rd("fibra_poliamida.bg2.csv"), lib, { atr: true }).label === "DESCONHECIDO", "demo fibra de poliamida (classe negativa) -> DESCONHECIDO");
// 4) Veto de nitrila (limite provisório): PS com pico em 2240 cm-1 não recebe rótulo
const nit = vec("PS"); nit[(2240 - F.GRID_LO) / F.GRID_STEP] = 0.05;
const vetado = F.identify(lib, nit, 0.30, 0.15);
ok(vetado.veto_nitrila && vetado.label === "DESCONHECIDO", "PS com banda de nitrila -> DESCONHECIDO");
ok(!F.identify(lib, vec("PS"), 0.30, 0.15).veto_nitrila, "PS sem nitrila não é vetado");
process.exit(falhas ? 1 : 0);
