// フィンガープリント同士の Tanimoto 係数（谷本係数）を計算する。
//
// RDKit.js が返すのはビットを詰めた Uint8Array なので、
// 立っているビットの数を数えて Tanimoto = |A∩B| / |A∪B| を求める。
import type { Mol } from "./rdkit";

export type FingerprintKind = "morgan" | "rdkit" | "atompair" | "topological" | "maccs";

export const FINGERPRINT_LABELS: Record<FingerprintKind, string> = {
  morgan: "Morgan（ECFP4 相当）",
  rdkit: "RDKit（経路ベース）",
  atompair: "Atom pair",
  topological: "Topological torsion",
  maccs: "MACCS keys（166 ビット）",
};

export const FINGERPRINT_NOTES: Record<FingerprintKind, string> = {
  morgan: "各原子のまわりの環境を見る。最も広く使われる。",
  rdkit: "分子内の経路をたどる。骨格の近さを見る。",
  atompair: "2 原子の組と距離を見る。",
  topological: "4 原子のつながり（ねじれ）を見る。",
  maccs: "あらかじめ決めた 166 個の部分構造の有無。",
};

const BIT_COUNT = new Uint8Array(256);
for (let i = 0; i < 256; i++) BIT_COUNT[i] = (i & 1) + BIT_COUNT[i >> 1];

export function fingerprint(mol: Mol, kind: FingerprintKind, nBits = 2048): Uint8Array {
  const details = JSON.stringify({ radius: 2, nBits });
  switch (kind) {
    case "morgan":
      return mol.get_morgan_fp_as_uint8array(details) as Uint8Array;
    case "rdkit":
      return mol.get_rdkit_fp_as_uint8array(JSON.stringify({ nBits })) as Uint8Array;
    case "atompair":
      return mol.get_atom_pair_fp_as_uint8array(JSON.stringify({ nBits })) as Uint8Array;
    case "topological":
      return mol.get_topological_torsion_fp_as_uint8array(JSON.stringify({ nBits })) as Uint8Array;
    case "maccs":
      return mol.get_maccs_fp_as_uint8array() as Uint8Array;
  }
}

export interface Similarity {
  /** Tanimoto 係数（0〜1） */
  tanimoto: number;
  /** 両方に立っているビット数 */
  common: number;
  /** どちらかに立っているビット数 */
  union: number;
  onlyA: number;
  onlyB: number;
}

export function tanimoto(a: Uint8Array, b: Uint8Array): Similarity {
  if (a.length !== b.length) throw new Error("フィンガープリントの長さが違います");
  let common = 0;
  let union = 0;
  let countA = 0;
  let countB = 0;
  for (let i = 0; i < a.length; i++) {
    common += BIT_COUNT[a[i] & b[i]];
    union += BIT_COUNT[a[i] | b[i]];
    countA += BIT_COUNT[a[i]];
    countB += BIT_COUNT[b[i]];
  }
  return {
    tanimoto: union === 0 ? 0 : common / union,
    common,
    union,
    onlyA: countA - common,
    onlyB: countB - common,
  };
}
