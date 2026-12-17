// 分子式から構造異性体（constitutional isomers）を列挙する。
//
// 考え方：
//   1. 分子式から重原子の個数と、結合次数の合計 B を決める。
//      水素数 H = Σ(各原子の原子価) - 2B なので、B は分子式から一意に決まる。
//   2. 重原子を 1 個ずつ置いていき、新しい原子を「すでに置いた原子」へ 1 本以上つなぐ。
//      この作り方で、連結なグラフはすべて作れる（重複はあとで除く）。
//   3. できたグラフを RDKit に渡し、正規 SMILES が同じものを同じ分子とみなす。
//
// 重複を除くのに正規 SMILES を使うので、結果に同じ分子が二重に出ることはない。

import type { RDKit } from "./rdkit";

/** 扱える元素と原子価 */
export const VALENCE: Record<string, number> = {
  C: 4,
  N: 3,
  O: 2,
  S: 2,
  P: 3,
  F: 1,
  Cl: 1,
  Br: 1,
  I: 1,
};

export interface Formula {
  /** 重原子の元素と個数 */
  heavy: { element: string; count: number }[];
  hydrogens: number;
}

export type IsomerError =
  | { kind: "empty" }
  | { kind: "invalid" }
  | { kind: "unknown_atoms"; atoms: string[]; supported: string }
  | { kind: "no_heavy" }
  | { kind: "too_many"; count: number; max: number }
  | { kind: "no_match_h" }
  | { kind: "no_match_connect" }
  | { kind: "no_match" };

export type ParseResult =
  | { ok: true; formula: Formula }
  | { ok: false; reason: string; error: IsomerError };

/** "C4H10O" のような分子式を読む */
export function parseFormula(input: string): ParseResult {
  const text = input.trim().replace(/\s+/g, "");
  if (!text) return { ok: false, reason: "分子式を入力してください。", error: { kind: "empty" } };
  if (!/^([A-Z][a-z]?\d*)+$/.test(text))
    return { ok: false, reason: "分子式として読めません（例：C4H10O）。", error: { kind: "invalid" } };

  const counts = new Map<string, number>();
  for (const [, element, digits] of text.matchAll(/([A-Z][a-z]?)(\d*)/g)) {
    const n = digits === "" ? 1 : parseInt(digits, 10);
    if (n === 0) continue;
    counts.set(element, (counts.get(element) ?? 0) + n);
  }

  const hydrogens = counts.get("H") ?? 0;
  counts.delete("H");

  const unknown = [...counts.keys()].filter((e) => !(e in VALENCE));
  if (unknown.length)
    return {
      ok: false,
      reason: `${unknown.join("・")} は扱えません。使えるのは H・${Object.keys(VALENCE).join("・")} です。`,
      error: { kind: "unknown_atoms", atoms: unknown, supported: Object.keys(VALENCE).join("·") },
    };

  const heavy = [...counts.entries()].map(([element, count]) => ({ element, count }));
  if (heavy.length === 0) return { ok: false, reason: "水素以外の原子が必要です。", error: { kind: "no_heavy" } };
  return { ok: true, formula: { heavy, hydrogens } };
}

export interface Limits {
  /** 重原子の上限 */
  maxHeavy: number;
  /** 調べるグラフの上限（これを超えたら打ち切る） */
  maxCandidates: number;
  /** 見つける異性体の上限 */
  maxResults: number;
}

export const DEFAULT_LIMITS: Limits = {
  maxHeavy: 9,
  maxCandidates: 4_000_000,
  maxResults: 3000,
};

export type EnumerateResult =
  | { ok: false; reason: string; error: IsomerError }
  | {
      ok: true;
      smiles: string[];
      /** 上限に達して打ち切ったか */
      truncated: boolean;
      candidates: number;
    };

interface Bond {
  a: number;
  b: number;
  order: number;
}

/** グラフを molblock（V2000）にする */
function toMolblock(elements: string[], bonds: Bond[]): string {
  const p3 = (n: number) => String(n).padStart(3);
  const lines = [
    "",
    "  isomers",
    "",
    `${p3(elements.length)}${p3(bonds.length)}  0  0  0  0  0  0  0  0999 V2000`,
  ];
  for (const e of elements)
    lines.push(`    0.0000    0.0000    0.0000 ${e.padEnd(3)} 0  0  0  0  0  0  0  0  0  0  0  0`);
  for (const { a, b, order } of bonds) lines.push(`${p3(a + 1)}${p3(b + 1)}${p3(order)}  0`);
  lines.push("M  END");
  return lines.join("\n");
}

/**
 * 分子式にあてはまる構造異性体の正規 SMILES を列挙する。
 * onProgress は時々呼ばれる（画面を固めないための中断判定に使う）。
 */
export function enumerateIsomers(
  rdkit: RDKit,
  formula: Formula,
  limits: Limits = DEFAULT_LIMITS,
  shouldStop?: () => boolean,
): EnumerateResult {
  const totalHeavy = formula.heavy.reduce((sum, h) => sum + h.count, 0);
  if (totalHeavy > limits.maxHeavy)
    return {
      ok: false,
      reason: `重原子が ${totalHeavy} 個あります。この画面で扱えるのは ${limits.maxHeavy} 個までです。`,
      error: { kind: "too_many", count: totalHeavy, max: limits.maxHeavy },
    };

  // 原子価の合計から、結合次数の合計 B を求める
  const valenceSum = formula.heavy.reduce((sum, h) => sum + VALENCE[h.element] * h.count, 0);
  const diff = valenceSum - formula.hydrogens;
  if (diff < 0 || diff % 2 !== 0)
    return { ok: false, reason: "この分子式にあてはまる構造はありません（水素の数が合いません）。", error: { kind: "no_match_h" } };
  const totalBondOrder = diff / 2;
  if (totalHeavy > 1 && totalBondOrder < totalHeavy - 1)
    return { ok: false, reason: "この分子式にあてはまる構造はありません（原子がつながりません）。", error: { kind: "no_match_connect" } };
  if (totalHeavy === 1 && totalBondOrder !== 0)
    return { ok: false, reason: "この分子式にあてはまる構造はありません。", error: { kind: "no_match" } };

  // 残っている元素の個数（元素ごと）
  const pool = formula.heavy.map((h) => ({ element: h.element, left: h.count }));

  const elements: string[] = [];
  const freeValence: number[] = []; // 各原子の残り原子価
  const bonds: Bond[] = [];
  const found = new Set<string>();
  const minNeighbor: number[] = []; // 各原子の「より前の隣接原子のうち最小の番号」
  let candidates = 0;
  let truncated = false;
  let usedBondOrder = 0;
  let stopped = false;
  let sinceCheck = 0;

  /** グラフが完成したときの処理 */
  function finish(): void {
    if (usedBondOrder !== totalBondOrder) return;
    candidates++;
    if (candidates > limits.maxCandidates) {
      truncated = true;
      return;
    }
    const mol = rdkit.get_mol(toMolblock(elements, bonds));
    if (!mol) return;
    try {
      if (!mol.is_valid()) return;
      const smiles = mol.get_smiles();
      if (!smiles || smiles.includes(".")) return;
      if (found.size >= limits.maxResults) {
        truncated = true;
        return;
      }
      found.add(smiles);
    } finally {
      mol.delete();
    }
  }

  /** 新しい原子 k から、すでに置いた原子への結合の組み合わせを試す */
  function addBonds(k: number, target: number, placed: number, first: number): void {
    if (truncated || stopped) return;
    if (target >= k) {
      if (first < 0) return; // つながっていない原子は作らない
      // BFS の順序に限定して、同じグラフを何度も作らないようにする。
      // どの連結グラフも、この条件を満たす並べ方を 1 つは持つ。
      if (k >= 2 && first < minNeighbor[k - 1]) return;
      minNeighbor[k] = first;
      place(placed + 1);
      return;
    }
    const maxOrder = Math.min(
      3,
      freeValence[k],
      freeValence[target],
      totalBondOrder - usedBondOrder,
    );
    for (let order = 0; order <= maxOrder; order++) {
      if (order > 0) {
        freeValence[k] -= order;
        freeValence[target] -= order;
        usedBondOrder += order;
        bonds.push({ a: target, b: k, order });
      }
      addBonds(k, target + 1, placed, first < 0 && order > 0 ? target : first);
      if (order > 0) {
        bonds.pop();
        usedBondOrder -= order;
        freeValence[k] += order;
        freeValence[target] += order;
      }
      if (truncated) return;
    }
  }

  /** placed 個まで置き終わった状態から、次の原子を置く */
  function place(placed: number): void {
    if (truncated || stopped) return;
    if (++sinceCheck >= 20000) {
      sinceCheck = 0;
      if (shouldStop?.()) {
        stopped = true;
        return;
      }
    }
    if (placed === totalHeavy) {
      finish();
      return;
    }
    // 残りの結合次数が足りるか。最初の 1 個は結合なしで置けるので、
    // 必要な本数は「残りの原子数 -（まだ 1 個も置いていなければ 1）」。
    const remainingAtoms = totalHeavy - placed;
    const needed = placed === 0 ? remainingAtoms - 1 : remainingAtoms;
    if (totalBondOrder - usedBondOrder < needed) return;

    for (const slot of pool) {
      if (slot.left === 0) continue;
      slot.left--;
      elements.push(slot.element);
      freeValence.push(VALENCE[slot.element]);
      const k = elements.length - 1;
      if (k === 0) {
        minNeighbor[0] = -1;
        place(1);
      } else {
        addBonds(k, 0, placed, -1);
      }
      elements.pop();
      freeValence.pop();
      slot.left++;
      if (truncated) return;
    }
  }

  place(0);

  return {
    ok: true,
    smiles: [...found].sort(),
    truncated: truncated || stopped,
    candidates,
  };
}

export type MoleculeFormula = {
  /** Hill 順（C, H, 残りをアルファベット順）の分子式。電荷があれば末尾に付く */
  formula: string;
  /** 電荷の合計 */
  charge: number;
  /** つながっていない分子の数。塩などでは 2 以上になる */
  fragments: number;
};

/** 分子（RDKit の JSON 表現）から分子式を作る。RDKit の CalcMolFormula と同じ書き方。 */
export function molecularFormula(json: string): MoleculeFormula {
  const graph = (JSON.parse(json) as {
    molecules: {
      atoms: { chg?: number; impHs?: number; z?: number }[];
      bonds?: { atoms: number[] }[];
    }[];
  }).molecules[0];
  const atoms = graph.atoms;
  const counts = new Map<string, number>();
  let charge = 0;
  const add = (element: string, n: number) => {
    if (n > 0) counts.set(element, (counts.get(element) ?? 0) + n);
  };
  for (const atom of atoms) {
    // z は原子番号。省略されている場合は炭素。
    add(ELEMENTS[atom.z ?? 6] ?? `元素${atom.z}`, 1);
    add("H", atom.impHs ?? 0);
    charge += atom.chg ?? 0;
  }
  const order = [...counts.keys()].sort((a, b) => {
    if (a === b) return 0;
    if (a === "C") return -1;
    if (b === "C") return 1;
    if (a === "H") return -1;
    if (b === "H") return 1;
    return a < b ? -1 : 1;
  });
  const n = Math.abs(charge);
  const sign = charge === 0 ? "" : `${charge > 0 ? "+" : "-"}${n > 1 ? n : ""}`;
  return {
    formula: order.map((e) => `${e}${counts.get(e)! > 1 ? counts.get(e) : ""}`).join("") + sign,
    charge,
    fragments: countFragments(atoms.length, graph.bonds ?? []),
  };
}

/** つながっていない分子がいくつあるかを数える */
function countFragments(atomCount: number, bonds: { atoms: number[] }[]): number {
  const parent = Array.from({ length: atomCount }, (_, i) => i);
  const find = (x: number): number => (parent[x] === x ? x : (parent[x] = find(parent[x])));
  for (const bond of bonds) {
    const [a, b] = bond.atoms;
    const ra = find(a);
    const rb = find(b);
    if (ra !== rb) parent[ra] = rb;
  }
  let n = 0;
  for (let i = 0; i < atomCount; i += 1) if (find(i) === i) n += 1;
  return n;
}

/** 原子番号から元素記号へ */
const ELEMENTS: Record<number, string> = Object.fromEntries(
  ("H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se " +
    "Br Kr Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe Cs Ba La Ce Pr Nd Pm Sm Eu Gd Tb " +
    "Dy Ho Er Tm Yb Lu Hf Ta W Re Os Ir Pt Au Hg Tl Pb Bi Po At Rn Fr Ra Ac Th Pa U Np Pu Am Cm " +
    "Bk Cf Es Fm Md No Lr Rf Db Sg Bh Hs Mt Ds Rg Cn Nh Fl Mc Lv Ts Og")
    .split(" ")
    .map((symbol, index) => [index + 1, symbol]),
);
