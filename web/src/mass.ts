import { mountLayout } from "./lib/layout";
import { loadRDKit, parseMol, type RDKit } from "./lib/rdkit";
import { molecularFormula } from "./lib/isomers";
import { MF } from "mf-parser";
import { IsotopicDistribution } from "isotopic-distribution";
import { loadEditor, createEditor, type EditorHandle } from "./lib/editor";
import { t, onLocaleChange } from "./lib/i18n";

mountLayout();

const EXAMPLES: [string, string, string][] = [
  ["mass.example.glucose", "C6H12O6", "formula"],
  ["mass.example.c60br2", "C60Br2", "formula"],
  ["draw.example.0", "CC(=O)Oc1ccccc1C(=O)O", "smiles"],
  ["mass.example.caffeine", "Cn1cnc2c1c(=O)n(C)c(=O)n2C", "smiles"],
];

// Ion masses: monoisotopic atomic/molecular mass minus (cations) or plus (anions) one electron.
const E = 0.00054858;
const ADDUCTS: [string, number][] = [
  ["[M+H]⁺", 1.00782503 - E],
  ["[M+Na]⁺", 22.98976928 - E],
  ["[M+K]⁺", 38.96370668 - E],
  ["[M+NH₄]⁺", 18.03437413 - E],
  ["[M−H]⁻", -1.00782503 + E],
  ["[M+Cl]⁻", 34.96885268 + E],
];
const MIN_RELATIVE = 0.1; // percent of the base peak

const input = document.getElementById("input") as HTMLInputElement;
const mode = document.getElementById("mode") as HTMLSelectElement;
const status = document.getElementById("status")!;
const results = document.getElementById("results")!;
const masses = document.getElementById("masses") as HTMLTableElement;
const adducts = document.getElementById("adducts") as HTMLTableElement;
const peaks = document.getElementById("peaks") as HTMLTableElement;
const chart = document.getElementById("chart")!;
const examplesDiv = document.getElementById("examples")!;

const editorBox = document.getElementById("editor")!;
const editorDetails = document.getElementById("editor-details") as HTMLDetailsElement;
let editor: EditorHandle | null = null;
let rdkit: RDKit | null = null;

function buildExamples() {
  examplesDiv.replaceChildren();
  for (const [key, text, m] of EXAMPLES) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = t(key);
    b.addEventListener("click", () => {
      input.value = text;
      mode.value = m;
      if (m === "smiles") editor?.set(text);
      update();
    });
    examplesDiv.append(b);
  }
}

function row(label: string, value: string): HTMLTableRowElement {
  const tr = document.createElement("tr");
  const a = document.createElement("td");
  a.textContent = label;
  const b = document.createElement("td");
  b.className = "num";
  b.textContent = value;
  tr.append(a, b);
  return tr;
}

/** Molecular formula from the input, read as a formula or as SMILES depending on the mode. */
function toFormula(text: string): string | null {
  const s = text.trim();
  if (!s) return null;
  if (mode.value === "formula") {
    try {
      return new MF(s).getInfo().mf;
    } catch {
      return null;
    }
  }
  if (!rdkit) return null;
  const mol = parseMol(rdkit, s);
  if (!mol) return null;
  try {
    return molecularFormula(mol.get_json()).formula;
  } finally {
    mol.delete();
  }
}

function drawChart(xs: number[], ys: number[]) {
  const W = 560;
  const H = 220;
  const m = { l: 36, r: 12, t: 12, b: 40 };
  const minX = Math.floor(Math.min(...xs) - 1);
  const maxX = Math.ceil(Math.max(...xs) + 1);
  const sx = (x: number) => m.l + ((x - minX) / (maxX - minX)) * (W - m.l - m.r);
  const sy = (y: number) => H - m.b - (y / 100) * (H - m.t - m.b);
  const NS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  svg.setAttribute("class", "mass-chart");
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", t("mass.pattern"));
  const add = (name: string, attrs: Record<string, string>, text?: string) => {
    const el = document.createElementNS(NS, name);
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
    if (text !== undefined) el.textContent = text;
    svg.append(el);
  };
  for (const y of [0, 50, 100]) {
    add("line", { x1: String(m.l), x2: String(W - m.r), y1: String(sy(y)), y2: String(sy(y)), class: "grid" });
    add("text", { x: String(m.l - 6), y: String(sy(y) + 4), class: "tick", "text-anchor": "end" }, String(y));
  }
  const barW = Math.max(2, Math.min(10, ((W - m.l - m.r) / (maxX - minX)) * 0.4));
  xs.forEach((x, i) => {
    add("rect", {
      x: String(sx(x) - barW / 2),
      y: String(sy(ys[i])),
      width: String(barW),
      height: String(Math.max(0, sy(0) - sy(ys[i]))),
      class: "bar",
    });
  });
  // Label only the strongest peaks to avoid overlap
  [...ys.keys()]
    .sort((a, b) => ys[b] - ys[a])
    .slice(0, 6)
    .forEach((i) => {
      add("text", { x: String(sx(xs[i])), y: String(H - m.b + 14), class: "tick", "text-anchor": "middle" }, xs[i].toFixed(2));
    });
  add("text", { x: String(W / 2), y: String(H - 4), class: "tick", "text-anchor": "middle" }, "m/z");
  chart.replaceChildren(svg);
}

function update() {
  const text = input.value;
  if (!text.trim()) {
    status.textContent = t("mass.prompt");
    results.hidden = true;
    return;
  }
  const formula = toFormula(text);
  if (!formula) {
    status.textContent = t("mass.invalid");
    results.hidden = true;
    return;
  }
  let info;
  try {
    info = new MF(formula).getInfo();
  } catch {
    status.textContent = t("mass.invalid");
    results.hidden = true;
    return;
  }
  status.textContent = t("mass.formula", { formula: info.mf });

  masses.replaceChildren(
    row(t("mass.monoisotopic"), info.monoisotopicMass.toFixed(5)),
    row(t("mass.average"), info.mass.toFixed(4)),
  );
  adducts.replaceChildren(
    ...ADDUCTS.map(([name, delta]) => row(name, (info.monoisotopicMass + delta).toFixed(4))),
  );

  const dist = new IsotopicDistribution(info.mf, { maxLines: 40 }).getDistribution().array;
  const top = Math.max(...dist.map((p) => p.y));
  const shown = dist
    .map((p) => ({ x: p.x, y: (p.y / top) * 100 }))
    .filter((p) => p.y >= MIN_RELATIVE)
    .sort((a, b) => a.x - b.x);
  drawChart(
    shown.map((p) => p.x),
    shown.map((p) => p.y),
  );
  peaks.replaceChildren(...shown.map((p) => row(p.x.toFixed(4), p.y.toFixed(2) + " %")));
  results.hidden = false;
}

mode.addEventListener("change", () => {
  if (mode.value === "smiles") editor?.set(input.value);
  update();
});

// The editor is loaded the first time it is opened, to keep the first paint light.
editorDetails.addEventListener("toggle", () => {
  if (!editorDetails.open || editor) return;
  loadEditor()
    .then(() => {
      editor = createEditor({
        container: editorBox,
        height: "300px",
        onChange: (smiles) => {
          mode.value = "smiles";
          input.value = smiles;
          update();
        },
      });
      if (mode.value === "smiles") editor.set(input.value);
    })
    .catch((e) => {
      editorBox.textContent = t("generate.editor.load_fail", {
        msg: e instanceof Error ? e.message : String(e),
      });
    });
});

let timer: number | undefined;
input.addEventListener("input", () => {
  if (mode.value === "smiles") editor?.set(input.value);
  clearTimeout(timer);
  timer = window.setTimeout(update, 250);
});
onLocaleChange(() => {
  buildExamples();
  update();
});

buildExamples();
input.value = EXAMPLES[0][1];
update();
loadRDKit()
  .then((m) => {
    rdkit = m;
    update(); // re-run so SMILES input works once RDKit is ready
  })
  .catch(() => {
    /* formulas still work without RDKit */
  });
