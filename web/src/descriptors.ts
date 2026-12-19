import { mountLayout } from "./lib/layout";
import { loadRDKit, parseMol, type RDKit } from "./lib/rdkit";
import { copyText } from "./lib/clipboard";
import { t, onLocaleChange } from "./lib/i18n";

mountLayout();

const EXAMPLES: [string, string][] = [
  [
    "descriptors.example.drugs",
    "aspirin CC(=O)Oc1ccccc1C(=O)O\ncaffeine Cn1cnc2c1c(=O)n(C)c(=O)n2C\nibuprofen CC(C)Cc1ccc(cc1)C(C)C(=O)O\nacetaminophen CC(=O)Nc1ccc(O)cc1",
  ],
  ["descriptors.example.alcohols", "CO\nCCO\nCCCO\nCCCCO"],
];
const MAX_MOLECULES = 500;

const input = document.getElementById("input") as HTMLTextAreaElement;
const status = document.getElementById("status")!;
const results = document.getElementById("results")!;
const table = document.getElementById("table") as HTMLTableElement;
const examplesDiv = document.getElementById("examples")!;
const copyBtn = document.getElementById("copy-csv") as HTMLButtonElement;
const downloadBtn = document.getElementById("download-csv") as HTMLButtonElement;

let rdkit: RDKit | null = null;
let csv = "";

function buildExamples() {
  examplesDiv.replaceChildren();
  for (const [key, text] of EXAMPLES) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = t(key);
    b.addEventListener("click", () => {
      input.value = text;
      update();
    });
    examplesDiv.append(b);
  }
}

const num = (v: number) => (Number.isInteger(v) ? String(v) : String(Number(v.toPrecision(6))));
const csvCell = (s: string) => (/[",\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s);

/** A line is "SMILES" or "SMILES name" (SMILES never contains whitespace). */
function parseLine(line: string): { smiles: string; name: string } {
  const [smiles, ...rest] = line.trim().split(/\s+/);
  // "name SMILES" order is also common; use the part that parses, preferring SMILES first
  return { smiles, name: rest.join(" ") };
}

function update() {
  if (!rdkit) return;
  const lines = input.value.split("\n").filter((l) => l.trim());
  if (lines.length === 0) {
    status.textContent = t("descriptors.prompt");
    results.hidden = true;
    return;
  }
  const rows: { name: string; smiles: string; d: Record<string, number> | null }[] = [];
  for (const line of lines.slice(0, MAX_MOLECULES)) {
    let { smiles, name } = parseLine(line);
    let mol = parseMol(rdkit, smiles);
    // Accept "name SMILES" too: if the first token fails, try the last one.
    if (!mol && name) {
      const parts = line.trim().split(/\s+/);
      const alt = parts[parts.length - 1];
      const altMol = parseMol(rdkit, alt);
      if (altMol) {
        mol = altMol;
        name = parts.slice(0, -1).join(" ");
        smiles = alt;
      }
    }
    if (!mol) {
      rows.push({ name, smiles, d: null });
      continue;
    }
    try {
      rows.push({ name, smiles, d: JSON.parse(mol.get_descriptors()) as Record<string, number> });
    } finally {
      mol.delete();
    }
  }
  const valid = rows.filter((r) => r.d);
  const invalid = rows.length - valid.length;
  const notes = [t("descriptors.count", { ok: valid.length, ng: invalid })];
  if (lines.length > MAX_MOLECULES) notes.push(t("descriptors.truncated", { max: MAX_MOLECULES }));
  status.textContent = notes.join(" ");
  if (valid.length === 0) {
    results.hidden = true;
    return;
  }

  const keys = Object.keys(valid[0].d!);
  const header = ["name", "smiles", ...keys];
  const body = rows.map((r) => [
    r.name,
    r.smiles,
    ...keys.map((k) => (r.d ? num(r.d[k]) : "")),
  ]);
  csv = [header, ...body].map((r) => r.map(csvCell).join(",")).join("\n") + "\n";

  const thead = document.createElement("thead");
  const hr = document.createElement("tr");
  for (const h of header) {
    const th = document.createElement("th");
    th.textContent = h;
    hr.append(th);
  }
  thead.append(hr);
  const tbody = document.createElement("tbody");
  rows.forEach((r, i) => {
    const tr = document.createElement("tr");
    if (!r.d) tr.className = "ng";
    body[i].forEach((cell, j) => {
      const td = document.createElement("td");
      td.textContent = cell;
      if (j >= 2) td.className = "num";
      tr.append(td);
    });
    tbody.append(tr);
  });
  table.replaceChildren(thead, tbody);
  results.hidden = false;
}

copyBtn.addEventListener("click", async () => {
  const ok = await copyText(csv);
  copyBtn.textContent = ok ? t("convert.copied") : t("convert.copy_fail");
  setTimeout(() => (copyBtn.textContent = t("descriptors.copy")), 1200);
});
downloadBtn.addEventListener("click", () => {
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = "descriptors.csv";
  a.click();
  URL.revokeObjectURL(url);
});

let timer: number | undefined;
input.addEventListener("input", () => {
  clearTimeout(timer);
  timer = window.setTimeout(update, 250);
});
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
    input.value = EXAMPLES[0][1];
    update();
  })
  .catch((e) => {
    status.textContent = t("draw.load_fail", { msg: e instanceof Error ? e.message : String(e) });
  });
