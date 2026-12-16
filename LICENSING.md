# ライセンス方針

このリポジトリは **コード・データ・第三者ソフトウェア** を分けて管理する。
迷ったら「入れない」。新しい依存やデータを足すときは必ずこのファイルを確認する。

## 1. 自分たちのコード

- `web/` と `scripts/` のコードは **MIT License**（[LICENSE](LICENSE)）。

## 2. 第三者ソフトウェア（依存ライブラリ）

### 許可するライセンス（allowlist）

MIT / BSD-2-Clause / BSD-3-Clause / Apache-2.0 / ISC / 0BSD / CC0-1.0 / Unlicense / Python-2.0 / BlueOak-1.0.0

### 使わないライセンス

- **GPL / AGPL / LGPL 系**：配布物全体に影響しうるため使わない
- **ライセンス表記なし**：権利が不明なので使わない
- **非商用限定（CC BY-NC 等）・独自ライセンス**：使わない

### 主要な依存

| ライブラリ | 用途 | ライセンス | 義務 |
|---|---|---|---|
| RDKit.js (`@rdkit/rdkit`) | 物性計算・構造描画（WASM） | BSD-3-Clause | 著作権表示とライセンス文の同梱 |
| Ketcher (`ketcher-react`, `ketcher-standalone`) | 分子エディタ | Apache-2.0 | ライセンス文と NOTICE の同梱、改変した場合はその旨の明記 |
| Indigo（Ketcher が内部で使用） | 構造処理（WASM） | Apache-2.0 | 同上 |
| RDKit / umap-learn / scikit-learn（Python） | UMAP 座標の事前計算（`scripts/` のみ） | BSD-3-Clause | 配布物には含めない |

### 自動チェック（web/ の雛形作成時に導入）

1. **ビルド時**：`rollup-plugin-license` で、バンドルに入った全依存のライセンス文を
   `dist/THIRD_PARTY_LICENSES.txt` に自動出力する。allowlist 外のライセンスが含まれたらビルドを失敗させる。
2. **CI**：GitHub Actions で `license-checker-rseidelsohn --onlyAllow` を実行し、
   allowlist 外の依存があれば PR を落とす。
3. **アプリ内表示**：サイトのフッターに「ライセンス」ページを置き、上の出力をそのまま表示する。

## 3. データ

### 方針

- **生データはリポジトリに入れない**。取得スクリプト（`scripts/`）だけを置き、
  ダウンロード先の `data/raw/` は `.gitignore` 済み。
- リポジトリに入れるのは **加工済みデータ（例：`web/public/data/*.json`）のみ**。
  加工済みデータには **元データのライセンスを引き継ぐ**（コードの MIT とは別扱い）。
- データを追加したら [DATA_LICENSES.md](DATA_LICENSES.md) に出典・ライセンス・取得日を必ず書く。

### 使ってよいデータ源

| データ源 | ライセンス | 加工データ公開時の義務 |
|---|---|---|
| ChEMBL | CC BY-SA 3.0 | 出典表示＋**加工データも CC BY-SA 3.0** で公開 |
| PubChem | NCBI のポリシー上、原則利用制限なし（一部の登録者データは例外があり得る） | 出典表示（推奨） |
| 自作データ（パズルのお題など） | MIT（コードと同じ） | なし |

### 使わないデータ

- **DrugBank**（非商用ライセンスで再配布不可）
- **コンペのデータ**（Kaggle / SIGNATE などは規約で再配布禁止が多い）
- **論文・特許の PDF や図そのもの**
- 出典やライセンスが確認できないデータセット

## 4. その他

- **開発環境**：uv（Apache-2.0 / MIT）で Python パッケージを PyPI から入れる。Node.js も PyPI の `nodejs-wheel` 経由で入れる。
  Anaconda の defaults チャンネルは利用規約上の制限があるため使わない。
- **外部 CDN 禁止**：公開サイトは外部 URL からスクリプト・WASM・フォントを読み込まない。
  すべてビルドに同梱し、同梱したものはすべて `THIRD_PARTY_LICENSES.txt` に載る状態にする。
- **フォント・アイコン**：システムフォントを使う。アイコンを足すときも allowlist 内のライセンス（例：Lucide = ISC）に限る。
- **名称・商標**：他製品のロゴは使わない。「RDKit を使用」のような事実の記載は問題ない。
- **免責**：予測値や物性値は参考値で、医療・安全性の判断には使えない旨を README とアプリに記載する。

## 公開前チェックリスト

- [ ] `npm run build` が成功し、`THIRD_PARTY_LICENSES.txt` が出力されている
- [ ] CI のライセンスチェックが通っている
- [ ] `data/raw/` がコミットされていない（`git status` で確認）
- [ ] 追加したデータがすべて DATA_LICENSES.md に記載されている
- [ ] README に免責とデータの出典が書かれている

> このファイルは方針と確認手順をまとめたもので、法的助言ではない。
> 商用利用や判断に迷うケースでは、各ライセンスの原文を確認すること。
