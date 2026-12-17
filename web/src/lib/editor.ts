// OpenChemLib の分子エディタ（CanvasEditor）の読み込みと、SMILES 入力欄との同期。
//
// openchemlib は 1 MB ほどあるので、使うページで動的に読み込む（最初の表示を遅くしないため）。
// ファイルはビルドに同梱している（外部 CDN は使わない）。
//
// openchemlib は BSD-3-Clause（JavaScript への移植は cheminfo、元の Java は Actelion）。
// ライセンス全文はサイトの「ライセンス」ページから読める。

type OCL = typeof import("openchemlib");

let loading: Promise<OCL> | null = null;
let ocl: OCL | null = null;

/** エディタ本体を読み込む（1 回だけ） */
export function loadEditor(): Promise<OCL> {
  loading ??= import("openchemlib").then((m) => (ocl = m));
  return loading;
}

export interface EditorHandle {
  /** 今エディタに描かれている分子の SMILES（空なら ""） */
  smiles(): string;
  /** エディタに分子を読み込む（SMILES が空なら消す） */
  set(smiles: string): void;
}

export interface EditorOptions {
  /** エディタを置く要素 */
  container: HTMLElement;
  /** エディタの高さ。CSS の値をそのまま使う（高さを決めないと描画領域が潰れる） */
  height?: string;
  /** 絵が変わるたびに呼ばれる。自分で set() したときは呼ばれない */
  onChange: (smiles: string) => void;
}

/** エディタを 1 つ作る。loadEditor() の完了後に呼ぶこと。 */
export function createEditor({ container, height = "360px", onChange }: EditorOptions): EditorHandle {
  if (!ocl) throw new Error("分子エディタが読み込まれていません");
  const { CanvasEditor, Molecule } = ocl;
  container.style.height = height;

  const editor = new CanvasEditor(container);

  editor.setOnChangeListener((event) => {
    // set() による変更は isUserEvent が false になるので、入力欄と往復して
    // 無限に更新されることがない
    if (!event.isUserEvent) return;
    onChange(currentSmiles());
  });

  function currentSmiles(): string {
    const molecule = editor.getMolecule();
    if (molecule.getAllAtoms() === 0) return "";
    try {
      return molecule.toIsomericSmiles();
    } catch {
      return "";
    }
  }

  return {
    smiles: currentSmiles,
    set(smiles: string) {
      const text = smiles.trim();
      if (!text) {
        editor.clearAll();
        return;
      }
      let molecule;
      try {
        molecule = Molecule.fromSmiles(text);
      } catch {
        return; // 読めない SMILES のときは、描かれているものをそのままにする
      }
      molecule.inventCoordinates();
      editor.setMolecule(molecule);
    },
  };
}
