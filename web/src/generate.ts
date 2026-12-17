import { mountLayout } from "./lib/layout";
import { loadRDKit, withMol, type RDKit } from "./lib/rdkit";
import { parseFormula, enumerateIsomers, molecularFormula, DEFAULT_LIMITS } from "./lib/isomers";
import { loadEditor, createEditor } from "./lib/editor";

mountLayout();

const EXAMPLES = ["C4H10", "C4H10O", "C5H12", "C3H6O", "C6H14", "C6H6", "C5H5N"];

/** 一度に表示する件数 */
const PAGE = 60;
/** 計算を打ち切るまでの時間 */
const TIME_LIMIT_MS = 10_000;

const input = document.getElementById("formula") as HTMLInputElement;
const runButton = document.getElementById("run") as HTMLButtonElement;
const status = document.getElementById("status")!;
const summary = document.getElementById("summary")!;
const results = document.getElementById("results")!;
const moreButton = document.getElementById("more") as HTMLButtonElement;
const examples = document.getElementById("examples")!;
const editorDetails = document.querySelector(".draw-formula") as HTMLDetailsElement;
const editorBox = document.getElementById("editor")!;
const formulaFromEditor = document.getElementById("formula-from-editor")!;
let editorReady = false;

let rdkit: RDKit | null = null;
let current: string[] = [];
let shown = 0;

for (const f of EXAMPLES) {
  const b = document.createElement("button");
  b.type = "button";
  b.textContent = f;
  b.addEventListener("click", () => {
    input.value = f;
    run();
  });
  examples.append(b);
}

function card(smiles: string, index: number): HTMLElement {
  const el = document.createElement("figure");
  el.className = "iso-card";
  const pic = document.createElement("div");
  pic.className = "iso-pic";
  if (rdkit) {
    // RDKit が生成する SVG（入力値は埋め込まれない）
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
  link.textContent = "Draw で開く";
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
  moreButton.textContent = `さらに表示（残り ${current.length - shown} 件）`;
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
    status.textContent = parsed.reason;
    return;
  }

  status.className = "muted";
  status.textContent = "計算中…";

  // 先に「計算中」を描画してから、重い処理に入る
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
      status.textContent = result.reason;
      return;
    }

    current = result.smiles;
    status.className = "muted";
    status.textContent = "";

    if (current.length === 0) {
      status.className = "ng";
      status.textContent = "この分子式にあてはまる構造は見つかりませんでした。";
      return;
    }

    summary.textContent = result.truncated
      ? `${current.length} 件まで見つけたところで打ち切りました（${seconds} 秒）。これがすべてではありません。`
      : `構造異性体は ${current.length} 件です（${seconds} 秒）。`;
    summary.className = result.truncated ? "ng" : "ok";
    showMore();
  }, 20);
}

runButton.addEventListener("click", run);
input.addEventListener("keydown", (e) => {
  if (e.key === "Enter") run();
});
moreButton.addEventListener("click", showMore);

/** 「分子を描いて分子式を取る」を開いたときに、はじめてエディタを読み込む */
editorDetails.addEventListener("toggle", openEditor);

function openEditor() {
  // RDKit がまだなら、読み込みが終わったときにもう一度ここへ来る
  if (!editorDetails.open || editorReady || !rdkit) return;
  editorReady = true;
  formulaFromEditor.textContent = "エディタを読み込み中…";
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
              formulaFromEditor.textContent = `分子式: ${info.formula} — 電荷のある分子は列挙できません。`;
              return;
            }
            if (info.fragments > 1) {
              formulaFromEditor.textContent = `分子式: ${info.formula} — 分子が ${info.fragments} つに分かれています。1 つだけ描いてください。`;
              return;
            }
            formulaFromEditor.textContent = `分子式: ${info.formula}`;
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
      formulaFromEditor.textContent = `エディタを読み込めませんでした: ${e instanceof Error ? e.message : e}`;
    });
}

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
    status.textContent = `RDKit を読み込めませんでした: ${e}`;
  });
