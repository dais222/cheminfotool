# データの出典とライセンス

リポジトリに含まれるデータファイルは、コード（MIT）とは別に、以下のライセンスに従う。

| ファイル | 出典 | ライセンス | 取得日 | 加工内容 |
|---|---|---|---|---|
| web/public/data/map.json | 自作（`scripts/make_map_data.py`） | MIT | 2026-12-17 | 骨格 20 種と置換基 32 種を組み合わせて分子を生成し、Morgan フィンガープリントから UMAP で 2D 座標を計算（4000 分子） |

生成した分子は実在の化合物ではない（偶然一致するものは含まれうる）。外部データを使っていないため、
出典表示や継承ライセンスの義務はない。同じ結果はスクリプトを実行すれば再現できる（seed 固定）。

<!--
記入例（化学空間マップ用のデータを追加するとき）:
| web/public/data/chembl_map.json | ChEMBL (release 35), https://www.ebi.ac.uk/chembl/ | CC BY-SA 3.0 | 2026-12-xx | 承認薬を抽出し、Morgan FP から UMAP で 2D 座標を計算 |

ChEMBL を使う場合の表示例:
  Data from ChEMBL (Zdrazil et al., Nucleic Acids Res. 2024), licensed under CC BY-SA 3.0.
  Derived data in this file is likewise licensed under CC BY-SA 3.0.
-->
