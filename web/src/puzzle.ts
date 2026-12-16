import { mountLayout } from "./lib/layout";
import { loadRDKit, parseMol, type RDKit } from "./lib/rdkit";
import { computeProperties } from "./lib/properties";
import { CHALLENGES, type Challenge } from "./lib/challenges";

mountLayout();

const STORAGE_KEY = "cheminfotool.puzzle.cleared";

const input = document.getElementById("smiles") as HTMLInputElement;
const status = document.getElementById("status")!;
const structure = document.getElementById("structure")!;
const title = document.getElementById("challenge-title")!;
const hint = document.getElementById("challenge-hint")!;
const condTable = document.getElementById("conditions") as HTMLTableElement;
const result = document.getElementById("result")!;
const list = document.getElementById("challenge-list")!;
const prevButton = document.getElementById("prev") as HTMLButtonElement;
const nextButton = document.getElementById("next") as HTMLButtonElement;

function loadCleared(): Set<string> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return new Set(raw ? (JSON.parse(raw) as string[]) : []);
  } catch {
    return new Set();
  }
}

function saveCleared(set: Set<string>) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...set]));
  } catch {
    // プライベートモードなどで保存できない場合は記録しないだけ
  }
}

const cleared = loadCleared();
let index = 0;
let rdkit: RDKit | null = null;

function renderList() {
  list.replaceChildren(
    ...CHALLENGES.map((c, i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = `${i + 1}${cleared.has(c.id) ? " ✓" : ""}`;
      b.title = c.title;
      b.className = [i === index ? "current" : "", cleared.has(c.id) ? "done" : ""]
        .filter(Boolean)
        .join(" ");
      b.addEventListener("click", () => select(i));
      return b;
    }),
  );
}

function select(i: number) {
  index = Math.max(0, Math.min(CHALLENGES.length - 1, i));
  const c = CHALLENGES[index];
  title.textContent = c.title;
  hint.textContent = c.hint;
  prevButton.disabled = index === 0;
  nextButton.disabled = index === CHALLENGES.length - 1;
  renderList();
  update();
}

function showConditions(c: Challenge, values: (string | null)[], oks: boolean[]) {
  condTable.replaceChildren(
    ...c.conditions.map((cond, i) => {
      const tr = document.createElement("tr");
      const label = document.createElement("td");
      label.textContent = cond.label;
      const value = document.createElement("td");
      value.className = "num";
      value.textContent = values[i] ?? "—";
      const mark = document.createElement("td");
      if (values[i] !== null) {
        mark.className = oks[i] ? "ok" : "ng";
        mark.textContent = oks[i] ? "OK" : "未達";
      }
      tr.append(label, value, mark);
      return tr;
    }),
  );
}

function update() {
  if (!rdkit) return;
  const c = CHALLENGES[index];
  const smiles = input.value.trim();

  if (!smiles) {
    structure.replaceChildren();
    status.textContent = "SMILES を入力してください。";
    result.textContent = "";
    result.className = "";
    showConditions(c, c.conditions.map(() => null), []);
    return;
  }

  const mol = parseMol(rdkit, smiles);
  if (!mol) {
    structure.replaceChildren();
    status.textContent = "SMILES を読み取れませんでした。";
    result.textContent = "";
    result.className = "";
    showConditions(c, c.conditions.map(() => null), []);
    return;
  }

  try {
    status.textContent = "";
    // RDKit が生成する SVG（入力値は埋め込まれない）
    structure.innerHTML = mol.get_svg(360, 260);
    const p = computeProperties(mol);
    const values = c.conditions.map((cond) => cond.value(p));
    const oks = c.conditions.map((cond) => cond.test(p));
    showConditions(c, values, oks);

    if (oks.every(Boolean)) {
      result.className = "ok";
      result.textContent = "達成！ すべての条件を満たしました。";
      if (!cleared.has(c.id)) {
        cleared.add(c.id);
        saveCleared(cleared);
        renderList();
      }
    } else {
      const left = oks.filter((o) => !o).length;
      result.className = "muted";
      result.textContent = `あと ${left} 項目です。`;
    }
  } finally {
    mol.delete();
  }
}

let timer: number | undefined;
input.addEventListener("input", () => {
  clearTimeout(timer);
  timer = window.setTimeout(update, 150);
});
prevButton.addEventListener("click", () => select(index - 1));
nextButton.addEventListener("click", () => select(index + 1));

loadRDKit()
  .then((m) => {
    rdkit = m;
    rdkit.prefer_coordgen(true);
    select(0);
  })
  .catch((e) => {
    status.textContent = `RDKit を読み込めませんでした: ${e}`;
  });
