import { mountLayout } from "./lib/layout";
import { loadRDKit, parseMol, type Mol, type RDKit } from "./lib/rdkit";
import {
  fingerprint,
  tanimoto,
  FINGERPRINT_LABELS,
  FINGERPRINT_NOTES,
  type FingerprintKind,
} from "./lib/similarity";

mountLayout();

const PAIRS: [string, string, string][] = [
  ["アスピリン / アセトアミノフェン", "CC(=O)Oc1ccccc1C(=O)O", "CC(=O)Nc1ccc(O)cc1"],
  ["ベンゼン / ピリジン", "c1ccccc1", "c1ccncc1"],
  ["カフェイン / テオフィリン", "Cn1cnc2c1c(=O)n(C)c(=O)n2C", "Cn1c(=O)c2[nH]cnc2n(C)c1=O"],
  ["エタノール / オクタノール", "CCO", "CCCCCCCCO"],
];

const inputA = document.getElementById("smiles-a") as HTMLInputElement;
const inputB = document.getElementById("smiles-b") as HTMLInputElement;
const structA = document.getElementById("structure-a")!;
const structB = document.getElementById("structure-b")!;
const statusA = document.getElementById("status-a")!;
const statusB = document.getElementById("status-b")!;
const kindSelect = document.getElementById("kind") as HTMLSelectElement;
const kindNote = document.getElementById("kind-note")!;
const value = document.getElementById("value")!;
const bar = document.getElementById("bar-fill")!;
const detail = document.getElementById("detail")!;
const allTable = document.getElementById("all-kinds") as HTMLTableElement;
const examples = document.getElementById("examples")!;

let rdkit: RDKit | null = null;
let kind: FingerprintKind = "morgan";

for (const k of Object.keys(FINGERPRINT_LABELS) as FingerprintKind[]) {
  const option = document.createElement("option");
  option.value = k;
  option.textContent = FINGERPRINT_LABELS[k];
  kindSelect.append(option);
}
kindSelect.value = kind;

for (const [label, a, b] of PAIRS) {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = label;
  button.addEventListener("click", () => {
    inputA.value = a;
    inputB.value = b;
    update();
  });
  examples.append(button);
}

/** 片方の分子を描画し、Mol を返す（呼び出し側で delete する） */
function show(input: HTMLInputElement, target: HTMLElement, status: HTMLElement): Mol | null {
  if (!rdkit) return null;
  const smiles = input.value.trim();
  if (!smiles) {
    target.replaceChildren();
    status.textContent = "SMILES を入力してください。";
    return null;
  }
  const mol = parseMol(rdkit, smiles);
  if (!mol) {
    target.replaceChildren();
    status.textContent = "SMILES を読み取れませんでした。";
    return null;
  }
  status.textContent = "";
  // RDKit が生成する SVG（入力値は埋め込まれない）
  target.innerHTML = mol.get_svg(300, 220);
  return mol;
}

function clearResult() {
  value.textContent = "—";
  value.className = "sim-value muted";
  bar.style.width = "0%";
  detail.textContent = "";
  allTable.replaceChildren();
}

function update() {
  if (!rdkit) return;
  kindNote.textContent = FINGERPRINT_NOTES[kind];

  const molA = show(inputA, structA, statusA);
  const molB = show(inputB, structB, statusB);
  if (!molA || !molB) {
    molA?.delete();
    molB?.delete();
    clearResult();
    return;
  }

  try {
    const result = tanimoto(fingerprint(molA, kind), fingerprint(molB, kind));
    const percent = Math.round(result.tanimoto * 100);
    value.textContent = result.tanimoto.toFixed(3);
    value.className = "sim-value";
    bar.style.width = `${percent}%`;
    detail.textContent =
      `共通のビット ${result.common} 個 / どちらかに立つビット ${result.union} 個` +
      `（左だけ ${result.onlyA}、右だけ ${result.onlyB}）`;

    // 他のフィンガープリントでの値も並べる
    allTable.replaceChildren(
      ...(Object.keys(FINGERPRINT_LABELS) as FingerprintKind[]).map((k) => {
        const t = tanimoto(fingerprint(molA, k), fingerprint(molB, k)).tanimoto;
        const tr = document.createElement("tr");
        if (k === kind) tr.className = "current";
        const name = document.createElement("td");
        name.textContent = FINGERPRINT_LABELS[k];
        const num = document.createElement("td");
        num.className = "num";
        num.textContent = t.toFixed(3);
        tr.append(name, num);
        return tr;
      }),
    );
  } finally {
    molA.delete();
    molB.delete();
  }
}

let timer: number | undefined;
for (const input of [inputA, inputB]) {
  input.addEventListener("input", () => {
    clearTimeout(timer);
    timer = window.setTimeout(update, 150);
  });
}
kindSelect.addEventListener("change", () => {
  kind = kindSelect.value as FingerprintKind;
  update();
});

loadRDKit()
  .then((m) => {
    rdkit = m;
    rdkit.prefer_coordgen(true);
    inputA.value = PAIRS[0][1];
    inputB.value = PAIRS[0][2];
    update();
  })
  .catch((e) => {
    statusA.textContent = `RDKit を読み込めませんでした: ${e}`;
  });
