// フィンガープリント同士の Tanimoto 係数（谷本係数）を計算する。
//
// RDKit.js が返すのはビットを詰めた Uint8Array なので、
// 立っているビットの数を数えて Tanimoto = |A∩B| / |A∪B| を求める。
import type { Mol } from "./rdkit";

export type FingerprintKind = "morgan" | "rdkit" | "atompair" | "topological" | "maccs";

export const FINGERPRINT_KINDS: FingerprintKind[] = [
  "morgan",
  "rdkit",
  "atompair",
  "topological",
  "maccs",
];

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
