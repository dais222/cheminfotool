import { mountLayout } from "./lib/layout";
import { loadRDKit, parseMol, type RDKit } from "./lib/rdkit";
import { loadEditor, createEditor, type EditorHandle } from "./lib/editor";
import { computeProperties, lipinski, type Properties } from "./lib/properties";
import { computeQed, QED_KEYS } from "./lib/qed";
import { t, onLocaleChange } from "./lib/i18n";

mountLayout();

const EXAMPLES: [string, string][] = [
  ["draw.example.0", "CC(=O)Oc1ccccc1C(=O)O"],
  ["draw.example.1", "Cn1cnc2c1c(=O)n(C)c(=O)n2C"],
  ["draw.example.2", "CC(C)Cc1ccc(cc1)C(C)C(=O)O"],
  ["draw.example.3", "CC(=O)Nc1ccc(O)cc1"],
  ["draw.example.4", "c1ccccc1"],
];

const input = document.getElementById("smiles") as HTMLInputElement;
const status = document.getElementById("status")!;
const editorBox = document.getElementById("editor")!;
const canonical = document.getElementById("canonical")!;
const propsTable = document.getElementById("props") as HTMLTableElement;
const lipinskiTable = document.getElementById("lipinski") as HTMLTableElement;
const lipinskiSummary = document.getElementById("lipinski-summary")!;
const qedValue = document.getElementById("qed-value")!;
const qedBar = document.getElementById("qed-bar-fill")!;
const qedTable = document.getElementById("qed-table") as HTMLTableElement;
const examplesDiv = document.getElementById("examples")!;

function buildExamples() {
  examplesDiv.replaceChildren();
  for (const [key, smi] of EXAMPLES) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = t(key);
    b.addEventListener("click", () => {
      input.value = smi;
      editor?.set(smi);
      update();
    });
    examplesDiv.append(b);
  }
}
buildExamples();

const fmt = (v: number, digits = 2) => (Number.isInteger(v) ? String(v) : v.toFixed(digits));

function row(label: string, value: string, extra = ""): HTMLTableRowElement {
  const tr = document.createElement("tr");
  const a = document.createElement("td");
  a.textContent = label;
  const b = document.createElement("td");
  b.className = "num";
  b.textContent = value;
  tr.append(a, b);
  if (extra) {
    const c = document.createElement("td");
    c.textContent = extra;
    tr.append(c);
  }
  return tr;
}

function showProps(p: Properties) {
  propsTable.replaceChildren(
    row(t("prop.mw"), fmt(p.mw)),
    row(t("prop.logp"), fmt(p.logp)),
    row(t("prop.tpsa"), fmt(p.tpsa)),
    row(t("prop.hbd"), fmt(p.hbd)),
    row(t("prop.hba"), fmt(p.hba)),
    row(t("prop.rotb"), fmt(p.rotb)),
    row(t("prop.rings"), fmt(p.rings)),
    row(t("prop.arings"), fmt(p.aromaticRings)),
    row(t("prop.ha"), fmt(p.heavyAtoms)),
    row(t("prop.fsp3"), fmt(p.fsp3)),
  );
  const rules = lipinski(p);
  lipinskiTable.replaceChildren(
    ...rules.map((r) => {
      const tr = row(r.label, fmt(r.value), r.limit);
      const mark = document.createElement("td");
      mark.className = r.ok ? "ok" : "ng";
      mark.textContent = r.ok ? t("lip.ok") : t("lip.over");
      tr.append(mark);
      return tr;
    }),
  );
  const violations = rules.filter((r) => !r.ok).length;
  lipinskiSummary.className = violations <= 1 ? "ok" : "ng";
  lipinskiSummary.textContent =
    violations === 0
      ? t("lip.all_ok")
      : t("lip.violations", { count: violations });
}

function showQed(mol: Parameters<typeof computeProperties>[0]) {
  const { score, properties, desirability } = computeQed(rdkit!, mol);
  qedValue.textContent = score.toFixed(3);
  qedBar.style.width = `${Math.round(score * 100)}%`;
  qedTable.replaceChildren(
    ...QED_KEYS.map((key) => {
      const tr = document.createElement("tr");
      const label = document.createElement("td");
      label.textContent = t("qed." + key);
      const raw = document.createElement("td");
      raw.className = "num";
      raw.textContent = fmt(properties[key]);
      const des = document.createElement("td");
      des.className = "num";
      des.textContent = fmt(desirability[key]);
      tr.append(label, raw, des);
      return tr;
    }),
  );
}

function clear(message: string) {
  status.textContent = message;
  canonical.textContent = "";
  propsTable.replaceChildren();
  lipinskiTable.replaceChildren();
  lipinskiSummary.textContent = "";
  qedTable.replaceChildren();
  qedValue.textContent = "—";
  qedBar.style.width = "0%";
}

let rdkit: RDKit | null = null;
let editor: EditorHandle | null = null;

function update() {
  if (!rdkit) return;
  const smiles = input.value;
  if (!smiles.trim()) return clear(t("draw.prompt"));
  const mol = parseMol(rdkit, smiles);
  if (!mol) return clear(t("draw.invalid"));
  try {
    status.textContent = "";
    canonical.textContent = t("draw.canonical") + mol.get_smiles();
    showProps(computeProperties(mol));
    showQed(mol);
  } finally {
    mol.delete();
  }
}

onLocaleChange(() => {
  buildExamples();
  if (!rdkit) {
    status.textContent = t("draw.loading");
    return;
  }
  if (input.value.trim()) update();
});

let timer: number | undefined;
input.addEventListener("input", () => {
  clearTimeout(timer);
  timer = window.setTimeout(() => {
    editor?.set(input.value);
    update();
  }, 250);
});

status.textContent = t("draw.loading");

Promise.all([loadRDKit(), loadEditor()])
  .then(([m]) => {
    rdkit = m;
    rdkit.prefer_coordgen(true);
    editor = createEditor({
      container: editorBox,
      height: "380px",
      onChange: (smiles) => {
        input.value = smiles;
        update();
      },
    });
    const fromHash = decodeURIComponent(location.hash.slice(1));
    input.value = fromHash || EXAMPLES[0][1];
    editor.set(input.value);
    update();
  })
  .catch((e) =>
    clear(t("draw.load_fail", { msg: e instanceof Error ? e.message : String(e) })),
  );
