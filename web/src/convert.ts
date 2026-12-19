import { mountLayout } from "./lib/layout";
import { loadRDKit, parseMol, type RDKit } from "./lib/rdkit";
import { molecularFormula } from "./lib/isomers";
import { copyText } from "./lib/clipboard";
import { t, onLocaleChange } from "./lib/i18n";

mountLayout();

const EXAMPLES: [string, string][] = [
  ["draw.example.0", "CC(=O)Oc1ccccc1C(=O)O"],
  ["draw.example.1", "Cn1cnc2c1c(=O)n(C)c(=O)n2C"],
  ["convert.example.alanine", "C[C@H](N)C(=O)O"],
  ["draw.example.4", "c1ccccc1"],
];

const input = document.getElementById("input") as HTMLTextAreaElement;
const status = document.getElementById("status")!;
const results = document.getElementById("results")!;
const outputs = document.getElementById("outputs")!;
const examplesDiv = document.getElementById("examples")!;

let rdkit: RDKit | null = null;

function buildExamples() {
  examplesDiv.replaceChildren();
  for (const [key, smi] of EXAMPLES) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = t(key);
    b.addEventListener("click", () => {
      input.value = smi;
      update();
    });
    examplesDiv.append(b);
  }
}

function outputBlock(label: string, value: string): HTMLElement {
  const wrap = document.createElement("div");
  wrap.className = "out-block";
  const head = document.createElement("div");
  head.className = "out-head";
  const name = document.createElement("span");
  name.textContent = label;
  const copy = document.createElement("button");
  copy.type = "button";
  copy.textContent = t("convert.copy");
  copy.addEventListener("click", async () => {
    const ok = await copyText(value);
    copy.textContent = ok ? t("convert.copied") : t("convert.copy_fail");
    setTimeout(() => (copy.textContent = t("convert.copy")), 1200);
  });
  head.append(name, copy);
  const body = document.createElement("pre");
  body.className = "mono out-value";
  body.textContent = value;
  wrap.append(head, body);
  return wrap;
}

function update() {
  if (!rdkit) return;
  const text = input.value;
  if (!text.trim()) {
    status.textContent = t("convert.prompt");
    results.hidden = true;
    return;
  }
  const mol = parseMol(rdkit, text);
  if (!mol) {
    status.textContent = t("convert.invalid");
    results.hidden = true;
    return;
  }
  try {
    status.textContent = "";
    const inchi = mol.get_inchi();
    const desc = JSON.parse(mol.get_descriptors()) as Record<string, number>;
    const info = molecularFormula(mol.get_json());
    // 2D coordinates are needed for a meaningful MOL block when the input was SMILES
    if (!text.includes("M  END")) mol.set_new_coords(true);
    const rows: [string, string][] = [
      [t("convert.smiles"), mol.get_smiles()],
      [t("convert.cxsmiles"), mol.get_cxsmiles()],
      [t("convert.inchi"), inchi],
      [t("convert.inchikey"), inchi ? rdkit.get_inchikey_for_inchi(inchi) : ""],
      [t("convert.formula"), info.formula],
      [t("convert.exactmass"), desc.exactmw.toFixed(4)],
      [t("convert.molblock"), mol.get_molblock()],
      [t("convert.molblock3000"), mol.get_v3Kmolblock()],
    ];
    outputs.replaceChildren(...rows.filter(([, v]) => v).map(([k, v]) => outputBlock(k, v)));
    results.hidden = false;
  } finally {
    mol.delete();
  }
}

input.addEventListener("input", () => update());
onLocaleChange(() => {
  buildExamples();
  if (!rdkit) status.textContent = t("draw.loading");
  else update();
});

buildExamples();
status.textContent = t("draw.loading");
loadRDKit()
  .then((m) => {
    rdkit = m;
    const fromHash = decodeURIComponent(location.hash.slice(1));
    input.value = fromHash || EXAMPLES[0][1];
    update();
  })
  .catch((e) => {
    status.textContent = t("draw.load_fail", { msg: e instanceof Error ? e.message : String(e) });
  });
