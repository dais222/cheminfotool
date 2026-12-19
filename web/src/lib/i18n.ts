export type Locale = "ja" | "en";

const TRANSLATIONS: Record<Locale, Record<string, string>> = {
  ja: {
    // layout
    "nav.licenses": "ライセンス",
    "footer.disclaimer":
      "表示される値は参考値です。医療・安全性の判断には使えません。",

    // home
    "home.subtitle":
      "ブラウザだけで動くケモインフォマティクスの遊び場。計算はすべてこの端末の中で行われます。",
    "home.draw.desc":
      "分子を描くか SMILES を入力すると、物性値と Lipinski の 5 の法則、QED をリアルタイムに表示します。",
    "home.generate.desc":
      "分子式を入力すると、その式にあてはまる構造（構造異性体）をすべて列挙します。",
    "home.compare.desc":
      "2 つの分子の似ている度合い（Tanimoto 係数）を計算します。",

    // draw
    "draw.subtitle":
      "分子をマウスで描くか、SMILES を入力すると、物性値をこの端末の中で計算して表示します。",
    "draw.smiles.placeholder": "例: CC(=O)Oc1ccccc1C(=O)O",
    "draw.props.heading": "物性値",
    "draw.lipinski.heading": "Lipinski の 5 の法則",
    "draw.qed.heading": "薬らしさ（QED）",
    "draw.qed.desc":
      "0〜1 の値で、1 に近いほど「よくある薬に似ている」ことを表します。右端は各項目の望ましさ（0〜1）です。",
    "draw.loading": "RDKit を読み込み中…",
    "draw.canonical": "正規 SMILES: ",
    "draw.prompt": "分子を描くか、SMILES を入力してください。",
    "draw.invalid": "SMILES を読み取れませんでした。",
    "draw.load_fail": "読み込みに失敗しました: {msg}",
    "draw.example.0": "アスピリン",
    "draw.example.1": "カフェイン",
    "draw.example.2": "イブプロフェン",
    "draw.example.3": "アセトアミノフェン",
    "draw.example.4": "ベンゼン",

    // generate
    "generate.subtitle":
      "分子式を入力すると、その式にあてはまる構造（構造異性体）をすべて列挙します。計算はこの端末の中で行います。重原子 10 個までが目安です。",
    "generate.formula.label": "分子式",
    "generate.formula.placeholder": "例: C4H10O",
    "generate.run": "列挙する",
    "generate.draw.summary": "分子を描いて分子式を取る",
    "generate.draw.hint":
      "描いた分子の分子式が上の欄に入ります。その異性体をすべて見られます。",
    "generate.loading": "RDKit を読み込み中…",
    "generate.running": "列挙中…",
    "generate.count": "構造異性体は {count} 件です（{sec} 秒）。",
    "generate.truncated":
      "{count} 件まで見つけたところで打ち切りました（{sec} 秒）。これがすべてではありません。",
    "generate.none": "この分子式にあてはまる構造は見つかりませんでした。",
    "generate.more": "さらに表示（残り {count} 件）",
    "generate.open_draw": "Draw で開く",
    "generate.note":
      "列挙するのは原子のつながり方の違い（構造異性体）だけです。立体異性体は区別しません。また、実際には不安定で存在しにくい構造も含まれます。",
    "generate.editor.loading": "エディタを読み込み中…",
    "generate.editor.load_fail": "エディタを読み込めませんでした: {msg}",
    "generate.editor.formula": "分子式: {formula}",
    "generate.editor.charged": "分子式: {formula} — 電荷のある分子は列挙できません。",
    "generate.editor.fragmented":
      "分子式: {formula} — 分子が {n} つに分かれています。1 つだけ描いてください。",
    "generate.load_fail": "RDKit を読み込めませんでした: {msg}",
    // parse/enumerate errors
    "gen.err.empty": "分子式を入力してください。",
    "gen.err.invalid": "分子式として読めません（例：C4H10O）。",
    "gen.err.unknown_atoms": "{atoms} は扱えません。使えるのは H・{supported} です。",
    "gen.err.no_heavy": "水素以外の原子が必要です。",
    "gen.err.too_many": "重原子が {count} 個あります。この画面で扱えるのは {max} 個までです。",
    "gen.err.no_match_h": "この分子式にあてはまる構造はありません（水素の数が合いません）。",
    "gen.err.no_match_connect":
      "この分子式にあてはまる構造はありません（原子がつながりません）。",
    "gen.err.no_match": "この分子式にあてはまる構造はありません。",
    "gen.err.rdkit_fail": "RDKit でエラーが発生しました。",

    // compare
    "compare.subtitle":
      "2 つの分子の似ている度合い（Tanimoto 係数）を計算します。1.000 なら同じ、0.000 なら共通点なしです。構造はマウスで描けます。SMILES を打ち込んでも構いません。",
    "compare.mol_a": "分子 A",
    "compare.mol_b": "分子 B",
    "compare.mol_a_aria": "分子 A の SMILES",
    "compare.mol_b_aria": "分子 B の SMILES",
    "compare.fp.label": "フィンガープリント",
    "compare.swap": "左右を入れ替え",
    "compare.all_fp": "ほかのフィンガープリントでの値",
    "compare.note":
      "Tanimoto 係数は、分子を部分構造の有無（フィンガープリント）に置き換えて、両方にあるものの割合を見た値です。選ぶフィンガープリントによって値は変わります。",
    "compare.loading": "読み込み中…",
    "compare.prompt": "分子を描くか、SMILES を入力してください。",
    "compare.invalid": "SMILES を読み取れませんでした。",
    "compare.load_fail": "読み込みに失敗しました: {msg}",
    "compare.detail":
      "共通のビット {common} 個 / 合計 {union} 個（A のみ {onlyA}、B のみ {onlyB}）",
    "compare.example.0": "アスピリン / アセトアミノフェン",
    "compare.example.1": "ベンゼン / ピリジン",
    "compare.example.2": "カフェイン / テオフィリン",
    "compare.example.3": "エタノール / オクタノール",

    // convert
    "convert.subtitle":
      "SMILES または MOL ブロックを入力すると、canonical SMILES・InChI・InChIKey・MOL など別の形式に変換します。",
    "convert.input.label": "SMILES または MOL ブロック",
    "convert.output.heading": "出力",
    "convert.prompt": "SMILES または MOL ブロックを入力してください。",
    "convert.invalid": "入力を読み取れませんでした。",
    "convert.copy": "コピー",
    "convert.copied": "コピーしました",
    "convert.copy_fail": "コピーできませんでした",
    "convert.smiles": "Canonical SMILES",
    "convert.cxsmiles": "CXSMILES",
    "convert.inchi": "InChI",
    "convert.inchikey": "InChIKey",
    "convert.formula": "分子式",
    "convert.exactmass": "精密質量",
    "convert.molblock": "MOL（V2000）",
    "convert.molblock3000": "MOL（V3000）",
    "convert.example.alanine": "L-アラニン",
    "home.convert.desc": "SMILES・InChI・InChIKey・MOL などの形式を相互に変換します。",
    "home.descriptors.desc": "複数の分子の RDKit 記述子をまとめて計算し、CSV で取り出します。",

    // descriptors
    "descriptors.subtitle":
      "SMILES を 1 行に 1 つ入力すると（名前は空白のあとに書けます）、RDKit の分子記述子をまとめて計算し、CSV として取り出せます。",
    "descriptors.input.label": "SMILES（1 行に 1 分子）",
    "descriptors.prompt": "SMILES を入力してください。",
    "descriptors.count": "{ok} 件を計算しました（読み取れなかった行: {ng}）。",
    "descriptors.truncated": "先頭の {max} 件だけを処理しました。",
    "descriptors.copy": "CSV をコピー",
    "descriptors.download": "CSV をダウンロード",
    "descriptors.example.drugs": "医薬品 4 種",
    "descriptors.example.alcohols": "アルコール",

    // 3d
    "viewer3d.subtitle":
      "分子を描くか SMILES を入力すると、3D のコンフォーマー（立体配座）を生成して、ドラッグで回しながら見られます。",
    "viewer3d.style": "表示",
    "viewer3d.style.ballstick": "ボール＆スティック",
    "viewer3d.style.stick": "スティック",
    "viewer3d.style.sphere": "空間充填",
    "viewer3d.style.line": "線",
    "viewer3d.hydrogens": "水素を表示",
    "viewer3d.next": "次のコンフォーマー",
    "viewer3d.download": "MOL をダウンロード",
    "viewer3d.prompt": "SMILES を入力してください。",
    "viewer3d.working": "3D 構造を生成中…",
    "viewer3d.fail": "3D 構造を生成できませんでした。",
    "viewer3d.info":
      "コンフォーマー {index} 個目（ねじれ角の組み合わせで {potential} 通りほど考えられます）。ドラッグで回転、スクロールで拡大縮小。",
    "viewer3d.energy": "MMFF94s で構造最適化済み。エネルギー {after} kcal/mol（最適化前 {before}）。",
    "viewer3d.no_ff": "この分子は MMFF94s に対応していないため、構造最適化はしていません。",
    "viewer3d.no_more": "これ以上新しいコンフォーマーはありません（{index} 個生成しました）。",
    "viewer3d.example.cyclohexane": "シクロヘキサン",
    "viewer3d.editor_aria": "構造エディタ",
    "mass.editor.summary": "分子を描いて入力する",
    "home.viewer3d.desc": "分子を描くか SMILES を入力して、3D コンフォーマーをぐりぐり回して見ます。",
    "home.mass.desc": "分子式・SMILES・描いた構造から、質量・付加イオンの m/z・同位体パターンを計算します。",

    // mass
    "mass.subtitle":
      "分子式、SMILES、または描いた構造から、質量・付加イオンの m/z・同位体パターン（質量スペクトルの見え方）を計算します。",
    "mass.input.label": "入力",
    "mass.mode.formula": "分子式",
    "mass.prompt": "分子式または SMILES を入力してください。",
    "mass.invalid": "読み取れませんでした。",
    "mass.formula": "分子式: {formula}",
    "mass.masses": "質量",
    "mass.monoisotopic": "モノアイソトピック質量",
    "mass.average": "平均分子量",
    "mass.adducts": "付加イオンの m/z（モノアイソトピック）",
    "mass.pattern": "同位体パターン",
    "mass.pattern.note": "最も強いピークを 100% とした相対強度です。0.1% 未満は省略しています。",
    "mass.example.glucose": "グルコース",
    "mass.example.c60br2": "C60Br2",
    "mass.example.caffeine": "カフェイン",

    // properties
    "prop.mw": "分子量",
    "prop.logp": "cLogP（Crippen）",
    "prop.tpsa": "TPSA（Å²）",
    "prop.hbd": "水素結合ドナー",
    "prop.hba": "水素結合アクセプター",
    "prop.rotb": "回転可能結合",
    "prop.rings": "環の数",
    "prop.arings": "芳香環の数",
    "prop.ha": "重原子数",
    "prop.fsp3": "Fsp3",
    "lip.ok": "OK",
    "lip.over": "超過",
    "lip.all_ok": "すべての条件を満たしています。",
    "lip.violations": "{count} 項目が基準を超えています（1 項目までなら一般に許容とされます）。",

    // qed
    "qed.MW": "分子量",
    "qed.ALOGP": "cLogP",
    "qed.HBA": "水素結合アクセプター（QED）",
    "qed.HBD": "水素結合ドナー",
    "qed.PSA": "TPSA",
    "qed.ROTB": "回転可能結合",
    "qed.AROM": "芳香環",
    "qed.ALERTS": "構造アラート",

    // fingerprints
    "fp.morgan": "Morgan（ECFP4 相当）",
    "fp.rdkit": "RDKit（経路ベース）",
    "fp.atompair": "Atom pair",
    "fp.topological": "Topological torsion",
    "fp.maccs": "MACCS keys（166 ビット）",
    "fp.morgan.note": "各原子のまわりの環境を見る。最も広く使われる。",
    "fp.rdkit.note": "分子内の経路をたどる。骨格の近さを見る。",
    "fp.atompair.note": "2 原子の組と距離を見る。",
    "fp.topological.note": "4 原子のつながり（ねじれ）を見る。",
    "fp.maccs.note": "あらかじめ決めた 166 個の部分構造の有無。",
  },

  en: {
    // layout
    "nav.licenses": "Licenses",
    "footer.disclaimer":
      "Values shown are for reference only. Do not use for medical or safety decisions.",

    // home
    "home.subtitle":
      "A cheminformatics playground that runs entirely in the browser. All computation happens on your own machine.",
    "home.draw.desc":
      "Draw a molecule or enter a SMILES string to see its properties, Lipinski's Rule of Five and QED in real time.",
    "home.generate.desc":
      "Enter a molecular formula to enumerate all constitutional isomers that fit it.",
    "home.compare.desc":
      "Compute the Tanimoto similarity coefficient between two molecules.",

    // draw
    "draw.subtitle":
      "Draw a molecule or type a SMILES string to compute properties in your browser.",
    "draw.smiles.placeholder": "e.g. CC(=O)Oc1ccccc1C(=O)O",
    "draw.props.heading": "Properties",
    "draw.lipinski.heading": "Lipinski's Rule of Five",
    "draw.qed.heading": "Drug-likeness (QED)",
    "draw.qed.desc":
      "Score from 0 to 1; closer to 1 means more drug-like. The right column shows the desirability of each property (0–1).",
    "draw.loading": "Loading RDKit…",
    "draw.canonical": "Canonical SMILES: ",
    "draw.prompt": "Draw a molecule or enter a SMILES string.",
    "draw.invalid": "Could not parse SMILES.",
    "draw.load_fail": "Failed to load: {msg}",
    "draw.example.0": "Aspirin",
    "draw.example.1": "Caffeine",
    "draw.example.2": "Ibuprofen",
    "draw.example.3": "Acetaminophen",
    "draw.example.4": "Benzene",

    // generate
    "generate.subtitle":
      "Enter a molecular formula to enumerate all constitutional isomers. Runs in the browser. Up to 10 heavy atoms is practical.",
    "generate.formula.label": "Formula",
    "generate.formula.placeholder": "e.g. C4H10O",
    "generate.run": "Enumerate",
    "generate.draw.summary": "Draw a molecule to get its formula",
    "generate.draw.hint":
      "The drawn molecule's formula fills the field above, so you can enumerate its isomers.",
    "generate.loading": "Loading RDKit…",
    "generate.running": "Enumerating…",
    "generate.count": "{count} constitutional isomer(s) found ({sec} s).",
    "generate.truncated":
      "Search stopped after {count} structures ({sec} s); there may be more.",
    "generate.none": "No matching structures found.",
    "generate.more": "Show more ({count} remaining)",
    "generate.open_draw": "Open in Draw",
    "generate.note":
      "Only constitutional isomers (connectivity differences) are enumerated. Stereoisomers are not distinguished. Some structures may be unstable in practice.",
    "generate.editor.loading": "Loading editor…",
    "generate.editor.load_fail": "Could not load editor: {msg}",
    "generate.editor.formula": "Formula: {formula}",
    "generate.editor.charged": "Formula: {formula} — Cannot enumerate charged molecules.",
    "generate.editor.fragmented":
      "Formula: {formula} — {n} fragments detected; draw only one molecule.",
    "generate.load_fail": "Could not load RDKit: {msg}",
    // parse/enumerate errors
    "gen.err.empty": "Enter a molecular formula.",
    "gen.err.invalid": "Could not parse formula (e.g. C4H10O).",
    "gen.err.unknown_atoms": "{atoms} not supported. Supported atoms: H, {supported}.",
    "gen.err.no_heavy": "At least one non-hydrogen atom is required.",
    "gen.err.too_many": "Formula has {count} heavy atoms; this tool handles up to {max}.",
    "gen.err.no_match_h": "No matching structures (hydrogen count is inconsistent).",
    "gen.err.no_match_connect": "No matching structures (atoms cannot be connected).",
    "gen.err.no_match": "No matching structures.",
    "gen.err.rdkit_fail": "RDKit error.",

    // compare
    "compare.subtitle":
      "Compute the Tanimoto similarity between two molecules. 1.000 means identical, 0.000 means nothing in common. Draw or type SMILES.",
    "compare.mol_a": "Molecule A",
    "compare.mol_b": "Molecule B",
    "compare.mol_a_aria": "Molecule A SMILES",
    "compare.mol_b_aria": "Molecule B SMILES",
    "compare.fp.label": "Fingerprint",
    "compare.swap": "Swap A ↔ B",
    "compare.all_fp": "Other fingerprints",
    "compare.note":
      "Tanimoto similarity compares the fraction of shared features between two fingerprint bit vectors. The value depends on which fingerprint you choose.",
    "compare.loading": "Loading…",
    "compare.prompt": "Draw a molecule or enter a SMILES string.",
    "compare.invalid": "Could not parse SMILES.",
    "compare.load_fail": "Failed to load: {msg}",
    "compare.detail":
      "{common} bits in common / {union} total (A only: {onlyA}, B only: {onlyB})",
    "compare.example.0": "Aspirin / Acetaminophen",
    "compare.example.1": "Benzene / Pyridine",
    "compare.example.2": "Caffeine / Theophylline",
    "compare.example.3": "Ethanol / Octanol",

    // convert
    "convert.subtitle":
      "Enter a SMILES string or MOL block to convert it to canonical SMILES, InChI, InChIKey, MOL and more.",
    "convert.input.label": "SMILES or MOL block",
    "convert.output.heading": "Output",
    "convert.prompt": "Enter a SMILES string or MOL block.",
    "convert.invalid": "Could not parse the input.",
    "convert.copy": "Copy",
    "convert.copied": "Copied",
    "convert.copy_fail": "Copy failed",
    "convert.smiles": "Canonical SMILES",
    "convert.cxsmiles": "CXSMILES",
    "convert.inchi": "InChI",
    "convert.inchikey": "InChIKey",
    "convert.formula": "Molecular formula",
    "convert.exactmass": "Exact mass",
    "convert.molblock": "MOL (V2000)",
    "convert.molblock3000": "MOL (V3000)",
    "convert.example.alanine": "L-Alanine",
    "home.convert.desc": "Convert between SMILES, InChI, InChIKey, MOL and other formats.",
    "home.descriptors.desc": "Compute RDKit descriptors for many molecules at once and export them as CSV.",

    // descriptors
    "descriptors.subtitle":
      "Enter one SMILES per line (an optional name can follow after a space) to compute RDKit molecular descriptors in bulk and export them as CSV.",
    "descriptors.input.label": "SMILES (one molecule per line)",
    "descriptors.prompt": "Enter one or more SMILES strings.",
    "descriptors.count": "Computed {ok} molecule(s) (unreadable lines: {ng}).",
    "descriptors.truncated": "Only the first {max} lines were processed.",
    "descriptors.copy": "Copy CSV",
    "descriptors.download": "Download CSV",
    "descriptors.example.drugs": "Four drugs",
    "descriptors.example.alcohols": "Alcohols",

    // 3d
    "viewer3d.subtitle":
      "Draw a molecule or enter a SMILES string to generate 3D conformers, then rotate them by dragging.",
    "viewer3d.style": "Style",
    "viewer3d.style.ballstick": "Ball and stick",
    "viewer3d.style.stick": "Stick",
    "viewer3d.style.sphere": "Space-filling",
    "viewer3d.style.line": "Line",
    "viewer3d.hydrogens": "Show hydrogens",
    "viewer3d.next": "Next conformer",
    "viewer3d.download": "Download MOL",
    "viewer3d.prompt": "Enter a SMILES string.",
    "viewer3d.working": "Generating 3D structure…",
    "viewer3d.fail": "Could not generate a 3D structure.",
    "viewer3d.info":
      "Conformer {index} (about {potential} torsion combinations are possible). Drag to rotate, scroll to zoom.",
    "viewer3d.energy": "Optimized with MMFF94s. Energy {after} kcal/mol (before optimization: {before}).",
    "viewer3d.no_ff": "This molecule is not supported by MMFF94s, so it was not optimized.",
    "viewer3d.no_more": "No further new conformers ({index} generated).",
    "viewer3d.example.cyclohexane": "Cyclohexane",
    "viewer3d.editor_aria": "Structure editor",
    "mass.editor.summary": "Draw a molecule",
    "home.viewer3d.desc": "Draw a molecule or enter SMILES, then spin its 3D conformers around.",
    "home.mass.desc": "Compute mass, adduct m/z and isotope patterns from a formula, SMILES or drawn structure.",

    // mass
    "mass.subtitle":
      "Compute mass, adduct m/z and the isotope pattern (how it looks in a mass spectrum) from a molecular formula, SMILES or a drawn structure.",
    "mass.input.label": "Input",
    "mass.mode.formula": "Formula",
    "mass.prompt": "Enter a molecular formula or SMILES.",
    "mass.invalid": "Could not parse the input.",
    "mass.formula": "Formula: {formula}",
    "mass.masses": "Mass",
    "mass.monoisotopic": "Monoisotopic mass",
    "mass.average": "Average mass",
    "mass.adducts": "Adduct m/z (monoisotopic)",
    "mass.pattern": "Isotope pattern",
    "mass.pattern.note": "Relative intensity, with the strongest peak as 100%. Peaks below 0.1% are omitted.",
    "mass.example.glucose": "Glucose",
    "mass.example.c60br2": "C60Br2",
    "mass.example.caffeine": "Caffeine",

    // properties
    "prop.mw": "Mol. weight",
    "prop.logp": "cLogP (Crippen)",
    "prop.tpsa": "TPSA (Å²)",
    "prop.hbd": "HB donors",
    "prop.hba": "HB acceptors",
    "prop.rotb": "Rotatable bonds",
    "prop.rings": "Rings",
    "prop.arings": "Aromatic rings",
    "prop.ha": "Heavy atoms",
    "prop.fsp3": "Fsp3",
    "lip.ok": "OK",
    "lip.over": "Over",
    "lip.all_ok": "All rules satisfied.",
    "lip.violations": "{count} rule(s) violated (up to 1 is generally acceptable).",

    // qed
    "qed.MW": "Mol. weight",
    "qed.ALOGP": "cLogP",
    "qed.HBA": "HB acceptors (QED)",
    "qed.HBD": "HB donors",
    "qed.PSA": "TPSA",
    "qed.ROTB": "Rotatable bonds",
    "qed.AROM": "Aromatic rings",
    "qed.ALERTS": "Structural alerts",

    // fingerprints
    "fp.morgan": "Morgan (ECFP4)",
    "fp.rdkit": "RDKit (path-based)",
    "fp.atompair": "Atom pair",
    "fp.topological": "Topological torsion",
    "fp.maccs": "MACCS keys (166 bits)",
    "fp.morgan.note": "Circular fingerprint encoding atom environments. Most widely used.",
    "fp.rdkit.note": "Path-based fingerprint. Sensitive to scaffold similarity.",
    "fp.atompair.note": "Encodes atom-pair features with their graph distance.",
    "fp.topological.note": "Encodes four-atom torsion paths.",
    "fp.maccs.note": "Presence/absence of 166 predefined SMARTS patterns.",
  },
};

let _locale: Locale = (() => {
  const stored = localStorage.getItem("cheminfotool.locale") as Locale | null;
  if (stored === "ja" || stored === "en") return stored;
  return navigator.language.startsWith("en") ? "en" : "ja";
})();

const _callbacks = new Set<() => void>();

export function locale(): Locale {
  return _locale;
}

export function t(key: string, vars?: Record<string, string | number>): string {
  let str =
    (TRANSLATIONS[_locale] as Record<string, string>)[key] ??
    (TRANSLATIONS.ja as Record<string, string>)[key] ??
    key;
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      str = str.replaceAll(`{${k}}`, String(v));
    }
  }
  return str;
}

export function setLocale(l: Locale): void {
  if (l === _locale) return;
  _locale = l;
  localStorage.setItem("cheminfotool.locale", l);
  applyI18n();
  _callbacks.forEach((cb) => cb());
}

export function onLocaleChange(cb: () => void): void {
  _callbacks.add(cb);
}

export function applyI18n(): void {
  document.documentElement.lang = _locale;
  for (const el of document.querySelectorAll<HTMLElement>("[data-i18n]")) {
    el.textContent = t(el.dataset.i18n!);
  }
  for (const el of document.querySelectorAll<HTMLInputElement>("[data-i18n-ph]")) {
    el.placeholder = t(el.dataset.i18nPh!);
  }
  for (const el of document.querySelectorAll<HTMLElement>("[data-i18n-al]")) {
    el.setAttribute("aria-label", t(el.dataset.i18nAl!));
  }
}
