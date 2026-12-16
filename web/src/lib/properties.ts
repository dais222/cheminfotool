// 物性値と Lipinski の 5 の法則（Draw と Puzzle で共有）
import type { Mol } from "./rdkit";

export interface Properties {
  mw: number;
  logp: number;
  hbd: number;
  hba: number;
  tpsa: number;
  rotb: number;
  rings: number;
  aromaticRings: number;
  heavyAtoms: number;
  fsp3: number;
}

export function computeProperties(mol: Mol): Properties {
  const d = JSON.parse(mol.get_descriptors()) as Record<string, number>;
  return {
    mw: d.amw,
    logp: d.CrippenClogP,
    hbd: d.lipinskiHBD,
    hba: d.lipinskiHBA,
    tpsa: d.tpsa,
    rotb: d.NumRotatableBonds,
    rings: d.NumRings,
    aromaticRings: d.NumAromaticRings,
    heavyAtoms: d.NumHeavyAtoms,
    fsp3: d.FractionCSP3,
  };
}

export interface Rule {
  label: string;
  value: number;
  limit: string;
  ok: boolean;
}

export function lipinski(p: Properties): Rule[] {
  return [
    { label: "分子量", value: p.mw, limit: "≤ 500", ok: p.mw <= 500 },
    { label: "cLogP", value: p.logp, limit: "≤ 5", ok: p.logp <= 5 },
    { label: "水素結合ドナー", value: p.hbd, limit: "≤ 5", ok: p.hbd <= 5 },
    { label: "水素結合アクセプター", value: p.hba, limit: "≤ 10", ok: p.hba <= 10 },
  ];
}
