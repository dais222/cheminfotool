import { mountLayout } from "./lib/layout";
import { loadRDKit, parseMol, type RDKit } from "./lib/rdkit";
import { loadEditor, createEditor, type EditorHandle } from "./lib/editor";
import { computeProperties, lipinski, type Properties } from "./lib/properties";
import { computeQed, QED_KEYS, QED_LABELS } from "./lib/qed";

mountLayout();

const EXAMPLES: [string, string][] = [
  ["アスピリン", "CC(=O)Oc1ccccc1C(=O)O"],
  ["カフェイン", "Cn1cnc2c1c(=O)n(C)c(=O)n2C"],
  ["イブプロフェン", "CC(C)Cc1ccc(cc1)C(C)C(=O)O"],
  ["アセトアミノフェン", "CC(=O)Nc1ccc(O)cc1"],
  ["ベンゼン", "c1ccccc1"],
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

const examples = document.getElementById("examples")!;
for (const [name, smi] of EXAMPLES) {
  const b = document.createElement("button");
  b.type = "button";
  b.textContent = name;
  b.addEventListener("click", () => {
    input.value = smi;
    editor?.set(smi);
    update();
  });
  examples.append(b);
}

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
    row("分子量", fmt(p.mw)),
    row("cLogP（Crippen）", fmt(p.logp)),
    row("TPSA（Å²）", fmt(p.tpsa)),
    row("水素結合ドナー", fmt(p.hbd)),
    row("水素結合アクセプター", fmt(p.hba)),
    row("回転可能結合", fmt(p.rotb)),
    row("環の数", fmt(p.rings)),
    row("芳香環の数", fmt(p.aromaticRings)),
    row("重原子数", fmt(p.heavyAtoms)),
    row("Fsp3", fmt(p.fsp3)),
  );
  const rules = lipinski(p);
  lipinskiTable.replaceChildren(
    ...rules.map((r) => {
      const tr = row(r.label, fmt(r.value), r.limit);
      const mark = document.createElement("td");
      mark.className = r.ok ? "ok" : "ng";
      mark.textContent = r.ok ? "OK" : "超過";
      tr.append(mark);
      return tr;
    }),
  );
  const violations = rules.filter((r) => !r.ok).length;
  lipinskiSummary.className = violations <= 1 ? "ok" : "ng";
  lipinskiSummary.textContent =
    violations === 0
      ? "すべての条件を満たしています。"
      : `${violations} 項目が基準を超えています（1 項目までなら一般に許容とされます）。`;
}

function showQed(mol: Parameters<typeof computeProperties>[0]) {
  const { score, properties, desirability } = computeQed(rdkit!, mol);
  qedValue.textContent = score.toFixed(3);
  qedBar.style.width = `${Math.round(score * 100)}%`;
  qedTable.replaceChildren(
    ...QED_KEYS.map((key) => {
      const tr = document.createElement("tr");
      const label = document.createElement("td");
      label.textContent = QED_LABELS[key];
      const raw = document.createElement("td");
      raw.className = "num";
      raw.textContent = fmt(properties[key]);
      const good = document.createElement("td");
      good.className = "num";
      good.textContent = desirability[key].toFixed(2);
      tr.append(label, raw, good);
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
  if (!smiles.trim()) return clear("分子を描くか、SMILES を入力してください。");
  const mol = parseMol(rdkit, smiles);
  if (!mol) return clear("SMILES を読み取れませんでした。");
  try {
    status.textContent = "";
    canonical.textContent = `正規 SMILES: ${mol.get_smiles()}`;
    showProps(computeProperties(mol));
    showQed(mol);
  } finally {
    mol.delete();
  }
}

let timer: number | undefined;
input.addEventListener("input", () => {
  clearTimeout(timer);
  timer = window.setTimeout(() => {
    editor?.set(input.value);
    update();
  }, 250);
});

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
  .catch((e) => clear(`読み込みに失敗しました: ${e instanceof Error ? e.message : e}`));
