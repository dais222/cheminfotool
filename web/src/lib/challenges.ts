// Puzzle のお題。条件はすべて properties.ts が計算する値だけで判定する。
import type { Properties } from "./properties";

export interface Condition {
  label: string;
  /** 条件を満たすか */
  test: (p: Properties) => boolean;
  /** 今の値（画面表示用） */
  value: (p: Properties) => string;
}

export interface Challenge {
  id: string;
  title: string;
  hint: string;
  conditions: Condition[];
}

const n = (v: number, digits = 2) => (Number.isInteger(v) ? String(v) : v.toFixed(digits));

/** 数値の条件を作る（min・max のどちらか、または両方） */
function range(
  label: string,
  get: (p: Properties) => number,
  { min, max, digits = 2 }: { min?: number; max?: number; digits?: number },
): Condition {
  const limit =
    min !== undefined && max !== undefined
      ? min === max
        ? `ちょうど ${min}`
        : `${min} 〜 ${max}`
      : min !== undefined
        ? `${min} 以上`
        : max === 0
          ? "なし"
          : `${max} 以下`;
  return {
    label: `${label}：${limit}`,
    test: (p) => (min === undefined || get(p) >= min) && (max === undefined || get(p) <= max),
    value: (p) => n(get(p), digits),
  };
}

export const CHALLENGES: Challenge[] = [
  {
    id: "first",
    title: "1. まずは一歩",
    hint: "環のない、小さな分子を作ってみましょう。炭素と酸素だけでも作れます。",
    conditions: [
      range("重原子数", (p) => p.heavyAtoms, { min: 5, max: 10, digits: 0 }),
      range("環の数", (p) => p.rings, { max: 0, digits: 0 }),
    ],
  },
  {
    id: "aromatic",
    title: "2. 芳香環をちょうど 1 つ",
    hint: "小文字で書くと芳香環になります（例：c1ccccc1 はベンゼン）。",
    conditions: [
      range("芳香環の数", (p) => p.aromaticRings, { min: 1, max: 1, digits: 0 }),
      range("分子量", (p) => p.mw, { max: 150 }),
    ],
  },
  {
    id: "hydrophilic",
    title: "3. 水になじむ分子",
    hint: "OH や NH₂ のような極性の基を増やすと cLogP が下がり、TPSA が上がります。",
    conditions: [
      range("cLogP", (p) => p.logp, { max: 0 }),
      range("TPSA", (p) => p.tpsa, { min: 60 }),
      range("重原子数", (p) => p.heavyAtoms, { max: 15, digits: 0 }),
    ],
  },
  {
    id: "lipophilic",
    title: "4. 油になじむ分子",
    hint: "炭素だけの鎖や環を伸ばすと cLogP が上がります。極性の基は減らしましょう。",
    conditions: [
      range("cLogP", (p) => p.logp, { min: 4 }),
      range("TPSA", (p) => p.tpsa, { max: 40 }),
    ],
  },
  {
    id: "donors",
    title: "5. 水素結合ドナーをちょうど 3 つ",
    hint: "ドナーは OH や NH のように、水素がついた O・N です。",
    conditions: [
      range("水素結合ドナー", (p) => p.hbd, { min: 3, max: 3, digits: 0 }),
      range("分子量", (p) => p.mw, { max: 250 }),
    ],
  },
  {
    id: "sp3",
    title: "6. 立体的な分子",
    hint: "Fsp3 は sp3 炭素の割合です。芳香環を使わず、飽和の環や枝分かれを増やします。",
    conditions: [
      range("Fsp3", (p) => p.fsp3, { min: 0.8 }),
      range("環の数", (p) => p.rings, { min: 1, digits: 0 }),
      range("重原子数", (p) => p.heavyAtoms, { min: 8, digits: 0 }),
    ],
  },
  {
    id: "druglike",
    title: "7. 薬らしい分子",
    hint: "大きくしつつ cLogP を上げすぎないのがコツです。環と極性の基を組み合わせます。",
    conditions: [
      range("分子量", (p) => p.mw, { min: 300, max: 400 }),
      range("cLogP", (p) => p.logp, { min: 3, max: 5 }),
      range("水素結合ドナー", (p) => p.hbd, { max: 5, digits: 0 }),
      range("水素結合アクセプター", (p) => p.hba, { max: 10, digits: 0 }),
    ],
  },
];
