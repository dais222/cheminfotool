import { mountLayout } from "./lib/layout";
import { loadRDKit, parseMol, type Mol, type RDKit } from "./lib/rdkit";
import { loadEditor, createEditor, type EditorHandle } from "./lib/editor";
import {
  fingerprint,
  tanimoto,
  FINGERPRINT_KINDS,
  type FingerprintKind,
} from "./lib/similarity";
import { t, onLocaleChange } from "./lib/i18n";

mountLayout();

const PAIRS: [string, string, string][] = [
  ["compare.example.0", "CC(=O)Oc1ccccc1C(=O)O", "CC(=O)Nc1ccc(O)cc1"],
  ["compare.example.1", "c1ccccc1", "c1ccncc1"],
  ["compare.example.2", "Cn1cnc2c1c(=O)n(C)c(=O)n2C", "Cn1c(=O)c2[nH]cnc2n(C)c1=O"],
  ["compare.example.3", "CCO", "CCCCCCCCO"],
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
const examplesDiv = document.getElementById("examples")!;
const swapButton = document.getElementById("swap") as HTMLButtonElement;

let rdkit: RDKit | null = null;
let editorA: EditorHandle | null = null;
let editorB: EditorHandle | null = null;
let kind: FingerprintKind = "morgan";

function buildFingerprintSelect() {
  const current = kindSelect.value || kind;
  kindSelect.replaceChildren();
  for (const k of FINGERPRINT_KINDS) {
    const option = document.createElement("option");
    option.value = k;
    option.textContent = t("fp." + k);
    kindSelect.append(option);
  }
  kindSelect.value = current;
  kind = kindSelect.value as FingerprintKind;
}
buildFingerprintSelect();

function buildExamples() {
  examplesDiv.replaceChildren();
  for (const [key, a, b] of PAIRS) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = t(key);
    button.addEventListener("click", () => setBoth(a, b));
    examplesDiv.append(button);
  }
}
buildExamples();

function setBoth(a: string, b: string) {
  inputA.value = a;
  inputB.value = b;
  editorA?.set(a);
  editorB?.set(b);
  update();
}

swapButton.addEventListener("click", () => setBoth(inputB.value, inputA.value));

function readMol(input: HTMLInputElement, status: HTMLElement): Mol | null {
  if (!rdkit) return null;
  const smiles = input.value.trim();
  if (!smiles) {
    status.textContent = t("compare.prompt");
    return null;
  }
  const mol = parseMol(rdkit, smiles);
  if (!mol) {
    status.textContent = t("compare.invalid");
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
  kindNote.textContent = t("fp." + kind + ".note");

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
    detail.textContent = t("compare.detail", {
      common: result.common,
      union: result.union,
      onlyA: result.onlyA,
      onlyB: result.onlyB,
    });

    allTable.replaceChildren(
      ...FINGERPRINT_KINDS.map((k) => {
        const sim = tanimoto(fingerprint(molA, k), fingerprint(molB, k)).tanimoto;
        const tr = document.createElement("tr");
        if (k === kind) tr.className = "current";
        const name = document.createElement("td");
        name.textContent = t("fp." + k);
        const num = document.createElement("td");
        num.className = "num";
        num.textContent = sim.toFixed(3);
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
for (const [inp, getEditor] of [
  [inputA, () => editorA],
  [inputB, () => editorB],
] as const) {
  inp.addEventListener("input", () => {
    clearTimeout(timer);
    timer = window.setTimeout(() => {
      getEditor()?.set(inp.value);
      update();
    }, 250);
  });
}

kindSelect.addEventListener("change", () => {
  kind = kindSelect.value as FingerprintKind;
  update();
});

onLocaleChange(() => {
  buildExamples();
  buildFingerprintSelect();
  if (rdkit) update();
});

statusA.textContent = t("compare.loading");

Promise.all([loadRDKit(), loadEditor()])
  .then(([m]) => {
    rdkit = m;
    rdkit.prefer_coordgen(true);
    statusA.textContent = "";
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
    statusA.textContent = t("compare.load_fail", { msg: e instanceof Error ? e.message : String(e) });
  });
