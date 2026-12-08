---
kind: tce
id: eternalia.author.admin-editor-context.tce
cat_version: '0.3'
status: confirmed
process: eternalia.author.admin-editor-context
source_refs:
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1Kq3Ubm5cKJopx09DpvrX79Z8mrcvimsJ/view
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1G4q4DbJZdOk7jIfgvuZu0a2e4L1LIMti/view
base_revision: 64ac5015b111165cf24603ff1a1fd781dd2e9b90
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.author.admin-editor-context.pi"]
decision_ref: https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
---
# TCE: 正規編集文脈を必要データに限定

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| editor.context | 正規編集読取 | `入力.断面 == "全種正規文脈"` | 1 | `出力.正規編集数 = 12; 出力.正規作成数 = 11; 出力.必要な下書きのみ = 真; 出力.必要な文脈のみ = 真; 出力.公開情報と改訂 = 真; 出力.境界拒否 = 真; 出力.非作者拒否 = 真; 出力.キャッシュ時刻 = 真; 出力.画面全件取得数 = 0; 出力.画面入力一致 = 真` | 230 §5、310、ST-02/03/05、LG-05/06/08、WR-07、CM-06、AU |
