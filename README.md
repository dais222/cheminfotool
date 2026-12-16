# cheminfotool

ブラウザだけで動くケモインフォマティクスの遊び場。サーバー不要で、GitHub Pages で公開する。

- **Draw**：SMILES を入力すると構造を描画し、LogP・分子量・Lipinski 則をリアルタイムに表示
- **Map**：化学空間マップ。自作の分子データを UMAP で 2D に配置し、ズーム・ホバーで構造を確認
- **Puzzle**：分子パズル（1 原子ずつ変えて 2 分子をつなぐ、物性の条件を満たす分子を作る）

計算はすべてブラウザ内の [RDKit.js](https://github.com/rdkit/rdkit-js)（WebAssembly）で行う。

> 表示される物性値や予測値は参考値です。医療・安全性の判断には使えません。

## 構成

```
cheminfotool/
├── web/                 # Vite + TypeScript のアプリ本体（GitHub Pages に出すのはここのビルド結果だけ）
│   ├── src/
│   │   ├── lib/         # RDKit.js の読み込みなど 3 ページ共通の処理
│   │   ├── draw/
│   │   ├── map/
│   │   └── puzzle/
│   └── public/data/     # 加工済みデータ（マップ用 JSON など）
├── scripts/             # Python：マップ用データの生成と座標の事前計算
├── data/raw/            # ダウンロードした生データ（git 管理外）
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
```

## GitHub Pages 前提の設計ルール

- **外部 CDN を読み込まない**：RDKit.js の WASM、フォント、アイコンはすべてビルドに同梱する。
  サイト単体で動き、外部サービスの停止やライセンス変更の影響を受けない。
- **サーバー処理なし**：重い計算（UMAP など）は `scripts/` で事前に行い、結果を JSON で置く。
- **ベースパス**：Pages の URL は `https://<user>.github.io/cheminfotool/` になるので、Vite の `base` を `/cheminfotool/` にする。
- **ページ遷移**：Pages はリライト設定ができず、直リンクで 404 になるため、ページごとに HTML を分ける（Vite のマルチページ構成）。
- **特殊なヘッダーに頼らない**：Pages では COOP/COEP ヘッダーを設定できないため、SharedArrayBuffer を必要とするビルドは使わない。
- **ファイルサイズ**：1 ファイル 100 MB 未満、サイト全体 1 GB 未満（Pages の制限）。マップ用データは数 MB 程度に抑える。
- **デプロイ**：GitHub Actions で `web/` をビルドして Pages に出す。ビルド結果はコミットしない。

## ライセンス

- コード：MIT（[LICENSE](LICENSE)）
- データ：出典ごとのライセンス（[DATA_LICENSES.md](DATA_LICENSES.md)）
- 方針と公開前チェックリスト：[LICENSING.md](LICENSING.md)
