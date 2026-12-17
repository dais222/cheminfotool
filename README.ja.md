# cheminfotool（日本語版）

**[English README](README.md)**

ブラウザだけで動くケモインフォマティクスの遊び場。サーバー不要で、GitHub Pages で公開する。

- **Draw**：分子を描くか SMILES を入力すると、LogP・分子量・Lipinski 則・QED（薬らしさ）をリアルタイムに表示
- **Generate**：分子式を入力すると、その式にあてはまる構造異性体をすべて列挙（分子を描いて分子式を取ることもできる）
- **Compare**：2 つの分子を描くと、Tanimoto 係数（似ている度合い）を 5 種類のフィンガープリントで計算

計算はすべてブラウザ内の [RDKit.js](https://github.com/rdkit/rdkit-js)（WebAssembly）で行う。
分子エディタは [OpenChemLib](https://github.com/cheminfo/openchemlib-js)。

> 表示される物性値や予測値は参考値です。医療・安全性の判断には使えません。

## 構成

```
cheminfotool/
├── web/                 # Vite + TypeScript のアプリ本体（GitHub Pages に出すのはここのビルド結果だけ）
│   ├── src/
│   │   └── lib/         # RDKit.js とエディタの読み込みなど共通の処理
│   └── third-party/     # 依存パッケージの中に入っている第三者コードのライセンス全文
├── scripts/             # Python：分子生成などの事前計算（現在サイトからは未使用）
├── pyproject.toml       # 開発環境（uv で Python パッケージと Node.js を入れる）
├── env.sh               # 開発環境を有効にするスクリプト
├── LICENSING.md         # ライセンス方針
└── DATA_LICENSES.md     # データの出典とライセンス
```

## セットアップ

uv 本体・Python・Node.js・キャッシュはすべてこのフォルダ内（`.tools/` と `.venv/`）に入る。

```sh
# 初回のみ：uv をプロジェクト内に入れる（PyPI から取得）
python3 -m pip install --target .tools/uv uv

source env.sh   # 毎回：開発環境を有効にする
uv sync         # Python パッケージと Node.js を入れる
cd web && npm install
npm run dev     # 開発サーバー
```

## GitHub Pages 前提の設計ルール

- **外部 CDN を読み込まない**：RDKit.js の WASM、分子エディタ、フォント、アイコンはすべてビルドに同梱する。
  サイト単体で動き、外部サービスの停止やライセンス変更の影響を受けない。
- **サーバー処理なし**：ブラウザに重すぎる計算は `scripts/` で事前に行い、結果を JSON で置く。
- **ベースパス**：Pages の URL は `https://<user>.github.io/cheminfotool/` になるので、Vite の `base` を `/cheminfotool/` にする。
- **ページ遷移**：Pages はリライト設定ができず、直リンクで 404 になるため、ページごとに HTML を分ける（Vite のマルチページ構成）。
- **特殊なヘッダーに頼らない**：Pages では COOP/COEP ヘッダーを設定できないため、SharedArrayBuffer を必要とするビルドは使わない。
- **ファイルサイズ**：1 ファイル 100 MB 未満、サイト全体 1 GB 未満（Pages の制限）。
- **デプロイ**：GitHub Actions で `web/` をビルドして Pages に出す。ビルド結果はコミットしない。

## ライセンス

- コード：MIT（[LICENSE](LICENSE)）
- データ：出典ごとのライセンス（[DATA_LICENSES.md](DATA_LICENSES.md)）
- 方針と公開前チェックリスト：[LICENSING.md](LICENSING.md)
