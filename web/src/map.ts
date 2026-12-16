import { mountLayout } from "./lib/layout";
import { loadRDKit, withMol, type RDKit } from "./lib/rdkit";

mountLayout();

interface Molecule {
  s: string; // SMILES
  x: number; // 0〜1
  y: number;
  mw: number;
  logp: number;
  tpsa: number;
  ar: number; // 芳香環の数
}

interface MapData {
  generated: string;
  note: string;
  count: number;
  molecules: Molecule[];
}

type ColorKey = "logp" | "mw" | "tpsa" | "ar";

const COLOR_LABELS: Record<ColorKey, string> = {
  logp: "cLogP",
  mw: "分子量",
  tpsa: "TPSA",
  ar: "芳香環の数",
};

const canvas = document.getElementById("map") as HTMLCanvasElement;
const ctx = canvas.getContext("2d")!;
const status = document.getElementById("status")!;
const tooltip = document.getElementById("tooltip")!;
const tipStructure = document.getElementById("tip-structure")!;
const tipText = document.getElementById("tip-text")!;
const colorSelect = document.getElementById("color-by") as HTMLSelectElement;
const legend = document.getElementById("legend")!;
const resetButton = document.getElementById("reset") as HTMLButtonElement;
const note = document.getElementById("note")!;

let molecules: Molecule[] = [];
let rdkit: RDKit | null = null;
let colorBy: ColorKey = "logp";
let range: { min: number; max: number } = { min: 0, max: 1 };

// 表示の変換（拡大率と平行移動）
let scale = 1;
let offsetX = 0;
let offsetY = 0;

/** 0〜1 の値を青→灰→赤に割り当てる */
function colorFor(t: number): string {
  const c = Math.max(0, Math.min(1, t));
  const r = Math.round(60 + 175 * c);
  const b = Math.round(235 - 175 * c);
  const g = Math.round(90 + 60 * (1 - Math.abs(c - 0.5) * 2));
  return `rgb(${r},${g},${b})`;
}

function valueOf(m: Molecule): number {
  return m[colorBy];
}

function updateRange() {
  const values = molecules.map(valueOf);
  range = { min: Math.min(...values), max: Math.max(...values) };
  const steps = 5;
  legend.replaceChildren(
    ...Array.from({ length: steps }, (_, i) => {
      const t = i / (steps - 1);
      const span = document.createElement("span");
      const swatch = document.createElement("i");
      swatch.style.background = colorFor(t);
      const v = range.min + (range.max - range.min) * t;
      span.append(swatch, document.createTextNode(Number.isInteger(v) ? String(v) : v.toFixed(1)));
      return span;
    }),
  );
}

function resize() {
  const dpr = window.devicePixelRatio || 1;
  const rect = canvas.getBoundingClientRect();
  canvas.width = Math.round(rect.width * dpr);
  canvas.height = Math.round(rect.height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  draw();
}

/** データ座標（0〜1）を画面座標に変換 */
function toScreen(m: Molecule): [number, number] {
  const rect = canvas.getBoundingClientRect();
  const pad = 24;
  const w = rect.width - pad * 2;
  const h = rect.height - pad * 2;
  return [pad + (m.x * w) * scale + offsetX, pad + (m.y * h) * scale + offsetY];
}

function draw() {
  const rect = canvas.getBoundingClientRect();
  ctx.clearRect(0, 0, rect.width, rect.height);
  const span = range.max - range.min || 1;
  const r = Math.max(1.5, 2.2 * Math.sqrt(scale));
  for (const m of molecules) {
    const [x, y] = toScreen(m);
    if (x < -10 || y < -10 || x > rect.width + 10 || y > rect.height + 10) continue;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = colorFor((valueOf(m) - range.min) / span);
    ctx.fill();
  }
}

function nearest(px: number, py: number): Molecule | null {
  let best: Molecule | null = null;
  let bestDist = 12 * 12;
  for (const m of molecules) {
    const [x, y] = toScreen(m);
    const d = (x - px) ** 2 + (y - py) ** 2;
    if (d < bestDist) {
      bestDist = d;
      best = m;
    }
  }
  return best;
}

function showTooltip(m: Molecule, px: number, py: number) {
  const rect = canvas.getBoundingClientRect();
  tooltip.hidden = false;
  tooltip.style.left = `${Math.min(px + 14, rect.width - 260)}px`;
  tooltip.style.top = `${Math.min(py + 14, rect.height - 220)}px`;
  if (rdkit) {
    // RDKit が生成する SVG（データ側の値は埋め込まれない）
    const svg = withMol(rdkit, m.s, (mol) => mol.get_svg(200, 150));
    tipStructure.innerHTML = svg ?? "";
  }
  tipText.replaceChildren(
    ...[
      m.s,
      `分子量 ${m.mw}`,
      `cLogP ${m.logp}`,
      `TPSA ${m.tpsa}`,
      `芳香環 ${m.ar}`,
    ].map((line) => {
      const div = document.createElement("div");
      div.textContent = line;
      return div;
    }),
  );
}

canvas.addEventListener("mousemove", (e) => {
  const rect = canvas.getBoundingClientRect();
  const px = e.clientX - rect.left;
  const py = e.clientY - rect.top;
  const m = nearest(px, py);
  if (m) showTooltip(m, px, py);
  else tooltip.hidden = true;
});
canvas.addEventListener("mouseleave", () => (tooltip.hidden = true));

canvas.addEventListener("wheel", (e) => {
  e.preventDefault();
  const rect = canvas.getBoundingClientRect();
  const px = e.clientX - rect.left;
  const py = e.clientY - rect.top;
  const factor = Math.exp(-e.deltaY * 0.002);
  const next = Math.max(1, Math.min(40, scale * factor));
  const k = next / scale;
  // ポインタ位置を中心に拡大する
  offsetX = px - (px - offsetX) * k;
  offsetY = py - (py - offsetY) * k;
  scale = next;
  draw();
}, { passive: false });

let dragging = false;
let lastX = 0;
let lastY = 0;
canvas.addEventListener("mousedown", (e) => {
  dragging = true;
  lastX = e.clientX;
  lastY = e.clientY;
  canvas.classList.add("dragging");
});
window.addEventListener("mouseup", () => {
  dragging = false;
  canvas.classList.remove("dragging");
});
window.addEventListener("mousemove", (e) => {
  if (!dragging) return;
  offsetX += e.clientX - lastX;
  offsetY += e.clientY - lastY;
  lastX = e.clientX;
  lastY = e.clientY;
  draw();
});

resetButton.addEventListener("click", () => {
  scale = 1;
  offsetX = 0;
  offsetY = 0;
  draw();
});

colorSelect.addEventListener("change", () => {
  colorBy = colorSelect.value as ColorKey;
  updateRange();
  draw();
});

window.addEventListener("resize", resize);

for (const key of Object.keys(COLOR_LABELS) as ColorKey[]) {
  const option = document.createElement("option");
  option.value = key;
  option.textContent = COLOR_LABELS[key];
  colorSelect.append(option);
}
colorSelect.value = colorBy;

Promise.all([
  fetch(`${import.meta.env.BASE_URL}data/map.json`).then((r) => {
    if (!r.ok) throw new Error(`データを読み込めませんでした (${r.status})`);
    return r.json() as Promise<MapData>;
  }),
  loadRDKit(),
])
  .then(([data, m]) => {
    rdkit = m;
    molecules = data.molecules;
    note.textContent = `${data.count} 分子・${data.generated} 生成。${data.note}`;
    status.textContent = "";
    updateRange();
    resize();
  })
  .catch((e) => {
    status.textContent = `読み込みに失敗しました: ${e instanceof Error ? e.message : e}`;
  });
