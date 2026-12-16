// RDKit.js（WebAssembly）の読み込み。3 ページで共有する。
// WASM はビルドに同梱し、外部 CDN からは読み込まない。
import initRDKitModule from "@rdkit/rdkit";
import wasmUrl from "@rdkit/rdkit/dist/RDKit_minimal.wasm?url";

export type RDKit = Awaited<ReturnType<typeof initRDKitModule>>;
export type Mol = NonNullable<ReturnType<RDKit["get_mol"]>>;

let modulePromise: Promise<RDKit> | null = null;

export function loadRDKit(): Promise<RDKit> {
  modulePromise ??= initRDKitModule({ locateFile: () => wasmUrl });
  return modulePromise;
}

/** SMILES を Mol にする。不正な SMILES なら null。使い終わったら mol.delete() すること。 */
export function parseMol(rdkit: RDKit, smiles: string): Mol | null {
  const s = smiles.trim();
  if (!s) return null;
  const mol = rdkit.get_mol(s);
  if (!mol) return null;
  if (!mol.is_valid()) {
    mol.delete();
    return null;
  }
  return mol;
}

/** Mol を使ってから必ず解放する */
export function withMol<T>(rdkit: RDKit, smiles: string, fn: (mol: Mol) => T): T | null {
  const mol = parseMol(rdkit, smiles);
  if (!mol) return null;
  try {
    return fn(mol);
  } finally {
    mol.delete();
  }
}
