import { mountLayout } from "./lib/layout";
import { loadRDKit, withMol, type RDKit } from "./lib/rdkit";
import { parseFormula, enumerateIsomers, molecularFormula, DEFAULT_LIMITS, type IsomerError } from "./lib/isomers";
import { loadEditor, createEditor } from "./lib/editor";
import { t, onLocaleChange } from "./lib/i18n";

mountLayout();

const EXAMPLES = ["C4H10", "C4H10O", "C5H12", "C3H6O", "C6H14", "C6H6", "C5H5N"];

const PAGE = 60;
const TIME_LIMIT_MS = 10_000;

const input = document.getElementById("formula") as HTMLInputElement;
const runButton = document.getElementById("run") as HTMLButtonElement;
const status = document.getElementById("status")!;
const summary = document.getElementById("summary")!;
const results = document.getElementById("results")!;
const moreButton = document.getElementById("more") as HTMLButtonElement;
const examplesDiv = document.getElementById("examples")!;
const editorDetails = document.querySelector(".draw-formula") as HTMLDetailsElement;
const editorBox = document.getElementById("editor")!;
const formulaFromEditor = document.getElementById("formula-from-editor")!;
let editorReady = false;

let rdkit: RDKit | null = null;
let current: string[] = [];
let shown = 0;
let lastSeconds = "0.0";
let lastTruncated = false;

for (const f of EXAMPLES) {
  const b = document.createElement("button");
  b.type = "button";
  b.textContent = f;
  b.addEventListener("click", () => {
    input.value = f;
    run();
  });
  examplesDiv.append(b);
}

function translateError(error: IsomerError): string {
  switch (error.kind) {
    case "empty": return t("gen.err.empty");
    case "invalid": return t("gen.err.invalid");
    case "unknown_atoms": return t("gen.err.unknown_atoms", { atoms: error.atoms.join("・"), supported: error.supported });
    case "no_heavy": return t("gen.err.no_heavy");
    case "too_many": return t("gen.err.too_many", { count: error.count, max: error.max });
    case "no_match_h": return t("gen.err.no_match_h");
    case "no_match_connect": return t("gen.err.no_match_connect");
    case "no_match": return t("gen.err.no_match");
  }
}

function card(smiles: string, index: number): HTMLElement {
  const el = document.createElement("figure");
  el.className = "iso-card";
  const pic = document.createElement("div");
  pic.className = "iso-pic";
  if (rdkit) {
    pic.innerHTML = withMol(rdkit, smiles, (mol) => mol.get_svg(220, 170)) ?? "";
  }
  const caption = document.createElement("figcaption");
  const no = document.createElement("span");
  no.className = "iso-no";
  no.textContent = String(index + 1);
  const text = document.createElement("span");
  text.className = "mono";
  text.textContent = smiles;
  const link = document.createElement("a");
  link.href = `${import.meta.env.BASE_URL}draw/#${encodeURIComponent(smiles)}`;
  link.textContent = t("generate.open_draw");
  link.className = "iso-link";
  caption.append(no, text, link);
  el.append(pic, caption);
  return el;
}

function showMore() {
  const next = current.slice(shown, shown + PAGE);
  const frag = document.createDocumentFragment();
  next.forEach((s, i) => frag.append(card(s, shown + i)));
  results.append(frag);
  shown += next.length;
  moreButton.hidden = shown >= current.length;
  if (!moreButton.hidden) {
    moreButton.textContent = t("generate.more", { count: current.length - shown });
  }
}

function updateSummary() {
  if (current.length === 0) return;
  summary.textContent = lastTruncated
    ? t("generate.truncated", { count: current.length, sec: lastSeconds })
    : t("generate.count", { count: current.length, sec: lastSeconds });
  summary.className = lastTruncated ? "ng" : "ok";
  if (!moreButton.hidden) {
    moreButton.textContent = t("generate.more", { count: current.length - shown });
  }
}

function run() {
  if (!rdkit) return;
  const parsed = parseFormula(input.value);
  results.replaceChildren();
  summary.textContent = "";
  moreButton.hidden = true;
  current = [];
  shown = 0;

  if (!parsed.ok) {
    status.className = "ng";
    status.textContent = translateError(parsed.error);
    return;
  }

  status.className = "muted";
  status.textContent = t("generate.running");

  setTimeout(() => {
    const started = performance.now();
    const deadline = started + TIME_LIMIT_MS;
    const result = enumerateIsomers(
      rdkit!,
      parsed.formula,
      { ...DEFAULT_LIMITS, maxHeavy: 10, maxResults: 2000 },
      () => performance.now() > deadline,
    );
    const seconds = ((performance.now() - started) / 1000).toFixed(1);

    if (!result.ok) {
      status.className = "ng";
      status.textContent = translateError(result.error);
      return;
    }

    current = result.smiles;
    lastSeconds = seconds;
    lastTruncated = result.truncated;
    status.className = "muted";
    status.textContent = "";

    if (current.length === 0) {
      status.className = "ng";
      status.textContent = t("generate.none");
      return;
    }

    updateSummary();
    showMore();
  }, 20);
}

runButton.addEventListener("click", run);
input.addEventListener("keydown", (e) => {
  if (e.key === "Enter") run();
});
moreButton.addEventListener("click", showMore);

editorDetails.addEventListener("toggle", openEditor);

function openEditor() {
  if (!editorDetails.open || editorReady || !rdkit) return;
  editorReady = true;
  formulaFromEditor.textContent = t("generate.editor.loading");
  loadEditor()
    .then(() => {
      formulaFromEditor.textContent = "";
      createEditor({
        container: editorBox,
        onChange: (smiles) => {
          if (!rdkit || !smiles.trim()) return;
          const mol = rdkit.get_mol(smiles);
          if (!mol) return;
          try {
            const info = molecularFormula(mol.get_json());
            if (info.charge !== 0) {
              formulaFromEditor.textContent = t("generate.editor.charged", { formula: info.formula });
              return;
            }
            if (info.fragments > 1) {
              formulaFromEditor.textContent = t("generate.editor.fragmented", { formula: info.formula, n: info.fragments });
              return;
            }
            formulaFromEditor.textContent = t("generate.editor.formula", { formula: info.formula });
            input.value = info.formula;
            run();
          } finally {
            mol.delete();
          }
        },
      });
    })
    .catch((e) => {
      editorReady = false;
      formulaFromEditor.textContent = t("generate.editor.load_fail", { msg: e instanceof Error ? e.message : String(e) });
    });
}

onLocaleChange(() => {
  updateSummary();
  // Re-render "Open in Draw" links in existing cards
  for (const link of results.querySelectorAll<HTMLAnchorElement>("a.iso-link")) {
    link.textContent = t("generate.open_draw");
  }
});

status.textContent = t("generate.loading");

loadRDKit()
  .then((m) => {
    rdkit = m;
    rdkit.prefer_coordgen(true);
    status.textContent = "";
    runButton.disabled = false;
    const fromHash = decodeURIComponent(location.hash.slice(1));
    input.value = fromHash || EXAMPLES[1];
    run();
    openEditor();
  })
  .catch((e) => {
    status.className = "ng";
    status.textContent = t("generate.load_fail", { msg: String(e) });
  });
