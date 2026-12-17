import type { Mol } from "./rdkit";
import { t } from "./i18n";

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
    { label: t("prop.mw"), value: p.mw, limit: "≤ 500", ok: p.mw <= 500 },
    { label: t("prop.logp"), value: p.logp, limit: "≤ 5", ok: p.logp <= 5 },
    { label: t("prop.hbd"), value: p.hbd, limit: "≤ 5", ok: p.hbd <= 5 },
    { label: t("prop.hba"), value: p.hba, limit: "≤ 10", ok: p.hba <= 10 },
  ];
}
