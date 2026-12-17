import { mountLayout } from "./lib/layout";
import { loadRDKit, parseMol, type Mol, type RDKit } from "./lib/rdkit";
import { loadEditor, createEditor, type EditorHandle } from "./lib/editor";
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
const editorBoxA = document.getElementById("editor-a")!;
const editorBoxB = document.getElementById("editor-b")!;
const statusA = document.getElementById("status-a")!;
const statusB = document.getElementById("status-b")!;
const kindSelect = document.getElementById("kind") as HTMLSelectElement;
const kindNote = document.getElementById("kind-note")!;
const value = document.getElementById("value")!;
const bar = document.getElementById("bar-fill")!;
const detail = document.getElementById("detail")!;
const allTable = document.getElementById("all-kinds") as HTMLTableElement;
const examples = document.getElementById("examples")!;
const swapButton = document.getElementById("swap") as HTMLButtonElement;

let rdkit: RDKit | null = null;
let editorA: EditorHandle | null = null;
let editorB: EditorHandle | null = null;
let kind: FingerprintKind = "morgan";

for (const k of Object.keys(FINGERPRINT_LABELS) as FingerprintKind[]) {
  const option = document.createElement("option");
  option.value = k;
  option.textContent = FINGERPRINT_LABELS[k];
  kindSelect.append(option);
}
kindSelect.value = kind;

function setBoth(a: string, b: string) {
  inputA.value = a;
  inputB.value = b;
  editorA?.set(a);
  editorB?.set(b);
  update();
}

for (const [label, a, b] of PAIRS) {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = label;
  button.addEventListener("click", () => setBoth(a, b));
  examples.append(button);
}

swapButton.addEventListener("click", () => setBoth(inputB.value, inputA.value));

/** 入力欄の SMILES を Mol にする（呼び出し側で delete する） */
function readMol(input: HTMLInputElement, status: HTMLElement): Mol | null {
  if (!rdkit) return null;
  const smiles = input.value.trim();
  if (!smiles) {
    status.textContent = "分子を描くか、SMILES を入力してください。";
    return null;
  }
  const mol = parseMol(rdkit, smiles);
  if (!mol) {
    status.textContent = "SMILES を読み取れませんでした。";
    return null;
  }
  status.textContent = "";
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

  const molA = readMol(inputA, statusA);
  const molB = readMol(inputB, statusB);
  if (!molA || !molB) {
    molA?.delete();
    molB?.delete();
    clearResult();
    return;
  }

  try {
    const result = tanimoto(fingerprint(molA, kind), fingerprint(molB, kind));
    value.textContent = result.tanimoto.toFixed(3);
    value.className = "sim-value";
    bar.style.width = `${Math.round(result.tanimoto * 100)}%`;
    detail.textContent =
      `共通のビット ${result.common} 個 / どちらかに立つビット ${result.union} 個` +
      `（左だけ ${result.onlyA}、右だけ ${result.onlyB}）`;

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

/** 入力欄に打たれたとき：エディタに反映して計算し直す */
let timer: number | undefined;
for (const [input, getEditor] of [
  [inputA, () => editorA],
  [inputB, () => editorB],
] as const) {
  input.addEventListener("input", () => {
    clearTimeout(timer);
    timer = window.setTimeout(() => {
      getEditor()?.set(input.value);
      update();
    }, 250);
  });
}

kindSelect.addEventListener("change", () => {
  kind = kindSelect.value as FingerprintKind;
  update();
});

Promise.all([loadRDKit(), loadEditor()])
  .then(([m]) => {
    rdkit = m;
    rdkit.prefer_coordgen(true);
    editorA = createEditor({
      container: editorBoxA,
      onChange: (smiles) => {
        inputA.value = smiles;
        update();
      },
    });
    editorB = createEditor({
      container: editorBoxB,
      onChange: (smiles) => {
        inputB.value = smiles;
        update();
      },
    });
    setBoth(PAIRS[0][1], PAIRS[0][2]);
  })
  .catch((e) => {
    statusA.textContent = `読み込みに失敗しました: ${e instanceof Error ? e.message : e}`;
  });
