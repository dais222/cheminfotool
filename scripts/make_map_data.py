"""化学空間マップ用のデータを作る。

部品（骨格と置換基）を組み合わせて分子を作り、Morgan フィンガープリントから
UMAP で 2D 座標を計算して web/public/data/map.json に書き出す。

生成した分子は実在の化合物ではない（偶然一致するものは含まれうる）。
データは自作なのでライセンスはコードと同じ MIT。DATA_LICENSES.md を参照。

使い方:
    source env.sh
    uv run python scripts/make_map_data.py
"""

from __future__ import annotations

import json
from datetime import date
from pathlib import Path

import numpy as np
from rdkit import Chem, RDLogger
from rdkit.Chem import Crippen, Descriptors, rdFingerprintGenerator
from rdkit.Chem import rdMolDescriptors as rd

RDLogger.DisableLog("rdApp.*")

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "web" / "public" / "data" / "map.json"

SEED = 20261217

# 骨格：[*:1] と [*:2] の位置に置換基がつく
SCAFFOLDS = [
    "[*:1]c1ccc([*:2])cc1",
    "[*:1]c1ccc([*:2])nc1",
    "[*:1]c1cnc([*:2])cn1",
    "[*:1]c1ccc2ccccc2c1[*:2]",
    "[*:1]C1CCC([*:2])CC1",
    "[*:1]C1CCN([*:2])CC1",
    "[*:1]C1CCOC1[*:2]",
    "[*:1]c1ccc(cc1)-c1ccc([*:2])cc1",
    "[*:1]c1ccc(cc1)C(=O)[*:2]",
    "[*:1]c1ccc(cc1)N[*:2]",
    "[*:1]c1ccc(cc1)O[*:2]",
    "[*:1]C(=O)N[*:2]",
    "[*:1]C(=O)O[*:2]",
    "[*:1]NC(=O)C[*:2]",
    "[*:1]c1cc(no1)[*:2]",
    "[*:1]c1csc(n1)[*:2]",
    "[*:1]C1CC1[*:2]",
    "[*:1]c1ccsc1[*:2]",
    "[*:1]N1CCN(CC1)[*:2]",
    "[*:1]C1CCCCC1[*:2]",
]

# 置換基：結合手に 1 本でつながる部分構造（"" は水素）
SUBSTITUENTS = [
    "",
    "C",
    "CC",
    "CCC",
    "C(C)C",
    "CCCC",
    "C(C)(C)C",
    "O",
    "OC",
    "OCC",
    "N",
    "NC",
    "N(C)C",
    "F",
    "Cl",
    "Br",
    "C#N",
    "C(F)(F)F",
    "C(=O)C",
    "C(=O)O",
    "C(=O)N",
    "C(=O)OC",
    "S(=O)(=O)N",
    "SC",
    "c1ccccc1",
    "Cc1ccccc1",
    "N1CCCCC1",
    "N1CCOCC1",
    "CO",
    "CCO",
    "CN",
    "CC(=O)O",
]

# 生成した分子に課す上限・下限（極端なものを除く）
MIN_HEAVY, MAX_HEAVY = 6, 40
MAX_MW = 600.0


MAX_RING_SIZE = 7

# 目標とする分子数（多すぎると JSON が重く、マップも見づらくなるため間引く）
TARGET_COUNT = 4000


def _fragment(label: int, smiles: str) -> Chem.Mol | None:
    """置換基を [*:label] 付きの分子にする。"""
    return Chem.MolFromSmiles(f"[*:{label}]" + (smiles if smiles else "[H]"))


def build_molecules() -> list[str]:
    """骨格と置換基の全組み合わせから、妥当な分子の正規 SMILES を集める。

    SMILES の文字列結合では環番号が衝突して別の分子になるため、
    RDKit の molzip で結合する。
    """
    subs1 = {s: _fragment(1, s) for s in SUBSTITUENTS}
    subs2 = {s: _fragment(2, s) for s in SUBSTITUENTS}
    seen: set[str] = set()

    for scaffold_smiles in SCAFFOLDS:
        scaffold = Chem.MolFromSmiles(scaffold_smiles)
        if scaffold is None:
            raise ValueError(f"骨格の SMILES が不正です: {scaffold_smiles}")
        for a, frag1 in subs1.items():
            for b, frag2 in subs2.items():
                if frag1 is None or frag2 is None:
                    continue
                try:
                    mol = Chem.molzip(Chem.molzip(scaffold, frag1), frag2)
                    mol = Chem.RemoveHs(mol)
                    smiles = Chem.MolToSmiles(mol)
                except Exception:
                    continue
                if not smiles or "*" in smiles or "." in smiles:
                    continue
                mol = Chem.MolFromSmiles(smiles)
                if mol is None:
                    continue
                if not MIN_HEAVY <= mol.GetNumHeavyAtoms() <= MAX_HEAVY:
                    continue
                if Descriptors.MolWt(mol) > MAX_MW:
                    continue
                if any(len(r) > MAX_RING_SIZE for r in mol.GetRingInfo().AtomRings()):
                    continue
                seen.add(smiles)
    return sorted(seen)


def thin_out(smiles_list: list[str], target: int) -> list[str]:
    """件数が多すぎるときに等間隔で間引く（seed と件数が同じなら毎回同じ結果）。"""
    if len(smiles_list) <= target:
        return smiles_list
    rng = np.random.default_rng(SEED)
    idx = np.sort(rng.choice(len(smiles_list), size=target, replace=False))
    return [smiles_list[i] for i in idx]


def fingerprints(smiles_list: list[str]) -> np.ndarray:
    gen = rdFingerprintGenerator.GetMorganGenerator(radius=2, fpSize=2048)
    rows = [gen.GetFingerprintAsNumPy(Chem.MolFromSmiles(s)) for s in smiles_list]
    return np.array(rows, dtype=np.uint8)


def main() -> None:
    smiles_list = build_molecules()
    print(f"分子を {len(smiles_list)} 個生成しました")
    smiles_list = thin_out(smiles_list, TARGET_COUNT)
    print(f"マップに使うのは {len(smiles_list)} 個です")

    fps = fingerprints(smiles_list)
    print(f"フィンガープリント: {fps.shape}")

    # UMAP は import に時間がかかるのでここで読み込む
    import umap

    reducer = umap.UMAP(
        n_neighbors=15,
        min_dist=0.1,
        metric="jaccard",
        random_state=SEED,
        verbose=True,
    )
    coords = reducer.fit_transform(fps)

    # 座標を 0〜1 に正規化（表示側で扱いやすくするため）
    lo, hi = coords.min(axis=0), coords.max(axis=0)
    coords = (coords - lo) / (hi - lo)

    molecules = []
    for s, (x, y) in zip(smiles_list, coords):
        mol = Chem.MolFromSmiles(s)
        molecules.append(
            {
                "s": s,
                "x": round(float(x), 4),
                "y": round(float(y), 4),
                "mw": round(Descriptors.MolWt(mol), 1),
                "logp": round(Crippen.MolLogP(mol), 2),
                "tpsa": round(Descriptors.TPSA(mol), 1),
                "ar": rd.CalcNumAromaticRings(mol),
            }
        )

    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(
        json.dumps(
            {
                "generated": date.today().isoformat(),
                "source": "scripts/make_map_data.py",
                "note": "骨格と置換基の組み合わせで生成した分子。実在の化合物ではない。",
                "license": "MIT",
                "seed": SEED,
                "count": len(molecules),
                "molecules": molecules,
            },
            ensure_ascii=False,
            separators=(",", ":"),
        ),
        encoding="utf-8",
    )
    size_kb = OUT.stat().st_size / 1024
    print(f"書き出しました: {OUT.relative_to(ROOT)}（{size_kb:.0f} KB, {len(molecules)} 分子）")


if __name__ == "__main__":
    main()
